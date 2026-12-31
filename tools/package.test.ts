import { readFile } from 'node:fs/promises';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { desktopSettings, isInstaller, missingTools } from './package.ts';
import { onlineLibrary } from './starter.ts';

const read = (path: string) => readFile(new URL(`../apps/play/${path}`, import.meta.url), 'utf8');
const tauri = JSON.parse(await read('src-tauri/tauri.conf.json'));
afterEach(() => vi.unstubAllEnvs());

describe('the desktop app', () => {
  it('may only load content from the one address it was built for', () => {
    const { app } = desktopSettings(tauri, { contentUrl: 'https://content.example.org/storage/v1/object/public/content' });
    expect(app?.security.csp['connect-src']).toBe("'self' ipc: http://ipc.localhost data: blob: https://content.example.org");
    expect(app?.security.csp['img-src']).toBe("'self' data: blob: https://content.example.org");
    expect(app?.security.csp).not.toHaveProperty('script-src');
  });

  it('asks for no address at all when there is none', () => {
    expect(desktopSettings(tauri, {})).toEqual({});
    expect(JSON.stringify(tauri.app.security.csp)).not.toMatch(/https:|localhost:/);
  });

  it('never takes along the address of the demo, which means nothing to any other computer', async () => {
    vi.stubEnv('VITE_CONTENT_KEYS', '{"a":"b"}');
    for (const address of ['http://localhost:4010/content', 'http://127.0.0.1:4010/content', '']) {
      vi.stubEnv('VITE_CONTENT_URL', address);
      expect((await onlineLibrary()).address).toBe('');
    }
    vi.stubEnv('VITE_CONTENT_URL', 'http://localhost:4010/content');
    expect(await onlineLibrary()).toEqual({ address: '', keys: '' });
    vi.stubEnv('VITE_CONTENT_URL', 'https://content.example.org');
    expect(await onlineLibrary()).toEqual({ address: 'https://content.example.org', keys: '{"a":"b"}' });
  });

  it('updates itself only with an address and a key', () => {
    const settings = desktopSettings(tauri, { updateUrl: 'https://example.org/latest.json', updateKey: 'public' });
    expect(settings.plugins?.updater).toMatchObject({ pubkey: 'public', endpoints: ['https://example.org/latest.json'] });
    expect(settings.bundle).toEqual({ createUpdaterArtifacts: true });
    expect(() => desktopSettings(tauri, { updateUrl: 'https://example.org/latest.json' })).toThrow(/ZERO1_UPDATE_KEY/);
  });
});

describe('the list of installers', () => {
  it('names what people install', () => {
    for (const name of ['deb/Zero1 Play_0.1.0_amd64.deb', 'appimage/Zero1 Play_0.1.0_amd64.AppImage', 'nsis\\Zero1 Play_0.1.0_x64-setup.exe', 'apk/debug/app-debug.apk']) {
      expect(isInstaller(name), name).toBe(true);
    }
  });

  it('leaves out the programs that only build them', async () => {
    expect(isInstaller('appimage/tools/linuxdeploy-07333c6-x86_64.AppImage')).toBe(false);
    expect(isInstaller('deb/Zero1 Play_0.1.0_amd64/control/control')).toBe(false);
    const workflow = await readFile(new URL('../.github/workflows/apps.yml', import.meta.url), 'utf8');
    expect(workflow).toContain('!apps/play/src-tauri/target/**/release/bundle/**/tools/**');
  });
});

describe('the native projects', () => {
  it('have one name and one identity everywhere', async () => {
    const capacitor = JSON.parse(await read('capacitor.config.json'));
    const gradle = await read('native/android/app/build.gradle');
    expect(capacitor.appId).toBe(tauri.identifier);
    expect(capacitor.appName).toBe(tauri.productName);
    expect(gradle).toContain(`applicationId "${tauri.identifier}"`);
    expect(tauri.version).toBe('../package.json');
  });

  it('keep what a child does out of cloud backups', async () => {
    expect(await read('native/android/app/src/main/AndroidManifest.xml')).toContain('android:allowBackup="false"');
  });

  it('open activity files and packs on every system', async () => {
    const plist = await read('native/ios/App/App/Info.plist');
    const manifest = await read('native/android/app/src/main/AndroidManifest.xml');
    for (const { ext, mimeType } of tauri.bundle.fileAssociations) {
      expect(plist).toContain(`<string>${ext[0]}</string>`);
      expect(plist).toContain(`<string>${mimeType}</string>`);
      expect(manifest).toContain(`android:mimeType="${mimeType}"`);
    }
  });
});

describe('the voices of an Android tablet', () => {
  it('reach the page under the same names on both sides', async () => {
    const folder = 'native/android/app/src/main/java/com/zero1education/play';
    const [activity, plugin] = await Promise.all([read(`${folder}/MainActivity.java`), read(`${folder}/DeviceVoicePlugin.java`)]);
    const page = await readFile(new URL('../packages/runtime/src/platform/android-speech.ts', import.meta.url), 'utf8');
    expect(activity).toContain('registerPlugin(DeviceVoicePlugin.class)');
    expect(plugin).toContain('@CapacitorPlugin(name = "DeviceVoice")');
    expect(page).toContain("registerPlugin<DeviceVoicePlugin>('DeviceVoice')");
    for (const method of ['voices', 'speak', 'stop']) {
      expect(plugin).toMatch(new RegExp(`@PluginMethod\\s+public void ${method}\\(PluginCall call\\)`));
      expect(page).toContain(`tablet.${method}(`);
    }
    for (const event of ['voices', 'speech']) {
      expect(plugin).toContain(`notifyListeners("${event}"`);
      expect(page).toContain(`tablet.addListener('${event}'`);
    }
    // Since Android 11 an app has to say that it would like to see them.
    expect(await read('native/android/app/src/main/AndroidManifest.xml')).toContain('android.intent.action.TTS_SERVICE');
  });
});

describe('recording a voice', () => {
  it('is allowed in every app that people install', async () => {
    const [tablet, iPad, mac, signature] = await Promise.all(
      ['native/android/app/src/main/AndroidManifest.xml', 'native/ios/App/App/Info.plist', 'src-tauri/Info.plist', `src-tauri/${tauri.bundle.macOS.entitlements}`].map(read),
    );
    // Capacitor asks for both, and one that is missing here counts as a no.
    for (const permission of ['RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS']) expect(tablet).toContain(`<uses-permission android:name="android.permission.${permission}" />`);
    // A tablet without a microphone can still have the app.
    expect(tablet).toContain('<uses-feature android:name="android.hardware.microphone" android:required="false" />');
    for (const info of [iPad, mac]) expect(info).toMatch(/<key>NSMicrophoneUsageDescription<\/key>\s*<string>[^<]+<\/string>/);
    expect(signature).toMatch(/<key>com\.apple\.security\.device\.audio-input<\/key>\s*<true\/>/);
  });
});

describe('what a computer still needs', () => {
  const nothing = () => null;
  it('is said before anything is built', () => {
    expect(missingTools('desktop', 'win32', nothing)).toEqual([expect.stringContaining('C++ Build Tools'), expect.stringContaining('Rust')]);
    expect(missingTools('desktop', 'darwin', nothing)).toHaveLength(2);
    expect(missingTools('desktop', 'linux', nothing)).toHaveLength(2);
    expect(missingTools('ios', 'win32', nothing)).toEqual([expect.stringContaining('Mac')]);
  });
  it('is nothing when all tools answer', () => {
    expect(missingTools('desktop', 'win32', () => 'C:\\BuildTools')).toEqual([]);
    expect(missingTools('android', 'linux', () => 'openjdk version "21.0.4"').some((text) => text.includes('Java'))).toBe(false);
    expect(missingTools('android', 'linux', () => 'java version "17.0.1"').some((text) => text.includes('Java'))).toBe(true);
  });
});
