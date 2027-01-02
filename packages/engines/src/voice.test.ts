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

/** The lines where words from `t` or `tn` stand between such a beginning and its end, in whatever brackets. */
function bareAfter(beginning: RegExp, endsOf: (beginning: string) => string, text: string): number[] {
  return [...text.matchAll(beginning)].flatMap(({ index, 0: first }) => {
    const start = index + first.length;
    const ends = endsOf(first);
    let [end, open] = [start, 0];
    for (; end < text.length && !(open === 0 && ends.includes(text[end]!)); end++) open += '([{'.includes(text[end]!) ? 1 : ')]}'.includes(text[end]!) ? -1 : 0;
    return /(^|[^\w.])tn?\(/.test(text.slice(start, end)) ? [text.slice(0, index).split('\n').length] : [];
  });
}
/** What is said at once. */
const saidBare = (text: string) => bareAfter(/\b(api|audio|companion|voice)\??\.(say|ask|tell)\(/g, () => ')', text);
/** What a name keeps for the voice. */
const keptBare = (text: string) => bareAfter(/\b(spoken|toStrangers)\w*\s*[:=](?![=>])\s*\{?/g, (first) => (first.endsWith('{') ? '}' : ',;)]}'), text);

it('gives the voice all vowel marks', () => {
  const bare = files.flatMap((file) => {
    const text = readFileSync(new URL(file, ROOT), 'utf8');
    // And a counted sentence comes from `spokenCount`, which also knows the words that the portal has changed.
    const lines = text.split('\n').flatMap((line, i) => (file.startsWith(GAMES) && /\bpluralForm\(/.test(line) ? [i + 1] : []));
    return [...saidBare(text), ...keptBare(text), ...lines].map((line) => `${file}:${line}`);
  });
  expect(bare).toEqual([]);
});

it('notices bare words wherever they stand', () => {
  for (const code of ['api.say(t(S.hi))', 'api.say(isNew ? t(S.hi) : spoken(S.again))', 'voice.say(`${spoken(S.hi)} ${tn(S.left, 2)}`)', 'void api.say(\n  t(S.hi),\n)']) expect(saidBare(code), code).toHaveLength(1);
  for (const code of ['api.say(spoken(S.hi))', 'api.say(n(3)); api.announce(t(S.hi))', 'api.say(split(text))']) expect(saidBare(code), code).toEqual([]);
  for (const code of ['const spokenTip = t(S.tip);', '{ toStrangers: t(S.hi) }', 'spokenTip: tn(S.left, 2),', 'const spokenTip = (a, b) =>\n  t(S.tip, { a, b });', '<Row spoken={t(S.hi)} />', 'const spoken = {\n  tip: t(S.tip),\n};']) expect(keptBare(code), code).toHaveLength(1);
  for (const code of ['return { spoken: spoken(S.a), shown: t(S.a) };', 'const spokenTip = spoken(S.tip);\nconst tip = t(S.tip);', '<Row spoken={spoken(S.a)} shown={t(S.a)} />', 'if (spoken === t(S.hi)) return;']) expect(keptBare(code), code).toEqual([]);
});
