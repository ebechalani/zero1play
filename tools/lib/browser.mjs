// Shared headless Chrome for screenshots. Reuses the long-running browser
// started by `node tools/browser-server.mjs` when there is one, so taking a
// picture costs a tab and not a whole browser.
import { chromium } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ENDPOINT_FILE = fileURLToPath(new URL('../../.artifacts/browser-endpoint.txt', import.meta.url));
export const LAUNCH_ARGS = ['--force-color-profile=srgb', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required'];

/** Finds an installed browser, so nothing has to be downloaded. */
export const CHANNEL = process.env.ZERO1_BROWSER ?? 'chrome';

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
  // A frame for the observers, then no picture may be in the making.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30))));
  await page.waitForFunction(() => !document.querySelector('img[data-drawing]'), null, { timeout }).catch(() => {});
}

export async function withBrowser(run) {
  let browser;
  let shared = false;
  if (existsSync(ENDPOINT_FILE)) {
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
