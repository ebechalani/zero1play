// Every person has a computer of their own: a browser with its own, lasting profile.
import { chromium, expect, firefox, webkit, type BrowserContext, type Page } from '@playwright/test';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { COMPUTERS, PLAY_URL } from './places.ts';

export interface Computer {
  /** The window of the app. */
  page: Page;
  /** What went wrong in the app, apart from an internet that is not there. */
  errors: string[];
  /** Addresses outside of the test internet that something asked for. There must be none. */
  strangers: string[];
  /** Closes the browser completely and opens it again, as after switching the computer off. */
  restart(path?: string): Promise<Page>;
  close(): Promise<void>;
}

export interface ComputerOptions {
  /** Opens Zero1 Play in a window of its own, like the installed app. */
  installed?: boolean;
  lang?: 'en' | 'fr' | 'ar';
  size?: { width: number; height: number };
  /** The person has asked for less movement. */
  calm?: boolean;
  /** Fingers instead of a mouse. */
  touch?: boolean;
  path?: string;
  /** Where its browser goes: to the app, or to the portal of the administrators. */
  site?: string;
}

/**
 * Usually the Chrome of this computer. E2E_BROWSER=webkit uses the engine of Safari, which is also the one of the Mac app
 * and of every iPad, E2E_BROWSER=firefox that of Firefox.
 */
export const BROWSER = (process.env.E2E_BROWSER ?? 'chrome') as 'chrome' | 'webkit' | 'firefox';
/** How a browser complains about an internet that is not there. */
const NO_INTERNET = BROWSER === 'chrome' ? /net::ERR_|Failed to fetch/ : /Failed to load resource: (?!the server responded)|Load failed|NetworkError|due to access control checks|CORS request did not succeed/;
/** What Firefox says when a picture was not needed any more before it had come. */
const CUT_OFF = /Failed to load ‘(\S+)’\. A ServiceWorker intercepted the request/;
const launch = (folder: string, options: Parameters<typeof chromium.launchPersistentContext>[1] & object, installed: string | false) => {
  if (BROWSER === 'webkit') return webkit.launchPersistentContext(folder, options);
  if (BROWSER === 'firefox') {
    // Firefox does not know "mobile", only fingers.
    const { isMobile: _, ...rest } = options;
    return firefox.launchPersistentContext(folder, { ...rest, firefoxUserPrefs: { 'media.autoplay.default': 0, 'media.volume_scale': '0' } });
  }
  return chromium.launchPersistentContext(folder, {
    ...options,
    channel: 'chrome',
    args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', ...(installed ? [`--app=${installed}`] : [])],
  });
};

/** Turns on a new computer that has never seen Zero1 Play. */
export async function newComputer(name: string, options: ComputerOptions = {}): Promise<Computer> {
  const { installed = false, lang = 'en', size = { width: 1366, height: 768 }, calm = false, touch = false, site = PLAY_URL } = options;
  const folder = join(COMPUTERS, name);
  await rm(folder, { recursive: true, force: true, maxRetries: 5 });
  let context: BrowserContext;
  const start = async (path: string) => {
    const address = `${site}/${path}`;
    context = await launch(
      folder,
      {
        viewport: size,
        reducedMotion: calm ? 'reduce' : 'no-preference',
        hasTouch: touch,
        isMobile: touch,
        locale: { en: 'en-GB', fr: 'fr-FR', ar: 'ar-LB' }[lang],
        acceptDownloads: true,
      },
      installed && address,
    );
    context.on('request', (request) => {
      if (!/^(http:\/\/localhost:\d+\/|data:|blob:)/.test(request.url())) computer.strangers.push(request.url());
    });
    // Only Chrome can open a window like an installed app. The others say that they are one, as an iPad does for an app on its home screen.
    if (installed && BROWSER !== 'chrome') {
      await context.addInitScript(() => {
        const ask = window.matchMedia.bind(window);
        window.matchMedia = (query) => ask(query.includes('display-mode: standalone') ? 'all' : query);
      });
    }
    // A step that cannot be done should say so, instead of using up the time of the whole test.
    context.setDefaultTimeout(60_000);
    const page = context.pages()[0] ?? (await context.newPage());
    page.on('pageerror', (error) => computer.errors.push(String(error)));
    page.on('console', async (message) => {
      if (message.type() !== 'error' || NO_INTERNET.test(message.text())) return;
      const file = CUT_OFF.exec(message.text())?.[1];
      // The file itself has to be there, unless the window was closed.
      const isThere = file && (await page.evaluate((address) => fetch(address).then(({ ok }) => ok, () => false), file).catch(() => true));
      if (!isThere) computer.errors.push(message.text());
    });
    if (!installed || !page.url().startsWith(site)) await page.goto(address);
    computer.page = page;
    return page;
  };
  const computer: Computer = {
    page: null as unknown as Page,
    errors: [],
    strangers: [],
    async restart(path = '') {
      await context.close();
      return start(path);
    },
    close: () => context.close(),
  };
  await start(options.path ?? '');
  return computer;
}

/** The app says itself when everything is stored that a start without the internet needs. */
export async function waitUntilOfflineReady(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state ?? 'none'), { timeout: 90_000 }).toBe('activated');
}

/** Follows an address inside the app, without loading the page again. */
export const goTo = (page: Page, path: string) => page.evaluate((to) => void (location.hash = `#${to}`), path);
