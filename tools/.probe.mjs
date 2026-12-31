import { withBrowser } from './lib/browser.mjs';
import { writeFileSync } from 'node:fs';
const file = new URL('../packages/player/src/zz-probe.demo.tsx', import.meta.url);
await withBrowser(async (browser) => {
  const context = await browser.newContext(); const page = await context.newPage();
  page.on('pageerror', (e) => console.log('error', e.message.slice(0, 200)));
  const read = async () => { const t = Date.now(); await page.goto('http://localhost:5198/?demo=player/zz-probe&name=Probe'); const text = await page.textContent('#root', { timeout: 20000 }); console.log(text, Date.now() - t, 'ms', await page.evaluate(() => performance.getEntriesByType('resource').length), 'files'); };
  await read(); await read();
  writeFileSync(file, 'export const Probe = () => <p id="probe">second</p>;\n'); await new Promise((r) => setTimeout(r, 300)); await read();
  writeFileSync(file, 'export const Probe = () => <p id="probe">broken</b>;\n'); await new Promise((r) => setTimeout(r, 300)); await read().catch((e) => console.log(String(e).split('\n')[0]));
  writeFileSync(file, 'export const Probe = () => <p id="probe">third</p>;\n'); await new Promise((r) => setTimeout(r, 300)); await read();
  await context.close();
});
process.exit(0);
