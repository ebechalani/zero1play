// Computes the sounds of things into packages/content/build/sounds and checks what can be
// checked without listening. The same source always gives the same bytes.
//   node packages/content/scripts/build-sounds.ts [id …]
import { globSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodeWav } from '@zero1/audio/synth/wav.ts';
import { problemsOf } from '../sounds/check.ts';
import { finished } from '../sounds/finish.ts';
import { SOUNDS } from '../sounds/index.ts';

const out = fileURLToPath(new URL('../build/sounds', import.meta.url));
const only = process.argv.slice(2);
mkdirSync(out, { recursive: true });

// A sound that was taken out of the collection must not live on in old files.
const known = new Set(SOUNDS.map(({ id }) => `${id}.wav`));
for (const file of globSync('*.wav', { cwd: out })) if (!known.has(basename(file))) rmSync(join(out, file));

const problems: string[] = [];
let bytes = 0;
let count = 0;
for (const sound of SOUNDS) {
  if (only.length > 0 && !only.includes(sound.id)) continue;
  const samples = finished(sound);
  problems.push(...problemsOf(samples, sound.rate).map((problem) => `${sound.id}: ${problem}`));
  const file = encodeWav(samples, sound.rate);
  writeFileSync(join(out, `${sound.id}.wav`), file);
  bytes += file.length;
  count++;
}
console.log(`${count} sounds, ${Math.round(bytes / 1000)} KB`);
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
