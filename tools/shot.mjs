// Takes screenshots of a workbench demo or any URL, and prints page errors.
//   node tools/shot.mjs engines/memory/memory --name Easy --lang ar --size 1366x768 --out .artifacts/memory.png
//   node tools/shot.mjs http://localhost:5173/#/home --size 1366x768,390x844
// Options: --wait 600 (ms)  --reduced  --full  --click "<selector>;<selector>"  --keys "Tab;Enter"  --text (print visible text)
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { picturesReady, withBrowser } from './lib/browser.mjs';

const args = process.argv.slice(2);
const target = args[0];
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const flag = (name) => args.includes(`--${name}`);
if (!target) {
  console.error('Usage: node tools/shot.mjs <demo or url> [options]');
  process.exit(1);
}
const lang = option('lang', 'en');
const params = new URLSearchParams({ demo: target, lang });
if (option('name')) params.set('name', option('name'));
if (flag('reduced')) params.set('reduced', '1');
const url = /^https?:/.test(target) ? target : `http://localhost:5199/?${params}`;
const sizes = option('size', '1366x768').split(',').map((s) => s.split('x').map(Number));
const out = resolve(option('out', '.artifacts/shot.png'));
mkdirSync(dirname(out), { recursive: true });

let failed = false;
await withBrowser(async (browser) => {
  for (const [width, height] of sizes) await attempt(() => shoot(browser, width, height));
});
process.exit(failed ? 1 : 0);

/** A page can be interrupted while the dev server warms up. Try again before giving up. */
async function attempt(run, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      return await run();
    } catch (error) {
      if (i === tries || !/context was destroyed|navigation|Target.*closed|ERR_/.test(String(error))) throw error;
    }
  }
}

async function shoot(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: flag('reduced') ? 'reduce' : 'no-preference', hasTouch: width < 1100 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
  page.on('console', (message) => message.type() === 'error' && errors.push(`console: ${message.text()}`));
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  // The dev server also tells this page about half-written files that somebody else is working on.
  await page.addStyleTag({ content: 'vite-error-overlay { display: none !important; }' });
  // On a busy computer the first render can come seconds after the page has loaded.
  const isEmpty = () => (document.getElementById('root')?.childElementCount ?? 1) === 0;
  await page.waitForFunction(() => (document.getElementById('root')?.childElementCount ?? 1) > 0, null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(Number(option('wait', 700)));
  for (const selector of (option('click', '') || '').split(';').filter(Boolean)) {
    await page.click(selector, { timeout: 5000 });
    await page.waitForTimeout(350);
  }
  for (const key of (option('keys', '') || '').split(';').filter(Boolean)) {
    await page.keyboard.press(key);
    await page.waitForTimeout(150);
  }
  if (await page.evaluate(isEmpty)) errors.push('The page is empty. Look for a broken import with: npx tsc -p tsconfig.json');
  await picturesReady(page, { full: flag('full') });
  const file = sizes.length > 1 ? out.replace(/\.png$/, `-${width}x${height}.png`) : out;
  await page.screenshot({ path: file, fullPage: flag('full') });
  console.log(`${width}x${height} -> ${file}`);
  if (flag('text')) console.log(await page.evaluate(() => document.body.innerText.slice(0, 3000)));
  if (errors.length > 0) {
    failed = true;
    console.log([...new Set(errors)].slice(0, 12).join('\n'));
  }
  await context.close();
}
