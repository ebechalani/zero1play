import { describe, expect, it } from 'vitest';
import { createRng, EMPTY_CATALOG, LANGS, stripTashkeel, zResource, type Difficulty, type Lang, type PlanContext } from '@zero1/core';
import { unvowelledWords } from '@zero1/i18n/vowels.ts';
import { ordersIn } from '@zero1/i18n';
import { codes, CODES_MODES, type CodesRound } from './logic.ts';
import { SENTENCES } from './instructions.ts';
import { nameOfLetter } from './names.ts';
import { fromRoman, LARGEST, partsOf, reasonAgainst, stonesUpTo, toRoman, worthOf } from './roman.ts';
import { taskOf } from './rounds.ts';
import { PAPER, S } from './strings.ts';
import { lettersToLearn, saidWord, signOf, tableOf, wordFor, WORDS } from './tables.ts';
import { judge, learn, limitOf, NEW_HAND, type Hand } from './timing.ts';

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const LEVELS: Difficulty[] = [1, 2, 3];
const named = (id: string, ar: string) =>
  zResource.parse({ id, version: 1, kind: 'object', name: { en: id, fr: id, ar }, category: 'x', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' });
const things = new Map([named('moon', 'قَمَر'), named('soap', 'صَابُون'), named('fire-truck', 'سَيَّارَةُ إِطْفَاء'), named('ox', 'ثَوْر')].map((each) => [each.id, each]));

const plan = (config: Record<string, unknown>, difficulty: Difficulty, seed = 1, lang: Lang = 'en', rules: Partial<PlanContext['rules']> = {}): CodesRound[] =>
  codes.plan(codes.schema.parse(config), {
    lang, numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => things.get(id),
    rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
  });

describe('the tables', () => {
  const alphabet = { en: 'abcdefghijklmnopqrstuvwxyz', fr: 'abcdefghijklmnopqrstuvwxyzéèàç', ar: 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي' };
  for (const code of ['braille', 'morse'] as const) {
    it.each(LANGS)(`${code}: every letter has a sign of its own (%s)`, (lang) => {
      const table = tableOf(code, lang);
      for (const letter of alphabet[lang]) expect(table.has(letter), letter).toBe(true);
      expect(new Set(table.values()).size).toBe(table.size);
      for (const sign of table.values()) expect(sign).toMatch(code === 'braille' ? /^1?2?3?4?5?6?$/ : /^[.-]{1,5}$/);
      expect([...table.values()].every(Boolean)).toBe(true);
    });
  }
  it('braille follows its own rule: k to t are a to j with dot 3, and u, v, x, y, z are a to e with dots 3 and 6', () => {
    const dots = (letter: string) => new Set(signOf('braille', 'en', letter));
    [...'abcdefghij'].forEach((letter, i) => {
      expect(dots('klmnopqrst'[i])).toEqual(new Set([...dots(letter), '3']));
      if (i < 5) expect(dots('uvxyz'[i])).toEqual(new Set([...dots(letter), '3', '6']));
      expect([...dots(letter)].every((dot) => '1245'.includes(dot))).toBe(true);
    });
    expect(signOf('braille', 'en', 'w')).toBe('2456');
  });
  it('writes SOS and PARIS as everybody does', () => {
    const send = (word: string) => [...word].map((letter) => signOf('morse', 'en', letter)).join(' ');
    expect(send('sos')).toBe('... --- ...');
    // The word that measures speed: 50 beats with its pause.
    const beats = [...'paris'].map((letter) => [...signOf('morse', 'en', letter)].reduce((sum, beat) => sum + (beat === '-' ? 3 : 1) + 1, -1));
    expect(beats.reduce((sum, beat) => sum + beat, 0) + 4 * 3 + 7).toBe(50);
  });
  it('has a name for every Arabic letter, and only words that can be written', () => {
    for (const letter of alphabet.ar) expect(nameOfLetter(letter, 'ar').length).toBeGreaterThan(1);
    for (const lang of LANGS) for (const code of ['braille', 'morse'] as const) for (const word of WORDS[lang]) expect(wordFor(code, lang, word), word).toBe(stripTashkeel(word));
  });
  it('says its Arabic words with their vowel marks, and writes them without', () => {
    const written = plan({ mode: 'morse', levels: { 3: { words: true } } }, 3, 1, 'ar').flatMap((round) => ('word' in round ? [round.word] : []));
    expect(written.length).toBeGreaterThan(3);
    for (const word of written) {
      expect(word).toBe(stripTashkeel(word));
      expect(saidWord('ar', word)).toMatch(/[\u064B-\u0652]/);
      expect(stripTashkeel(saidWord('ar', word))).toBe(word);
    }
    expect(saidWord('en', 'sun')).toBe('sun');
  });
  it('takes the vowel marks off a name, and refuses what is too long or has other letters', () => {
    expect(wordFor('braille', 'ar', 'قَمَر')).toBe('قمر');
    expect(wordFor('braille', 'en', 'fire truck')).toBeNull();
    expect(wordFor('morse', 'fr', 'œuf')).toBeNull();
    expect(wordFor('morse', 'fr', 'Clé')).toBe('clé');
  });
});

describe('Roman numerals', () => {
  it('go from 1 to 3999 and back, and only the standard way is right', () => {
    const seen = new Set<string>();
    for (let value = 1; value <= LARGEST; value++) {
      const text = toRoman(value);
      seen.add(text);
      expect(fromRoman(text)).toBe(value);
      expect(worthOf(text)).toBe(value);
      expect(partsOf(value).reduce((sum, part) => sum + part.value, 0)).toBe(value);
      expect(text).not.toMatch(/(.)\1\1\1|VV|LL|DD/);
    }
    expect(seen.size).toBe(LARGEST);
    expect([4, 9, 14, 40, 49, 90, 99, 388, 399, 1994, 3999].map(toRoman)).toEqual(['IV', 'IX', 'XIV', 'XL', 'XLIX', 'XC', 'XCIX', 'CCCLXXXVIII', 'CCCXCIX', 'MCMXCIV', 'MMMCMXCIX']);
    for (const wrong of ['IIII', 'VIIII', 'IC', 'VX', 'IIX', 'XXXX', '', 'A', 'MMMM']) expect(fromRoman(wrong), wrong).toBeNull();
  });
  it('explains why a stone does not come next', () => {
    expect(reasonAgainst(4, 1, 'I')).toEqual({ kind: 'before', part: 'IV', small: 1, big: 5, value: 4 });
    expect(reasonAgainst(47, 0, 'L')).toMatchObject({ kind: 'before', part: 'XL', value: 40 });
    expect(reasonAgainst(7, 0, 'I')).toEqual({ kind: 'bigFirst' });
    expect(reasonAgainst(7, 1, 'V')).toEqual({ kind: 'tooMuch', worth: 5 });
  });
});

describe('short or long', () => {
  it('gives the benefit of the doubt around the limit', () => {
    const limit = limitOf(NEW_HAND);
    for (const meant of ['.', '-'] as const) expect(judge(limit, NEW_HAND, meant)).toBe(meant);
    expect(judge(60, NEW_HAND, '-')).toBe('.');
    expect(judge(1200, NEW_HAND, '.')).toBe('-');
  });
  it.each([['a slow hand', 430, 1100], ['a quick hand', 60, 210]])('follows %s after a few signs', (_, short, long) => {
    let hand: Hand = NEW_HAND;
    for (let i = 0; i < 8; i++) hand = learn(learn(hand, short, '.'), long, '-');
    expect(judge(short, hand, '-') === '.' || judge(short, hand, '.') === '.').toBe(true);
    expect(judge(short, hand, '.')).toBe('.');
    expect(judge(long, hand, '-')).toBe('-');
    expect(limitOf(hand)).toBeGreaterThan(short);
    expect(limitOf(hand)).toBeLessThan(long);
  });
});

describe('rounds', () => {
  it('can all be solved, have one right answer and do not repeat it within a game', () => {
    for (const mode of CODES_MODES) {
      for (const difficulty of LEVELS) {
        for (const lang of LANGS) {
          for (const seed of SEEDS) {
            const rounds = plan({ mode }, difficulty, seed, lang);
            expect(rounds).toHaveLength(6);
            const asked = rounds.map((round) => ('word' in round ? round.word : round.value));
            expect(new Set(asked).size, `${mode} ${difficulty} ${lang} ${seed}: ${asked}`).toBe(asked.length);
            for (const round of rounds) check(round, lang, difficulty);
          }
        }
      }
    }
  });
  function check(round: CodesRound, lang: Lang, difficulty: Difficulty) {
    switch (round.kind) {
      case 'read':
        for (const letter of round.word) expect(round.choices.filter((choice) => choice === letter)).toHaveLength(1);
        expect(new Set(round.choices).size).toBe(round.choices.length);
        expect(round.choices.length).toBeLessThanOrEqual(9);
        for (const letter of round.choices) expect(lettersToLearn(round.code, lang)).toContain(letter);
        break;
      case 'write':
        for (const letter of round.word) expect(signOf(round.code, lang, letter)).toBeTruthy();
        expect([...round.word].length).toBeLessThanOrEqual(5);
        break;
      case 'read-number':
        if (difficulty === 3) expect(round.choices).toEqual([]);
        else {
          expect(round.choices.filter((choice) => choice === round.value)).toHaveLength(1);
          expect(new Set(round.choices).size).toBe(difficulty + 2);
          expect(Math.min(...round.choices)).toBeGreaterThan(0);
        }
        if (round.system === 'binary') expect(round.value).toBeLessThan(2 ** round.lamps);
        break;
      case 'write-roman':
        for (const stone of toRoman(round.value)) expect(round.stones).toContain(stone);
        break;
      case 'light':
        expect(round.value).toBeGreaterThan(0);
        expect(round.value).toBeLessThan(2 ** round.lamps);
    }
  }
  it('Roman numerals: every game has a small stone before a big one', () => {
    for (const difficulty of LEVELS) for (const seed of SEEDS) expect(plan({ mode: 'roman' }, difficulty, seed).some((round) => 'value' in round && /IV|IX|XL|XC/.test(toRoman(round.value)))).toBe(true);
  });
  it('has the stones for every number up to the largest one', () => {
    for (let max = 5; max <= LARGEST; max += 7) {
      const stones: string[] = stonesUpTo(max);
      for (let value = Math.max(1, max - 60); value <= max; value++) for (const stone of toRoman(value)) if (!stones.includes(stone)) throw new Error(`${value} of ${max} needs ${stone}`);
    }
  });
  it('the friend says what there is to do at each level', () => {
    for (const mode of CODES_MODES) {
      for (const difficulty of LEVELS) {
        const kinds = new Set(plan({ mode }, difficulty, 4).map(({ kind }) => (kind.startsWith('read') ? 'read' : 'write')));
        const task = taskOf(codes.schema.parse({ mode }), difficulty);
        expect([...kinds].sort(), `${mode} ${difficulty}`).toEqual(task === 'both' ? ['read', 'write'] : [task]);
      }
    }
    const said = LEVELS.map((difficulty) => codes.instructions(codes.schema.parse({ mode: 'braille' }), difficulty).en);
    expect(new Set(said).size).toBe(3);
  });
  it('lamps: more of them from round to round, and dots only for the youngest', () => {
    const lamps = (difficulty: Difficulty) => plan({ mode: 'binary' }, difficulty, 3).map((round) => ('lamps' in round ? round.lamps : 0));
    expect(lamps(1)).toEqual([3, 3, 3, 3, 3, 3]);
    expect([lamps(2)[0], lamps(2).at(-1)]).toEqual([4, 5]);
    expect([lamps(3)[0], lamps(3).at(-1)]).toEqual([6, 8]);
  });
  it('writes the names of pictures, and words of its own without them', () => {
    const rounds = plan({ mode: 'braille', items: [...things.keys()] }, 3, 2, 'ar');
    expect(new Set(rounds.map((round) => 'word' in round && round.word))).toEqual(new Set(['قمر', 'صابون', 'ثور']));
    for (const round of rounds) expect('pictureId' in round && things.has(round.pictureId!)).toBe(true);
    expect(plan({ mode: 'braille', items: ['fire-truck'] }, 3).every((round) => 'word' in round && WORDS.en.includes(round.word))).toBe(true);
  });
  it('keeps the wishes of a teacher', () => {
    const levels = { 2: { task: 'read', words: true, rounds: 3 } };
    const rounds = plan({ mode: 'morse', levels }, 2, 1, 'fr', { shuffle: false });
    expect(rounds.map((round) => round.kind === 'read' && round.word)).toEqual(WORDS.fr.slice(0, 3));
    expect(plan({ mode: 'roman' }, 1, 1, 'en', { shuffle: false, rounds: 4 }).map((round) => 'value' in round && round.value)).toEqual([1, 2, 3, 4]);
  });
});

describe('what a teacher is told', () => {
  const issues = (config: Record<string, unknown>, lang: Lang = 'en') =>
    codes.validate(codes.schema.parse(config), { lang, numerals: 'western', difficulty: 3, rng: createRng(1), catalog: EMPTY_CATALOG, resource: (id) => things.get(id), rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 } });
  it('nothing while every picture can appear', () => {
    expect(issues({ mode: 'braille' })).toEqual([]);
    expect(issues({ mode: 'morse', items: ['moon', 'soap'] })).toEqual([]);
    expect(issues({ mode: 'roman', items: ['fire-truck'] })).toEqual([]);
  });
  it('that the game uses its own words when no name can be written', () => {
    expect(issues({ mode: 'braille', items: ['moon', 'fire-truck'] })).toEqual([]);
    expect(issues({ mode: 'braille', items: ['fire-truck', 'ox'] })).toMatchObject([{ level: 'warning' }]);
    // The name of an ox is long enough in Arabic.
    expect(issues({ mode: 'braille', items: ['ox'] }, 'ar')).toEqual([]);
  });
  it('that single letters need no pictures', () => {
    expect(issues({ mode: 'morse', items: ['moon'], levels: { 3: { words: false } } })).toHaveLength(1);
  });
});

it('speaks to every child in Arabic, with all vowel marks', () => {
  const sentences = Object.values(SENTENCES).flatMap((each) => Object.values(each));
  const words = [...Object.values(S), ...Object.values(PAPER), ...sentences].map(({ ar }) => ar!);
  expect(words.flatMap((text) => [...unvowelledWords(text), ...ordersIn(text)])).toEqual([]);
});
