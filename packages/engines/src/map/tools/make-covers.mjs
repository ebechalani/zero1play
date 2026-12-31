// Makes the small maps on the covers out of the big ones: fewer corners, no small islands. The covers are
// part of the first screen of the app, which must not wait for all the maps. Writes outlines/covers.ts.
//   node packages/engines/src/map/tools/make-covers.mjs          (after make-outlines.mjs)
import { writeFileSync } from 'node:fs';
import { areaOf, simplify } from './geo.mjs';

/** Units of the big maps that are one unit on a cover. */
const COARSE = 4;
/** Triangles and islands smaller than this disappear, in units of the cover. */
const LEAST = { continents: 11, world: 10, mediterranean: 3, lebanon: 5 };
const ISLAND = 26;

function smaller({ width, height, lines, lands, rest, spots, tints }, least) {
  const points = lines.split('|').map((text) => {
    let [x, y] = [0, 0];
    return Array.from(text.matchAll(/(-?\d+),?(-?\d+)/g), ([, dx, dy]) => [(x += Number(dx)) / COARSE, (y += Number(dy)) / COARSE]);
  });
  const lineOf = (index) => (index < 0 ? points[~index].toReversed() : points[index]);
  const isBig = (ring) => areaOf(ring.flatMap(lineOf)) >= ISLAND;
  const used = [];
  const take = (ring) => ring.map((index) => {
    const line = index < 0 ? ~index : index;
    if (!used.includes(line)) used.push(line);
    return index < 0 ? ~used.indexOf(line) : used.indexOf(line);
  });
  const keep = (rings) => (rings.some(isBig) ? rings.filter(isBig) : rings.slice(0, 1)).map(take);
  const kept = { lands: Object.fromEntries(Object.entries(lands).map(([id, rings]) => [id, keep(rings)])), rest: rest.filter(isBig).map(take) };
  const text = used.map((index) => {
    let [x, y] = [0, 0];
    return simplify(points[index], least).map(([a, b]) => {
      const [dx, dy] = [Math.round(a) - x, Math.round(b) - y];
      [x, y] = [x + dx, y + dy];
      return `${dx}${dy < 0 ? '' : ','}${dy}`;
    }).join(' ');
  }).join('|');
  const spot = Object.fromEntries(Object.entries(spots).map(([id, numbers]) => [id, numbers.map((value) => Math.round(value / COARSE))]));
  return { width: width / COARSE, height: Math.round(height / COARSE), lines: text, ...kept, spots: spot, tints };
}

const parts = [];
for (const [map, least] of Object.entries(LEAST)) {
  const { outline } = await import(`../outlines/${map}.ts`);
  parts.push(`  ${map}: ${JSON.stringify(smaller(outline, least))},`);
}
const text = `// Written by tools/make-covers.mjs: the maps of the covers, with few corners.\nimport type { Outline } from '../outline.ts';\n\nexport const COVERS: Record<string, Outline> = {\n${parts.join('\n')}\n};\n`;
writeFileSync(new URL('../outlines/covers.ts', import.meta.url), text);
console.log(`covers.ts ${Math.round(text.length / 1024)} KB`);
