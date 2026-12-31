import { createRng, EMPTY_CATALOG, LANGS, stripTashkeel, zResource, type Difficulty, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { CORE_RESOURCES, PACK_RESOURCES } from '@zero1/content/resources/index.ts';
import { ACCENTS, ALPHABET } from '@zero1/engine-sdk/pads/layouts.ts';
import { plainSign } from '@zero1/engine-sdk/pads/match.ts';
import { describe, expect, it } from 'vitest';
import { letters, type BalloonsRound, type BuildRound, type GuessRound, type LettersMode, type LettersRound, type MissingRound } from './logic.ts';
import { finderOf, isGood } from './plan.ts';
import { SOUNDS } from './sounds.ts';
import { fits, isGiven, lengthOf, lettersOf, wordOf } from './words.ts';

const time = '2026-01-01T00:00:00.000Z';
const seeds = [...CORE_RESOURCES, ...Object.values(PACK_RESOURCES).flat()].filter(({ kind }) => kind === 'object' || kind === 'animal');
/** Everything in the library that has a name to play with. */
const LIBRARY: Resource[] = seeds.map(({ id, kind, name, category }) =>
  zResource.parse({ id, version: 1, kind, name, category, image: { hash: Buffer.from(id).toString('hex').slice(0, 64).padEnd(64, '0'), mime: 'image/svg+xml', bytes: 1 }, createdAt: time, updatedAt: time }),
);
const byId = new Map(LIBRARY.map((resource) => [resource.id, resource]));
const SEEDS = Array.from({ length: 16 }, (_, i) => i + 1);
const LEVELS: Difficulty[] = [1, 2, 3];
const wordsOf = (lang: Lang) => new Set(LIBRARY.flatMap((resource) => wordOf(resource, lang) ?? []).map(plainSign));

function rounds<R extends LettersRound>(mode: LettersMode, difficulty: Difficulty, seed: number, lang: Lang, preset: object = {}, resources = LIBRARY, count: number | null = null): R[] {
  const config = letters.createConfig({ resources: resources.slice(0, 200), catalog: EMPTY_CATALOG, preset: { mode, ...preset } });
  const ctx: PlanContext = {
    lang, numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => byId.get(id),
    rules: { rounds: count, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
  };
  return letters.plan(config, ctx) as R[];
}
/** Every round of a mode, over all seeds. A config takes 200 pictures, so both halves of the library get their turn. */
function* all<R extends LettersRound>(mode: LettersMode, level: Difficulty, lang: Lang, preset?: object): Generator<R> {
  for (const seed of SEEDS) yield* rounds<R>(mode, level, seed, lang, preset, seed % 2 === 0 ? LIBRARY : [...LIBRARY].reverse(), 6);
}
/** Every sign that is on the keyboard of a language. */
const keys = (lang: Lang) => [...ALPHABET[lang], ...ACCENTS[lang].filter((sign) => sign.length === 1)];

describe('words', () => {
  it('fall into letters with their marks, and come together again', () => {
    for (const lang of LANGS) for (const resource of LIBRARY) {
      const word = wordOf(resource, lang);
      expect(word, `${resource.id} ${lang}`).not.toBeNull();
      expect(lettersOf(word!).map(({ sign, marks }) => sign + marks).join('')).toBe(word);
    }
    expect(lettersOf('بَطَّة'.normalize('NFC')).map(({ sign }) => sign).join('')).toBe('بطة');
    expect(lengthOf('arc-en-ciel')).toBe(9);
  });
  it('can be written with the keys that are there', () => {
    for (const lang of LANGS) for (const word of wordsOf(lang)) for (const { sign } of lettersOf(word)) {
      if (/\p{L}/u.test(sign)) expect(keys(lang).some((key) => fits(key, sign)), `${word}: ${sign}`).toBe(true);
    }
  });
  it('take e for é, o for œ and ا for أ, but not ه for ة', () => {
    for (const [typed, wanted] of [['e', 'é'], ['c', 'ç'], ['o', 'œ'], ['e', 'œ'], ['ا', 'أ'], ['و', 'ؤ'], ['e', 'E']]) expect(fits(typed, wanted), typed).toBe(true);
    for (const [typed, wanted] of [['ه', 'ة'], ['ت', 'ة'], ['ي', 'ى'], ['a', 'e'], ['ب', 'ت']]) expect(fits(typed, wanted), typed).toBe(false);
  });
});

describe.each(LANGS)('in %s', (lang) => {
  const library = wordsOf(lang);

  it('a gap has exactly one letter that fits, and no wrong letter makes another word', () => {
    for (const level of [1, 2] as const) for (const { word, gaps, choices } of all<MissingRound>('missing', level, lang)) {
      const signs = lettersOf(word).map(({ sign }) => sign);
      expect(choices!.length).toBe(level === 1 ? 3 : 5);
      expect(new Set(choices).size).toBe(choices!.length);
      expect(gaps.length).toBeGreaterThan(0);
      expect(gaps.length).toBeLessThanOrEqual(level);
      for (const gap of gaps) {
        expect(isGiven(signs[gap])).toBe(false);
        expect(choices!.filter((sign) => fits(sign, signs[gap])), word).toHaveLength(1);
        for (const wrong of choices!.filter((sign) => !fits(sign, signs[gap]))) {
          const other = plainSign(signs.map((sign, i) => (i === gap ? wrong : sign)).join(''));
          expect(library.has(other), `${word} and ${other}`).toBe(false);
        }
      }
    }
  });
  it('at most half of a word is missing, also with the whole keyboard', () => {
    let most = 0;
    for (const { word, gaps, choices } of all<MissingRound>('missing', 3, lang)) {
      expect(choices).toBeNull();
      expect(gaps.length).toBeLessThanOrEqual(lengthOf(word) / 2);
      expect([...gaps].sort((a, b) => a - b)).toEqual(gaps);
      expect(new Set(gaps).size).toBe(gaps.length);
      most = Math.max(most, gaps.length);
    }
    expect(most).toBe(3);
  });
  it('hidden words and words to build are made of letters only', () => {
    for (const level of LEVELS) for (const { word } of [...all<GuessRound>('guess', level, lang), ...all<BuildRound>('build', level, lang)]) {
      expect(lettersOf(word).some(({ sign }) => isGiven(sign)), word).toBe(false);
      expect(lengthOf(word)).toBeLessThanOrEqual(12);
    }
  });
  it('the letters of a word to build make this word, are mixed, and the others belong nowhere', () => {
    for (const level of LEVELS) for (const { word, tray } of all<BuildRound>('build', level, lang)) {
      const left = [...tray];
      const signs = lettersOf(word).map(({ sign }) => sign.toLowerCase());
      for (const sign of signs) {
        expect(left).toContain(sign);
        left.splice(left.indexOf(sign), 1);
      }
      expect(left).toHaveLength(level === 3 ? 1 : 0);
      for (const extra of left) for (const sign of signs) expect(fits(extra, sign) || fits(sign, extra), `${word}: ${extra}`).toBe(false);
      expect(tray.slice(0, signs.length)).not.toEqual(signs);
      expect(tray.length).toBeLessThanOrEqual(11);
    }
  });
  it('words get longer with the levels', () => {
    const mean = (level: Difficulty) => {
      const lengths = [...all<BuildRound>('build', level, lang)].map(({ word }) => lengthOf(word));
      return lengths.reduce((a, b) => a + b) / lengths.length;
    };
    expect(mean(1)).toBeLessThanOrEqual(4);
    expect(mean(2)).toBeGreaterThan(mean(1) + 1);
    expect(mean(3)).toBeGreaterThan(mean(2) + 0.5);
  });

  it('only the right balloons carry the letter, and it is shown where it stands', () => {
    for (const level of LEVELS) for (const { sign, ask, balloons } of all<BalloonsRound>('in-word', level, lang)) {
      const right = balloons.filter(({ at }) => at.length > 0);
      expect(ask).toBe((['first', 'anywhere', 'sound'] as const)[level - 1]);
      expect(right.length).toBeGreaterThan(0);
      if (level === 1) expect(right).toHaveLength(1);
      expect(balloons.length - right.length).toBeGreaterThanOrEqual(2);
      expect(new Set(balloons.map(({ word }) => plainSign(word))).size).toBe(balloons.length);
      const bare = stripTashkeel(sign);
      for (const { word, at } of balloons) {
        const signs = lettersOf(word).map((letter) => letter.sign.toLowerCase());
        if (at.length > 0) expect(at.map((i) => signs[i]).join(''), word).toBe(bare.length > 1 ? bare : bare.repeat(at.length));
        else if (level < 3 || lang !== 'ar') expect(signs.join(''), sign).not.toContain(bare);
        if (level === 1 && at.length > 0) expect(at).toEqual([0]);
        if (level < 3) for (const letter of signs) expect(at.length === 0 && fits(sign, letter), `${word}: ${sign}`).toBe(false);
      }
    }
  });
  it('asks for many different letters', () => {
    for (const level of LEVELS) {
      const signs = new Set([...all<BalloonsRound>('in-word', level, lang)].map(({ sign }) => sign));
      expect(signs.size, `level ${level}: ${[...signs].join(' ')}`).toBeGreaterThanOrEqual(level === 3 ? 3 : 10);
    }
  });
  it('uses the letters of a teacher when they are in the words', () => {
    const wanted = lang === 'ar' ? 'م' : 'm';
    for (const { sign } of all<BalloonsRound>('in-word', 2, lang, { wanted: [wanted, 'qqq'] })) expect(sign).toBe(wanted);
    expect(rounds<BalloonsRound>('in-word', 2, 1, lang, { wanted: ['qqq'] }).length).toBeGreaterThan(0);
  });
});

it('hears where two letters make one sound', () => {
  const at = (lang: Lang, sign: string, word: string) => finderOf(sign, false, lang)(word.normalize('NFC'));
  expect(at('fr', 'on', 'mouton')).toEqual([4, 5]);
  expect(at('fr', 'on', 'téléphone')).toBeNull();
  expect(at('fr', 'an', 'ananas')).toBeNull();
  expect(at('fr', 'an', 'éléphant')).toEqual([5, 6]);
  expect(at('fr', 'in', 'lapin')).toEqual([3, 4]);
  expect(at('fr', 'ou', 'chat')).toEqual([]);
  expect(at('en', 'sh', 'mushroom')).toEqual([2, 3]);
  expect(at('en', 'oo', 'book')).toBeNull();
  expect(at('ar', 'ـُو', 'حُوت')).toEqual([1]);
  expect(at('ar', 'ـُو', 'مَوْزَة')).toEqual([]);
  expect(at('ar', 'ـِي', 'فِيل')).toEqual([1]);
  expect(at('ar', 'ـِي', 'غَيْمَة')).toEqual([]);
  expect(at('ar', 'ـَا', 'تُفَّاحَة')).toEqual([2]);
  for (const lang of LANGS) for (const { sign } of SOUNDS[lang]) expect(LIBRARY.some((resource) => finderOf(sign, false, lang)(wordOf(resource, lang)!)?.length), sign).toBe(true);
});

it('leaves out words that a game cannot use, and says so', () => {
  expect(isGood('arc-en-ciel', 'missing')).toBe(true);
  expect(isGood('arc-en-ciel', 'guess')).toBe(false);
  expect(isGood('arc-en-ciel', 'build')).toBe(false);
  const config = letters.createConfig({ resources: LIBRARY.filter(({ id }) => id === 'rainbow'), catalog: EMPTY_CATALOG, preset: { mode: 'guess' } });
  const ctx = (lang: Lang): PlanContext => ({
    lang, numerals: 'western', difficulty: 1, rng: createRng(1), catalog: EMPTY_CATALOG, resource: (id) => byId.get(id),
    rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
  });
  expect(letters.validate(config, ctx('en'))).toEqual([]);
  expect(letters.validate(config, ctx('fr')).map(({ level }) => level)).toEqual(['error', 'warning']);
});
