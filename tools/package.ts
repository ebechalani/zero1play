// Builds the apps that people install. They hold the same files as the website.
//   npm run package                      installers for the computer it runs on (Windows, macOS or Linux)
//   npm run package -- android           an .apk for trying the app out on a tablet
//   npm run package -- android release   the signed files for Google Play
//   npm run package -- ios               the Xcode project of the iPad app, on a Mac
//   npm run package -- check [target]    says what this computer still needs, and builds nothing
// docs/DEPLOYMENT.md explains the settings.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { onlineLibrary } from './starter.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const APP = join(ROOT, 'apps', 'play');
const NATIVE = join(APP, 'native');
const TOOLS = join(ROOT, 'node_modules');

export type Target = 'desktop' | 'android' | 'ios';

/** Runs a program and lets it speak for itself. A failure ends everything. */
function run(program: string, args: string[], cwd = ROOT, env: NodeJS.ProcessEnv = {}) {
  const { status, error } = spawnSync(program, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env }, shell: program.endsWith('.bat') });
  if (error) throw error;
  if (status !== 0) process.exit(status ?? 1);
}
const node = (script: string, args: string[], cwd?: string) => run(process.execPath, [join(TOOLS, script), ...args], cwd);
const capacitor = (...args: string[]) => node('@capacitor/cli/bin/capacitor', args, APP);

/** What a program says about itself, or null when it is not there. */
function ask(program: string, ...args: string[]): string | null {
  const { status, stdout, stderr } = spawnSync(program, args, { encoding: 'utf8' });
  return status === 0 ? `${stdout}${stderr}`.trim() : null;
}

/** Things to install before the target can be built, in the order in which they are needed. */
export function missingTools(target: Target, platform: NodeJS.Platform = process.platform, look: typeof ask = ask): string[] {
  const missing: string[] = [];
  if (target === 'desktop') {
    if (platform === 'win32') {
      const vswhere = join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Microsoft Visual Studio', 'Installer', 'vswhere.exe');
      const found = look(vswhere, '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath');
      if (!found) missing.push('Microsoft C++ Build Tools with "Desktop development with C++": https://visualstudio.microsoft.com/visual-cpp-build-tools/');
    }
    if (platform === 'darwin' && !look('xcode-select', '-p')) missing.push('The command line tools of Xcode: xcode-select --install');
    if (platform === 'linux' && look('pkg-config', '--modversion', 'webkit2gtk-4.1') === null) {
      missing.push('System packages: sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev gstreamer1.0-pulseaudio patchelf xdg-utils build-essential');
    }
    if (!look('cargo', '--version')) missing.push('Rust: https://rustup.rs');
  }
  if (target === 'android') {
    const java = Number(/version "(\d+)/.exec(look('java', '-version') ?? '')?.[1] ?? 0);
    if (java < 21) missing.push('Java 21 or newer. Android Studio brings it along: https://developer.android.com/studio');
    if (!androidSdk()) missing.push('The Android SDK. Android Studio installs it. If it is in an unusual place, set ANDROID_HOME.');
  }
  if (target === 'ios' && !look('xcodebuild', '-version')) missing.push('A Mac with Xcode 27 or newer. The iPad app cannot be built anywhere else.');
  return missing;
}

function androidSdk(): string | undefined {
  const usual = { win32: join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk'), darwin: join(homedir(), 'Library', 'Android', 'sdk'), linux: join(homedir(), 'Android', 'Sdk') };
  return [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, usual[process.platform as keyof typeof usual]].find((path) => path && existsSync(path));
}

interface TauriConfig {
  app: { security: { csp: Record<string, string> } };
}

/** What a build adds to tauri.conf.json: the one address it may load content from, and where newer versions of the app are. */
export function desktopSettings(config: TauriConfig, { contentUrl = '', updateUrl = '', updateKey = '' }: { contentUrl?: string; updateUrl?: string; updateKey?: string }) {
  const { csp } = config.app.security;
  const origin = contentUrl && new URL(contentUrl).origin;
  if (!updateUrl !== !updateKey) throw new Error('Updates of the app need both ZERO1_UPDATE_URL and ZERO1_UPDATE_KEY.');
  return {
    ...(origin && {
      app: { security: { csp: Object.fromEntries(['img-src', 'media-src', 'connect-src'].map((name) => [name, `${csp[name]} ${origin}`])) } },
    }),
    ...(updateUrl && {
      bundle: { createUpdaterArtifacts: true },
      plugins: { updater: { pubkey: updateKey, endpoints: [updateUrl], windows: { installMode: 'passive' } } },
    }),
  };
}

const BUNDLES: Partial<Record<NodeJS.Platform, string>> = { win32: 'nsis,msi', darwin: 'app,dmg', linux: 'deb,appimage' };
/** Whether a file of a build is for people to install. Tauri keeps programs of its own in a folder "tools" beside them. */
export const isInstaller = (name: string) => /\.(exe|msi|dmg|deb|AppImage|apk|aab)$/.test(name) && !name.split(/[\\/]/).includes('tools');

async function listInstallers(folder: string) {
  const names = (await readdir(folder, { recursive: true }).catch(() => [])).filter(isInstaller);
  console.log(names.length > 0 ? '\nReady:' : '\nNothing was built.');
  for (const name of names) console.log(`  ${relative(ROOT, join(folder, name))}  ${((await stat(join(folder, name))).size / 1e6).toFixed(1)} MB`);
}

async function buildDesktop() {
  const config = JSON.parse(await readFile(join(APP, 'src-tauri', 'tauri.conf.json'), 'utf8')) as TauriConfig;
  const extra = desktopSettings(config, {
    contentUrl: process.env.VITE_CONTENT_URL,
    updateUrl: process.env.ZERO1_UPDATE_URL,
    updateKey: process.env.ZERO1_UPDATE_KEY,
  });
  // GitHub hands on a secret that nobody has set as an empty one. Tauri would take that for a certificate and stop.
  for (const [name, value] of Object.entries(process.env)) if (name.startsWith('APPLE_') && value === '') delete process.env[name];
  // Without a certificate, a Mac app has to carry at least a signature of nobody. Otherwise a Mac that has downloaded it says "damaged".
  if (process.platform === 'darwin' && !process.env.APPLE_CERTIFICATE) process.env.APPLE_SIGNING_IDENTITY ??= '-';
  // Something like `--target aarch64-apple-darwin` is passed on as it is.
  const more = process.argv.slice(3);
  // Tauri builds the files of the app itself, with `npm run build:app`.
  node('@tauri-apps/cli/tauri.js', ['build', '--bundles', BUNDLES[process.platform] ?? 'deb', '--config', JSON.stringify(extra), ...more], APP);
  const target = more.includes('--target') ? more[more.indexOf('--target') + 1] : '';
  await listInstallers(join(APP, 'src-tauri', 'target', target, 'release', 'bundle'));
}

/** Pictures of the standard project that ours replaces, or that nobody would ever see. */
const LEFTOVERS = /^(drawable(-(land|port)-\w+)?[\\/]splash\.png|drawable-v24[\\/].*|mipmap-\w+[\\/]ic_launcher(_round)?\.png|mipmap-anydpi-v26[\\/]ic_launcher_round\.xml|values[\\/]ic_launcher_background\.xml)$/;

/** Creates the native project if it is not there yet and lays our files over it. */
export async function prepareNative(platform: 'android' | 'ios') {
  const folder = join(APP, platform);
  if (!existsSync(folder)) capacitor('add', platform);
  if (platform === 'android') {
    const res = join(folder, 'app', 'src', 'main', 'res');
    for (const name of await readdir(res, { recursive: true })) if (LEFTOVERS.test(name)) await rm(join(res, name));
  }
  await cp(join(NATIVE, platform), folder, { recursive: true });
  if (platform === 'ios') {
    const { version } = JSON.parse(await readFile(join(APP, 'package.json'), 'utf8')) as { version: string };
    const project = join(folder, 'App', 'App.xcodeproj', 'project.pbxproj');
    await writeFile(project, (await readFile(project, 'utf8')).replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`));
  }
  capacitor('sync', platform);
}

const buildFiles = () => node('vite/bin/vite.js', ['build', '--config', 'apps/play/vite.packaged.config.ts']);

async function buildAndroid(release: boolean) {
  if (release && !process.env.ZERO1_KEYSTORE) throw new Error('A release has to be signed. Set ZERO1_KEYSTORE, ZERO1_KEYSTORE_PASSWORD, ZERO1_KEY_ALIAS and ZERO1_KEY_PASSWORD.');
  buildFiles();
  await prepareNative('android');
  const folder = join(APP, 'android');
  const gradle = join(folder, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
  run(gradle, release ? ['bundleRelease', 'assembleRelease'] : ['assembleDebug'], folder, { ANDROID_HOME: androidSdk() });
  await listInstallers(join(folder, 'app', 'build', 'outputs'));
}

async function buildIos() {
  buildFiles();
  await prepareNative('ios');
  console.log('\nThe Xcode project is ready. Open it with "npx cap open ios" in apps/play, choose your team under Signing, then Product > Archive.');
}

if (import.meta.main) {
  const [first = 'desktop', second] = process.argv.slice(2);
  const onlyCheck = first === 'check';
  const target = (onlyCheck ? (second ?? 'desktop') : first.startsWith('-') ? 'desktop' : first) as Target;
  if (!['desktop', 'android', 'ios'].includes(target)) {
    console.error(`Unknown: ${target}. Choose desktop, android or ios.`);
    process.exit(1);
  }
  const missing = missingTools(target);
  const inside = JSON.parse(await readFile(join(APP, 'public', 'starter', 'index.json'), 'utf8').catch(() => '{}')) as { packs?: unknown[] };
  if (!inside.packs) missing.push('All packs inside the app: npm run starter -- --packs. Without a library on the internet, npm run setup comes first.');
  if (missing.length > 0) {
    console.error(`This computer still needs:\n${missing.map((text) => `  - ${text}`).join('\n')}`);
    process.exit(1);
  }
  // Vite would take the address of the demo as well, which means nothing to any other computer.
  const { address, keys } = await onlineLibrary();
  Object.assign(process.env, { VITE_CONTENT_URL: address, VITE_CONTENT_KEYS: keys });
  if (onlyCheck) console.log('Everything is here.');
  else if (target === 'desktop') await buildDesktop();
  else if (target === 'android') await buildAndroid(second === 'release');
  else await buildIos();
}
