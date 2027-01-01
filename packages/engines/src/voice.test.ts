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

/** What a name says that goes to the voice later. */
const LATER = /\b(spoken|toStrangers)\w*\s*[:=][^=].*[^\w.]tn?\(/;

/** The lines where something is said at once with words from `t` or `tn`, wherever they stand between the brackets. */
function saidBare(text: string): number[] {
  return [...text.matchAll(/\b(api|audio|companion|voice)\??\.(say|ask|tell)\(/g)].flatMap(({ index, 0: call }) => {
    let [end, open] = [index + call.length, 1];
    for (; open > 0 && end < text.length; end++) open += text[end] === '(' ? 1 : text[end] === ')' ? -1 : 0;
    return /(^|[^\w.])tn?\(/.test(text.slice(index + call.length, end)) ? [text.slice(0, index).split('\n').length] : [];
  });
}

it('gives the voice all vowel marks', () => {
  const bare = files.flatMap((file) => {
    const text = readFileSync(new URL(file, ROOT), 'utf8');
    // And a counted sentence comes from `spokenCount`, which also knows the words that the portal has changed.
    const lines = text.split('\n').flatMap((line, i) => (LATER.test(line) || (file.startsWith(GAMES) && /\bpluralForm\(/.test(line)) ? [i + 1] : []));
    return [...saidBare(text), ...lines].map((line) => `${file}:${line}`);
  });
  expect(bare).toEqual([]);
});

it('notices bare words wherever they stand', () => {
  for (const code of ['api.say(t(S.hi))', 'api.say(isNew ? t(S.hi) : spoken(S.again))', 'voice.say(`${spoken(S.hi)} ${tn(S.left, 2)}`)', 'void api.say(\n  t(S.hi),\n)']) expect(saidBare(code), code).toHaveLength(1);
  for (const code of ['api.say(spoken(S.hi))', 'api.say(n(3)); api.announce(t(S.hi))', 'api.say(split(text))']) expect(saidBare(code), code).toEqual([]);
});
