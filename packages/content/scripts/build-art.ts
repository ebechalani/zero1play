// Draws every library picture into packages/content/build/art and checks the
// technical rules of docs/ART_DIRECTION.md.
//   node packages/content/scripts/build-art.ts [name-of-one-source-file …]
import { globSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { optimize } from 'svgo';
import type { Drawing } from '../art/define.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const only = process.argv.slice(2);
const LIMITS = { objects: 24_000, backgrounds: 110_000 };
const problems: string[] = [];
const seen = new Map<string, string>();
let total = 0;

for (const kind of ['objects', 'backgrounds'] as const) {
  const outDir = join(root, 'build', 'art', kind);
  mkdirSync(outDir, { recursive: true });
  for (const file of globSync(`art/${kind}/*.ts`, { cwd: root }).sort()) {
    const name = basename(file, '.ts');
    if (only.length > 0 && !only.includes(name)) continue;
    const drawings = (await import(pathToFileURL(join(root, file)).href)).default as Drawing[];
    for (const drawing of drawings) {
      if (seen.has(drawing.id)) problems.push(`${drawing.id}: drawn twice (${seen.get(drawing.id)} and ${name})`);
      seen.set(drawing.id, name);
      const { data } = optimize(drawing.svg(), {
        multipass: true,
        plugins: [{ name: 'preset-default', params: { overrides: { cleanupIds: false } } }, 'sortAttrs'],
      });
      if (/<text|<script|<foreignObject|<image|href="(?!#)|\son\w+=/i.test(data)) problems.push(`${drawing.id}: contains something that is not allowed in artwork`);
      if (/NaN|undefined|Infinity/.test(data)) problems.push(`${drawing.id}: contains a broken number`);
      if (data.length > LIMITS[kind]) problems.push(`${drawing.id}: ${Math.round(data.length / 1000)} KB, the limit is ${LIMITS[kind] / 1000} KB`);
      writeFileSync(join(outDir, `${drawing.id}.svg`), data);
      total++;
    }
  }
}
console.log(`${total} drawings`);
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
