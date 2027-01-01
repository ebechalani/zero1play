// Arabic can be shown without vowel marks, but a voice guesses without them. So what it reads comes from `spoken`, never from `t`.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const HERE = new URL('./', import.meta.url);
const files = readdirSync(HERE, { recursive: true, encoding: 'utf8' }).filter((file) => /\.tsx?$/.test(file) && !/\.(test|demo)\.tsx?$/.test(file));

it('gives the voice all vowel marks', () => {
  const bare = files.flatMap((file) =>
    readFileSync(new URL(file, HERE), 'utf8')
      .split('\n')
      // And a counted sentence comes from `spokenCount`, which also knows the words that the portal has changed.
      .flatMap((line, i) => (/\bapi\.(say|ask)\((?:`\$\{)?tn?\(|\bpluralForm\(/.test(line) ? `${file}:${i + 1}` : [])),
  );
  expect(bare).toEqual([]);
});
