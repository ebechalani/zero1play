// Arabic can be shown without vowel marks, but a voice guesses without them. So what it reads comes from `spoken`, never from `t`.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const ROOT = new URL('../../../', import.meta.url);
const GAMES = 'packages/engines/src/';
const PLACES = [GAMES, 'packages/player/src/', 'packages/studio/src/', 'apps/play/src/', 'apps/admin/src/'];
const files = PLACES.flatMap((place) =>
  readdirSync(new URL(place, ROOT), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !/\.(test|demo)\.tsx?$/.test(file))
    .map((file) => `${place}${file}`),
);

it('gives the voice all vowel marks', () => {
  const bare = files.flatMap((file) =>
    readFileSync(new URL(file, ROOT), 'utf8')
      .split('\n')
      // And a counted sentence comes from `spokenCount`, which also knows the words that the portal has changed.
      .flatMap((line, i) => (/\b(api|audio|companion)\.(say|ask|tell)\((?:`\$\{)?tn?\(/.test(line) || (file.startsWith(GAMES) && /\bpluralForm\(/.test(line)) ? `${file}:${i + 1}` : [])),
  );
  expect(bare).toEqual([]);
});
