// Renders SVG or PNG files into one labelled picture, to judge artwork by eye.
//   node tools/sheet.mjs "packages/content/art/build/objects/*.svg" --out .artifacts/objects.png
// Options: --cell 220  --cols 6  --bg paper|sky|dark|checker|<css>  --width 1600  --silhouette
import { globSync, mkdirSync, readFileSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { withBrowser } from './lib/browser.mjs';

const args = process.argv.slice(2);
if (args[0]?.endsWith('.png') && !args.includes('--out')) await import('./screens.mjs'); // for a while
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const patterns = args.filter((arg, i) => !arg.startsWith('--') && !(args[i - 1]?.startsWith('--') && args[i - 1] !== '--silhouette'));
const files = patterns.flatMap((p) => globSync(p.replaceAll('\\', '/'))).sort();
if (files.length === 0) {
  console.error('No files match', patterns);
  process.exit(1);
}
const cell = Number(option('cell', 220));
const cols = Number(option('cols', Math.min(files.length, Math.floor(1500 / cell))));
const out = resolve(option('out', '.artifacts/sheet.png'));
const backgrounds = {
  paper: '#FFFCF5',
  sky: 'linear-gradient(#BDE6FF,#E9F8FF)',
  dark: '#1E2A5A',
  checker: 'repeating-conic-gradient(#E7ECF8 0 25%, #fff 0 50%) 0 0/24px 24px',
};
const bg = backgrounds[option('bg', 'paper')] ?? option('bg', 'paper');
const silhouette = args.includes('--silhouette');
const type = { '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const cells = files.map((file) => {
  const data = `data:${type[extname(file)]};base64,${readFileSync(file).toString('base64')}`;
  return `<figure><img src="${data}"/>${silhouette ? `<img class="sil" src="${data}"/>` : ''}<figcaption>${basename(file, extname(file))}</figcaption></figure>`;
});
const html = `<!doctype html><style>
*{box-sizing:border-box}body{margin:0;padding:16px;background:${bg};font:600 13px/1.2 system-ui;color:${option('bg') === 'dark' ? '#fff' : '#1E2A5A'}}
main{display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:12px}
figure{margin:0;text-align:center}img{width:${cell}px;height:auto;max-height:${cell * 1.4}px;object-fit:contain;display:block}
.sil{width:${cell * 0.35}px;margin:4px auto;filter:brightness(0) opacity(.75)}figcaption{padding-top:4px}</style><main>${cells.join('')}</main>`;
await withBrowser(async (browser) => {
  const page = await browser.newPage({ viewport: { width: cols * cell + (cols - 1) * 12 + 32, height: 600 } });
  await page.setContent(html, { waitUntil: 'load' });
  mkdirSync(dirname(out), { recursive: true });
  await page.screenshot({ path: out, fullPage: true });
  await page.close();
});
console.log(`${files.length} drawings -> ${out}`);
process.exit(0);
