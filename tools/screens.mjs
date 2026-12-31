// Many screens of the workbench on one picture, to see at a glance how something looks everywhere.
//   node tools/screens.mjs out.png "engines/memory/memory&name=Game&lang=en&level=1@1366x768" "…&lang=ar&level=3@390x844" …
// Each screen is "<address after ?demo=>@<width>x<height>". Without a size it is 1366x768.
// Options: --high 420 (height of a row)  --wait 900 (ms)  --click "<selector>;<selector>" (on every screen)
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { picturesReady, withBrowser, workbenchThere } from './lib/browser.mjs';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args.splice(i, 2)[1];
};
const high = Number(option('high', 420));
const wait = Number(option('wait', 900));
const clicks = option('click', '').split(';').filter(Boolean);
const [out, ...screens] = args;
if (!out || screens.length === 0) {
  console.error('Usage: node tools/screens.mjs <out.png> "<demo address>@<width>x<height>" … [options]');
  process.exit(1);
}
const file = resolve(out);
mkdirSync(dirname(file), { recursive: true });

/** So many screens are drawn at the same time. More would only wait for each other. */
const TOGETHER = 3;
/** The width of the whole picture. */
const WIDTH = 1960;

async function shoot(browser, screen) {
  const [, address, width = 1366, height = 768] = /^(.*?)(?:@(\d+)x(\d+))?$/.exec(screen);
  const size = { width: Number(width), height: Number(height) };
  for (let attempt = 1; ; attempt++) {
    const context = await browser.newContext({ viewport: size, hasTouch: size.width < 1100, reducedMotion: address.includes('reduced=1') ? 'reduce' : 'no-preference' });
    const errors = [];
    try {
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
      page.on('console', (message) => message.type() === 'error' && errors.push(`console: ${message.text()}`));
      await workbenchThere();
      await page.goto(`http://localhost:5199/?demo=${address}`, { waitUntil: 'load', timeout: 30_000 });
      await page.addStyleTag({ content: 'vite-error-overlay { display: none !important; }' });
      await page.waitForFunction(() => (document.getElementById('root')?.childElementCount ?? 1) > 0, null, { timeout: 20_000 }).catch(() => {
        // A busy computer is slow. An empty page stays empty.
        if (attempt < 3) throw new Error('The page is empty.');
        errors.push('The page is empty.');
      });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(wait);
      for (const selector of clicks) {
        await page.click(selector, { timeout: 15_000 });
        await page.waitForTimeout(350);
      }
      await picturesReady(page);
      const picture = (await page.screenshot({ type: 'jpeg', quality: 88 })).toString('base64');
      return { address, ...size, picture, errors: [...new Set(errors)].slice(0, 5) };
    } catch (error) {
      if (attempt === 3) return { address, ...size, picture: '', errors: [String(error).split('\n')[0]] };
    } finally {
      await context.close();
    }
  }
}

const told = await withBrowser(async (browser) => {
  const shots = [];
  const queue = screens.entries();
  await Promise.all(
    Array.from({ length: TOGETHER }, async () => {
      for (const [index, screen] of queue) shots[index] = await shoot(browser, screen);
    }),
  );
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 600 } });
  const label = ({ address, width, height }) => `${address.replace(/^.*?\/([^/&]+)&/, '$1 ').replaceAll('&', ' ')} ${width}x${height}`;
  await page.setContent(`
    <style>
      body { display: flex; flex-wrap: wrap; gap: 10px; margin: 0; padding: 10px; background: #5b6275; font: 700 15px sans-serif; color: #fff; }
      figure { margin: 0; } figcaption { max-width: min(100%, 60ch); padding-bottom: 3px; } img { display: block; height: ${high}px; }
    </style>
    ${shots.map((shot) => `<figure style="width: ${Math.round((shot.width / shot.height) * high)}px"><figcaption>${label(shot)}</figcaption><img src="data:image/jpeg;base64,${shot.picture}"></figure>`).join('')}`);
  await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode().catch(() => {}))));
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
  return shots;
});
console.log(`${told.length} screens -> ${file}`);
for (const { address, errors } of told) if (errors.length > 0) console.log(`${address}\n  ${errors.join('\n  ')}`);
process.exit(told.some(({ errors }) => errors.length > 0) ? 1 : 0);
