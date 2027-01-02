// Shared headless Chrome for screenshots. Reuses the long-running browser
// started by `node tools/browser-server.mjs` when there is one, so taking a
// picture costs a tab and not a whole browser.
import { chromium, firefox, webkit } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ENDPOINT_FILE = fileURLToPath(new URL('../../.artifacts/browser-endpoint.txt', import.meta.url));
export const LAUNCH_ARGS = ['--force-color-profile=srgb', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required'];

/** Finds an installed browser, so nothing has to be downloaded. */
export const CHANNEL = process.env.ZERO1_BROWSER ?? 'chrome';
/** E2E_BROWSER=webkit takes the engine of Safari, E2E_BROWSER=firefox that of Firefox, as in the browser tests. */
const OTHER = { webkit, firefox }[process.env.E2E_BROWSER];

/**
 * Drawings become bitmaps in the background, and only near the visible part (packages/art/src/bitmap.ts).
 * Waits until all that can be seen are there. With `full` the window becomes as high as the page.
 */
export async function picturesReady(page, { full = false, timeout = 10_000 } = {}) {
  if (full) {
    const { width, height } = page.viewportSize();
    const needed = await page.evaluate(() => document.documentElement.scrollHeight);
    if (needed > height) await page.setViewportSize({ width, height: Math.min(needed, 16_000) });
  }
  // A frame for the observers, then no picture may be in the making, and no empty one may stand in for another.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30))));
  await page
    .waitForFunction(
      () => {
        const isEmpty = (image) => image.getAttribute('src')?.startsWith("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='");
        const isSeen = (image) => {
          const { left, right, top, bottom, width } = image.getBoundingClientRect();
          return width > 0 && right > 0 && left < innerWidth && bottom > 0 && top < innerHeight;
        };
        return !document.querySelector('img[data-drawing]') && ![...document.images].some((image) => isEmpty(image) && isSeen(image));
      },
      null,
      { timeout },
    )
    .catch(() => {});
}

export const isWorkbenchThere = () => fetch('http://localhost:5199/').then((answer) => answer.ok, () => false);

/** Waits until the workbench answers, a minute at most. It may just be starting. */
export async function workbenchThere() {
  for (let i = 0; i < 120; i++) {
    if (await isWorkbenchThere()) return;
    await new Promise((done) => setTimeout(done, 500));
  }
}

export async function withBrowser(run) {
  let browser = await OTHER?.launch();
  let shared = false;
  if (!browser && existsSync(ENDPOINT_FILE)) {
    try {
      browser = await chromium.connect(readFileSync(ENDPOINT_FILE, 'utf8').trim(), { timeout: 4000 });
      shared = true;
    } catch {
      /* The shared browser is gone; start our own. */
    }
  }
  browser ??= await chromium.launch({ channel: CHANNEL, args: LAUNCH_ARGS });
  try {
    return await run(browser);
  } finally {
    await browser.close().catch(() => {});
    if (shared) process.exitCode ??= 0;
  }
}
