// Checks how each object sits on its 512 canvas: share filled, how far off
// centre, and whether anything is cut off at the edge.
//   node tools/measure-art.mjs "packages/content/build/art/objects/*.svg"
import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { withBrowser } from './lib/browser.mjs';

const files = process.argv.slice(2).flatMap((p) => globSync(p.replaceAll('\\', '/'))).sort();
const items = files.map((file) => ({ id: basename(file, '.svg'), url: `data:image/svg+xml;base64,${readFileSync(file).toString('base64')}` }));
const results = await withBrowser(async (browser) => {
  const page = await browser.newPage();
  return page.evaluate(async (list) => {
    const size = 256;
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const found = [];
    for (const { id, url } of list) {
      const image = new Image();
      image.src = url;
      try {
        await image.decode();
      } catch {
        found.push({ id, note: 'DOES NOT LOAD' });
        continue;
      }
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(image, 0, 0, size, size);
      const { data } = ctx.getImageData(0, 0, size, size);
      let [x0, y0, x1, y1] = [size, size, -1, -1];
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++)
          if (data[(y * size + x) * 4 + 3] > 40) {
            x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
          }
      const w = (x1 - x0 + 1) / size;
      const h = (y1 - y0 + 1) / size;
      const notes = [];
      if (Math.max(w, h) < 0.78) notes.push('too small');
      if (x0 <= 1 || y0 <= 1 || x1 >= size - 2 || y1 >= size - 2) notes.push('touches the edge');
      const dx = (x0 + x1 + 1) / 2 / size - 0.5;
      const dy = (y0 + y1 + 1) / 2 / size - 0.5;
      if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) notes.push('off centre');
      found.push({ id, w, h, dx, dy, note: notes.join(', ') });
    }
    return found;
  }, items);
});
const pct = (v) => `${Math.round(v * 100)}%`.padStart(5);
for (const r of results) console.log(r.w ? `${r.id.padEnd(24)} ${pct(r.w)} x ${pct(r.h)}  centre ${pct(r.dx)} ${pct(r.dy)}  ${r.note}` : `${r.id.padEnd(24)} ${r.note}`);
console.log(`${results.length} drawings, ${results.filter((r) => r.note).length} to look at`);
process.exit(0);
