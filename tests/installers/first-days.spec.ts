// What people do first with an app that has just been built: they install it, start it, play a game,
// close it, and look for their stars on the next day.
//   SYSTEM       windows, macos, linux or android
//   INSTALLERS   the folder with the installers
//   PICTURES     the folder for photographs of the screen
// It installs programs for good, so it only runs on the computers of GitHub.
import { _android as android, chromium, expect, test, type Page } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { picturesReady } from '../../tools/lib/browser.mjs';
import { goTo } from '../e2e/computers.ts';
import { begin, openPresents, playMemory } from '../e2e/people.ts';

const ID = 'com.zero1education.play';
const NAME = 'Zero1 Play';
const { SYSTEM = '', INSTALLERS = '', PICTURES = '', LOCALAPPDATA = '', ProgramFiles = '' } = process.env;
/** Where the part of Windows that shows the app lets a test look inside. */
const PORT = 9222;

const run = (program: string, ...args: string[]) => execFileSync(program, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
function installer(ending: string): string {
  const name = readdirSync(INSTALLERS, { recursive: true, encoding: 'utf8' }).find((file) => file.endsWith(ending));
  if (!name) throw new Error(`There is no ${ending} in ${INSTALLERS}.`);
  return resolve(INSTALLERS, name);
}

/** The app in its window, where a test can read and touch everything. */
interface OpenApp {
  page: Page;
  close(): Promise<unknown>;
}

async function openOnWindows(program: string): Promise<OpenApp> {
  // A variable would do for an ordinary user. For administrators, such as those of GitHub, only this place counts.
  run('reg', 'add', 'HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments', '/v', 'zero1-play.exe', '/d', `--remote-debugging-port=${PORT}`, '/f');
  spawn(program, { stdio: 'ignore' });
  let page: Page | undefined;
  await expect(async () => {
    const browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
    page = browser.contexts()[0].pages()[0];
    expect(page).toBeTruthy();
  }).toPass({ timeout: 120_000 });
  return {
    page: page!,
    async close() {
      // Asks the window to close, like the cross in its corner.
      run('taskkill', '/IM', 'zero1-play.exe');
      await expect.poll(() => run('tasklist', '/FI', 'IMAGENAME eq zero1-play.exe')).not.toContain('zero1-play.exe');
    },
  };
}

async function openOnAndroid(): Promise<OpenApp> {
  run('adb', 'shell', 'am', 'start', '-W', '-n', `${ID}/.MainActivity`);
  const [device] = await android.devices();
  const view = await device.webView({ pkg: ID }, { timeout: 120_000 });
  return {
    page: await view.page(),
    async close() {
      await device.close();
      run('adb', 'shell', 'am', 'force-stop', ID);
    },
  };
}

/** What the app complained about. */
const errors: string[] = [];
async function photograph(page: Page, name: string) {
  const since = performance.now();
  // The imitated tablet has no graphics chip, and right after it was switched on it has a lot to do.
  await picturesReady(page, { timeout: 180_000 });
  // What a slow computer keeps a child waiting for.
  console.log(`${name}: every drawing was there after ${((performance.now() - since) / 1000).toFixed(1)} s`);
  expect(await page.locator('img[data-drawing]').count(), 'drawings that never came').toBe(0);
  // And a moment for the screen to show them.
  await new Promise((done) => setTimeout(done, 1_000));
  writeFileSync(join(PICTURES, `${name}.jpg`), await page.screenshot({ type: 'jpeg', quality: 70, scale: 'css' }));
}

/** The numbers that a program of a Mac answers with. */
const tell = (program: string, order: string) => run('osascript', '-e', `tell application "${program}" to ${order}`).split(',').map(Number);
const photographScreen = (name: string) => run('screencapture', '-x', '-t', 'jpg', join(PICTURES, `${name}.jpg`));

/** Opens the app and waits for the home screen. */
async function start(open: () => Promise<OpenApp>): Promise<OpenApp> {
  const app = await open();
  app.page.setDefaultTimeout(60_000);
  app.page.on('pageerror', (error) => errors.push(String(error)));
  app.page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await app.page.locator('.home:not([data-waiting], [data-opening])').first().waitFor({ timeout: 120_000 });
  return app;
}

const firstDay = (open: () => Promise<OpenApp>) =>
  test.step('The first day', async () => {
    const { page, close } = await start(open);
    console.log(await page.evaluate(() => `${innerWidth} x ${innerHeight}, ${navigator.userAgent}`));
    await photograph(page, '1-first-start');
    await begin(page, 'en');
    await photograph(page, '2-home');

    const { packs } = JSON.parse(readFileSync(fileURLToPath(new URL('../../apps/play/public/starter/index.json', import.meta.url)), 'utf8')) as { packs: unknown[] };
    await goTo(page, '/packs');
    // The collection and every pack. One that is not inside the app would stand on a second shelf, or nowhere.
    await expect(page.locator('.packs-shelf').first().getByRole('listitem')).toHaveCount(packs.length + 1);
    await expect(page.getByText('You have everything there is')).toBeVisible();
    await photograph(page, '3-packs');

    await goTo(page, '/play/lebanon-pairs');
    await playMemory(page);
    await photograph(page, '4-end-of-a-game');
    await openPresents(page);
    await close();
  });

const nextDay = (open: () => Promise<OpenApp>, name = 'The next day') =>
  test.step(name, async () => {
    const { page, close } = await start(open);
    await goTo(page, '/worlds');
    await expect(page.getByRole('button', { name: /^My world, [1-9]\d* stars?$/ })).toBeVisible();
    await photograph(page, '5-next-day');
    await close();
  });

/** On two systems no test can look inside. But the app stores a first child once its page has started and works. */
async function firstStart([program, ...args]: string[], data: string, env: NodeJS.ProcessEnv = {}) {
  // In a group of its own, so that everything ends that it has started.
  const app = spawn(program, args, { stdio: 'inherit', detached: true, env: { ...process.env, ...env } });
  await expect(() => {
    const database = new DatabaseSync(join(data, 'zero1play.db'), { readOnly: true });
    try {
      expect(database.prepare("SELECT id FROM docs WHERE store = 'profiles'").all()).toHaveLength(1);
    } finally {
      database.close();
    }
  }).toPass({ timeout: 120_000 });
  // A program that breaks down soon after its start has the time to do so.
  await new Promise((done) => setTimeout(done, 15_000));
  if (SYSTEM === 'macos') {
    photographScreen('1-first-start');
    const [x, y, width, height] = tell('System Events', 'tell process "zero1-play" to get {position, size} of window 1');
    const [, , screenWidth, screenHeight] = tell('Finder', 'get bounds of window of desktop');
    expect(x >= 0 && y >= 0 && x + width <= screenWidth && y + height <= screenHeight, `${width} x ${height} at ${x}, ${y} on ${screenWidth} x ${screenHeight}`).toBe(true);
  }
  expect(app.exitCode).toBeNull();
  process.kill(-app.pid!);
}

test(`the app on ${SYSTEM}`, async () => {
  test.skip(!process.env.GITHUB_ACTIONS, 'It would install programs on your computer.');
  mkdirSync(PICTURES, { recursive: true });
  switch (SYSTEM) {
    case 'windows': {
      const forOne = join(LOCALAPPDATA, NAME);
      run(installer('-setup.exe'), '/S');
      await firstDay(() => openOnWindows(join(forOne, 'zero1-play.exe')));
      await nextDay(() => openOnWindows(join(forOne, 'zero1-play.exe')));
      // The school installs the app for everybody instead. What the child has done is still there.
      run(join(forOne, 'uninstall.exe'), '/S');
      await expect.poll(() => existsSync(join(forOne, 'zero1-play.exe'))).toBe(false);
      run('msiexec', '/i', installer('.msi'), '/qn', '/norestart');
      await nextDay(() => openOnWindows(join(ProgramFiles, NAME, 'zero1-play.exe')), 'The installer for schools');
      break;
    }
    case 'android':
      run('adb', 'install', installer('.apk'));
      await firstDay(openOnAndroid);
      await nextDay(openOnAndroid);
      break;
    case 'macos': {
      const disk = '/Volumes/zero1-play';
      const app = `/Applications/${NAME}.app`;
      run('hdiutil', 'attach', installer('.dmg'), '-mountpoint', disk);
      // The window with the picture that shows where to drag the app.
      run('open', disk);
      await new Promise((done) => setTimeout(done, 8_000));
      photographScreen('0-disk');
      cpSync(join(disk, `${NAME}.app`), app, { recursive: true, verbatimSymlinks: true });
      run('hdiutil', 'detach', disk, '-force');
      // A Mac calls a downloaded app with an incomplete signature "damaged", and offers no way to open it.
      run('codesign', '--verify', '--deep', '--strict', app);
      await firstStart([join(app, 'Contents', 'MacOS', 'zero1-play')], join(homedir(), 'Library', 'Application Support', ID));
      break;
    }
    case 'linux': {
      const onAScreen = ['xvfb-run', '-a', 'dbus-run-session', '--'];
      run('sudo', 'apt-get', 'install', '-y', installer('.deb'));
      await firstStart([...onAScreen, 'zero1-play'], join(homedir(), '.config', ID));
      // The file for every other Linux, for somebody who has never played.
      const everyLinux = installer('.AppImage');
      chmodSync(everyLinux, 0o755);
      const settings = mkdtempSync(join(tmpdir(), 'zero1-play-'));
      await firstStart([...onAScreen, everyLinux], join(settings, ID), { XDG_CONFIG_HOME: settings });
      break;
    }
    default:
      throw new Error(`There is no app for "${SYSTEM}".`);
  }
  expect(errors).toEqual([]);
});
