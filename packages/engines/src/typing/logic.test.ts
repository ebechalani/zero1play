import { createRng, EMPTY_CATALOG, LANGS, zResource, type Difficulty, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { ACCENTS, ALPHABET } from '@zero1/engine-sdk/pads/layouts.ts';
import { plainSign } from '@zero1/engine-sdk/pads/match.ts';
import { describe, expect, it } from 'vitest';
import { arrive, current, lowest, newWorld, readNumber, resettle, step, takeAway, type Sky } from './fall.ts';
import { typing, type DiceRound, type FreeRound, type LettersRound, type TypingRound, type WordRound } from './logic.ts';
import { nameOfSign } from './names.ts';
import { meadowPlan, wordPlan } from './room.ts';
import { formsOf, isWritten, placeAfter, startOf, type } from './spell.ts';
import { alphabetOf, fewKeys, isGiven, wordOf } from './words.ts';

const time = '2026-01-01T00:00:00.000Z';
/** A name is not always an id. */
const idOf = (name: string) => name.replace(/\W+/g, '-');
const thing = (id: string, fr: string, ar: string): Resource =>
  zResource.parse({ id: idOf(id), version: 1, kind: 'object', name: { en: id, fr, ar }, category: 'things', image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 1 }, createdAt: time, updatedAt: time });
const THINGS = [
  thing('cat', 'chat', 'قِطَّة'), thing('cow', 'vache', 'بَقَرَة'), thing('lion', 'lion', 'أَسَد'), thing('egg', 'œuf', 'بَيْضَة'), thing('horse', 'cheval', 'حِصَان'),
  thing('elephant', 'éléphant', 'فِيل'), thing('rabbit', 'lapin', 'أَرْنَب'), thing('ice cream', 'glace', 'بُوظَة'), thing('refrigerator', 'réfrigérateur', 'ثَلَّاجَة'), thing('no. 5', 'n° 5', 'رقم ٥'),
];
const byId = new Map(THINGS.map((resource) => [resource.id, resource]));
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const LEVELS: Difficulty[] = [1, 2, 3];

const contextFor = (difficulty: Difficulty, seed: number, lang: Lang = 'en', shuffle = true): PlanContext => ({
  lang, numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => byId.get(id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle, scoring: 'stars', passAccuracy: 0.6 },
});

function rounds<R extends TypingRound>(preset: object, difficulty: Difficulty, seed: number, lang: Lang = 'en', shuffle = true): R[] {
  const config = typing.createConfig({ resources: THINGS, catalog: EMPTY_CATALOG, preset: preset as Record<string, unknown> });
  return typing.plan(config, contextFor(difficulty, seed, lang, shuffle)) as R[];
}

it('knows the same alphabets as the keyboard', () => {
  for (const lang of LANGS) expect(alphabetOf(lang)).toEqual(ALPHABET[lang]);
});

describe('letters', () => {
  it('belong to the alphabet of the child, and never leave a doubt between I and l', () => {
    for (const lang of LANGS) for (const level of LEVELS) for (const seed of SEEDS) {
      for (const { signs, spots } of rounds<LettersRound>({ mode: 'letters' }, level, seed, lang)) {
        expect(spots).toHaveLength(signs.length);
        for (const sign of signs) {
          expect(ALPHABET[lang]).toContain(plainSign(sign));
          expect(nameOfSign(sign, lang)).not.toContain('ـ');
        }
        if (level > 1) for (const sign of signs) expect(['I', 'l']).not.toContain(sign);
      }
    }
  });
  it('are few and capital at first, and all of them in the end', () => {
    const seen = (level: Difficulty) => new Set(SEEDS.slice(0, 1).flatMap((seed) => rounds<LettersRound>({ mode: 'letters' }, level, seed)).flatMap(({ signs }) => signs));
    expect([...seen(1)].every((sign) => sign === sign.toUpperCase())).toBe(true);
    expect(seen(1).size).toBeLessThanOrEqual(8);
    expect([...seen(3)].some((sign) => sign === sign.toLowerCase())).toBe(true);
    expect(new Set([...seen(3)].map((sign) => sign.toLowerCase())).size).toBe(26);
  });
  it('also look as at the beginning of a word in Arabic, but only where a letter is joined to the next', () => {
    const signs = (level: Difficulty) => SEEDS.flatMap((seed) => rounds<LettersRound>({ mode: 'letters' }, level, seed, 'ar')).flatMap(({ signs }) => signs);
    expect(signs(1).some((sign) => sign.length > 1)).toBe(false);
    const seen = new Set(signs(3));
    expect(['ب', 'بـ', 'هـ', 'عـ', 'ا', 'و'].filter((sign) => !seen.has(sign))).toEqual([]);
    expect(['اـ', 'دـ', 'رـ', 'وـ'].filter((sign) => seen.has(sign))).toEqual([]);
  });
  it('come in their order when nothing may be mixed', () => {
    expect(rounds<LettersRound>({ mode: 'letters' }, 1, 5, 'en', false)[0].signs.join('')).toBe('ABCDE');
  });
});

describe('dice', () => {
  it('show between one dot and the largest number, and never more than six on one side', () => {
    for (const level of LEVELS) for (const seed of SEEDS) {
      for (const { dice, most } of rounds<DiceRound>({ mode: 'dice' }, level, seed)) {
        for (const { kind, dots } of dice) {
          const total = dots.reduce((a, b) => a + b);
          expect(total).toBeGreaterThanOrEqual(level === 3 ? 2 : 1);
          expect(total).toBeLessThanOrEqual(most);
          expect(dots).toHaveLength(level === 3 ? 2 : 1);
          for (const side of dots) {
            expect(side).toBeGreaterThanOrEqual(kind === 'die' ? 1 : 0);
            expect(side).toBeLessThanOrEqual(6);
          }
        }
      }
    }
    expect(rounds<DiceRound>({ mode: 'dice' }, 1, 1).map(({ most }) => most)).toEqual([3, 6, 6]);
  });
  it('can be answered without a doubt: no number begins like another one', () => {
    for (let i = 2; i <= 12; i++) for (let j = 2; j <= 12; j++) if (i !== j) expect(String(j).startsWith(String(i))).toBe(false);
    expect([readNumber('1', [3, 12]), readNumber('12', [3, 12]), readNumber('1', [3, 4]), readNumber('3', [3, 12]), readNumber('13', [12])]).toEqual(['more', 'right', 'wrong', 'right', 'wrong']);
  });
});

it('free play has other keys at every level, so a child can choose the level and go back to the large keys', () => {
  expect(LEVELS.map((level) => rounds<FreeRound>({ mode: 'free' }, level, 1)[0].keys)).toEqual(['few', 'letters', 'all']);
  expect(typing.levelled?.(typing.createConfig({ resources: THINGS, catalog: EMPTY_CATALOG, preset: { mode: 'free' } }))).toBe(true);
  expect(typing.levelled?.(typing.createConfig({ resources: THINGS, catalog: EMPTY_CATALOG, preset: { mode: 'write' } }))).toBe(false);
});

describe('words', () => {
  it('can be typed with the keys of their language, and get longer', () => {
    for (const lang of LANGS) for (const level of LEVELS) for (const seed of SEEDS) {
      const words = rounds<WordRound>({ mode: 'words' }, level, seed, lang).map(({ word }) => word);
      expect(words.length).toBeGreaterThan(0);
      const lengths = words.map((word) => [...word].filter((sign) => !isGiven(sign)).length);
      expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
      for (const word of words) for (const sign of word) expect(isGiven(sign) || ALPHABET[lang].includes(sign) || ACCENTS[lang].includes(sign), word).toBe(true);
    }
  });
  it('leave out what is too long or has signs that are on no key', () => {
    const ids = SEEDS.flatMap((seed) => rounds<WordRound>({ mode: 'words' }, 3, seed, 'fr')).map(({ resourceId }) => resourceId);
    expect(ids).not.toContain('refrigerator');
    expect(ids).not.toContain('no-5');
    expect(wordOf(byId.get('cat')!, 'ar')).toBe('قطة');
  });
  it('are short on the first level', () => {
    for (const seed of SEEDS) for (const { word } of rounds<WordRound>({ mode: 'words' }, 1, seed)) expect(word.length).toBeLessThanOrEqual(5);
  });
  const write = (word: string, keys: string[], loose = true) => {
    const signs = [...word];
    let progress = startOf(signs);
    for (const key of keys) {
      const next = type(signs, progress, key, { loose });
      if (!next) return `stopped at ${key}`;
      progress = next;
    }
    return isWritten(signs, progress);
  };
  it('can be written with every reasonable keyboard', () => {
    expect(write('éléphant', [...'elephant'])).toBe(true);
    expect(write('éléphant', [...'elephant'], false)).toBe('stopped at e');
    expect(write('éléphant', [...'ÉLÉPHANT'], false)).toBe(true);
    expect(write('œuf', [...'oeuf'])).toBe(true);
    expect(write('œuf', ['œ', 'u', 'f'], false)).toBe(true);
    expect(write('ice cream', [...'icecream'])).toBe(true);
    expect(write('ice cream', [...'ice cream'])).toBe(true);
    expect(write('أسد', [...'اسد'])).toBe(true);
    expect(write('أسد', [...'اسد'], false)).toBe('stopped at ا');
    expect(write('سلام', ['س', 'لا', 'م'])).toBe(true);
    expect(write('ليمون', ['لا'])).toBe('stopped at لا');
    expect(write('cat', ['c', 'o'])).toBe('stopped at o');
  });
  it('are shown letter by letter in the solution, from where the child has stopped', () => {
    expect([0, 1, 3, 4, 8, 20].map((letters) => placeAfter([...'ice cream'], 0, letters))).toEqual([0, 1, 4, 5, 9, 9]);
    expect(placeAfter([...'ice cream'], 4, 1)).toBe(5);
  });
  it('need only a few keys on a phone, and every letter is there in each of its forms', () => {
    expect(fewKeys([...'cat'], 'en')).toHaveLength(10);
    for (const lang of LANGS) for (const level of LEVELS) for (const seed of SEEDS) {
      const signs = [...rounds<LettersRound>({ mode: 'letters' }, level, seed, lang).map((round) => round.signs), ...rounds<WordRound>({ mode: 'words' }, level, seed, lang).map(({ word }) => [...word])];
      for (const some of signs) {
        const keys = fewKeys(some, lang);
        expect(new Set(keys).size).toBe(keys.length);
        for (const key of keys) expect([...ALPHABET[lang], ...ACCENTS[lang]]).toContain(key);
        for (const sign of some) expect(isGiven(sign) || keys.includes(plainSign(sign)), sign).toBe(true);
      }
    }
  });
  it('tell the teacher when no name is as short as wished', () => {
    const issues = (longest: number) => {
      const config = typing.createConfig({ resources: THINGS.filter(({ id }) => id !== 'no-5' && id !== 'refrigerator'), catalog: EMPTY_CATALOG, preset: { mode: 'words' } });
      config.levels[2].longest = longest;
      return typing.validate(config, contextFor(2, 1)).map(({ level, message }) => `${level}: ${message.en}`);
    };
    expect(issues(3)).toEqual([]);
    expect(issues(2)).toEqual(['warning: Level 2: every name has more than 2 letters. The shortest ones appear instead.']);
  });
  it('show Arabic letters in the form they have in their word', () => {
    const Z = '\u200D';
    expect(formsOf([...'بقرة'])).toEqual([`ب${Z}`, `${Z}ق${Z}`, `${Z}ر`, 'ة']);
    expect(formsOf([...'ماء'])).toEqual([`م${Z}`, `${Z}ا`, 'ء']);
    expect(formsOf([...'cat'])).toEqual(['c', 'a', 't']);
  });
});

describe('what comes down', () => {
  const sky = (more: Partial<Sky> = {}): Sky => ({ lanes: 5, together: 3, seconds: 10, calm: false, spots: SEEDS.slice(0, 20).map((seed) => createRng(seed).next()), ...more });
  /** Plays a round: every `patience` seconds the lowest thing is taken away. */
  function play(rules: Sky, patience: number, world = newWorld()) {
    arrive(world, rules);
    const taken: number[] = [];
    let [most, time] = [0, 0];
    for (; taken.length < rules.spots.length && time < 2000; time += 0.1) {
      step(world, rules, 0.1);
      most = Math.max(most, world.fallers.length);
      const lanes = world.fallers.map(({ lane }) => lane);
      expect(world.fallers.every(({ y, lane }) => y >= 0 && y <= 1 && lane >= 0 && lane < rules.lanes)).toBe(true);
      expect(new Set(lanes).size).toBe(lanes.length);
      if (Math.floor(time / patience) > Math.floor((time - 0.1) / patience)) {
        const first = current(world);
        if (first) {
          takeAway(world, first.index);
          taken.push(first.index);
        }
      }
    }
    return { taken, most };
  }
  it('always comes to an end, whoever plays fast or slowly, on a phone or a big board', () => {
    for (const lanes of [1, 3, 5, 9]) for (const together of [1, 3, 5]) for (const patience of [0.3, 2, 30]) for (const calm of [true, false]) {
      const { taken, most } = play(sky({ lanes, together, calm }), patience);
      expect([...taken].sort((a, b) => a - b)).toEqual(SEEDS.slice(0, 20).map((seed) => seed - 1));
      expect(most).toBeLessThanOrEqual(lanes);
    }
  });
  it('never covers somebody else when the sky gets narrower, and comes again', () => {
    for (const calm of [true, false]) {
      const world = newWorld();
      arrive(world, sky({ lanes: 5, together: 4, calm }));
      for (let i = 0; i < 200; i++) step(world, sky({ lanes: 5, together: 4, calm }), 0.1);
      const before = world.fallers.length;
      expect(before).toBeGreaterThan(2);
      resettle(world, sky({ lanes: 2, together: 4, calm }));
      expect(new Set(world.fallers.map(({ lane }) => lane)).size).toBe(2);
      expect(world.fallers.map(({ index }) => index).sort()).toEqual([0, 1]);
      const { taken } = play(sky({ lanes: 2, together: 4, calm }), 1, world);
      expect([...taken].sort((a, b) => a - b)).toEqual(SEEDS.slice(0, 20).map((seed) => seed - 1));
    }
  });
  it('waits on the grass and is never lost', () => {
    const world = newWorld();
    const rules = sky();
    for (let i = 0; i < 6000; i++) step(world, rules, 0.1);
    expect(world.fallers).toHaveLength(5);
    expect(world.fallers.every(({ y }) => y === 1)).toBe(true);
    expect(lowest(world, (index) => index === 2)?.index).toBe(2);
    expect(lowest(world, (index) => index === 19)).toBeUndefined();
  });
  it('comes alone for the youngest, and the next one at once when the first was found', () => {
    const { most } = play(sky({ together: 1 }), 1);
    expect(most).toBe(1);
    const world = newWorld();
    step(world, sky({ together: 1 }), 0.1);
    takeAway(world, 0);
    step(world, sky({ together: 1 }), 0.1);
    expect(world.fallers.map(({ index }) => index)).toEqual([1]);
  });
});

describe('sizes', () => {
  /** What is left of a stage beside or above the keyboard, from a phone to a big board. */
  const ROOMS = [[340, 185], [374, 270], [235, 290], [630, 190], [740, 330], [990, 330], [1500, 480], [990, 610]].map(([width, height]) => ({ width, height }));
  it('leave room for the picture, the word to copy and every letter', () => {
    for (const room of ROOMS) for (const signs of [2, 5, 9, 12]) for (const hasModel of [true, false]) {
      const { layout, picture, slot } = wordPlan(room, signs, hasModel);
      const word = signs * slot * 1.12;
      const what = JSON.stringify({ room, signs, hasModel, layout, picture, slot });
      expect(word + (layout === 'wide' ? picture + 24 : 0), what).toBeLessThanOrEqual(Math.max(room.width, signs * 20 * 1.12));
      if (layout === 'wide') expect(picture, what).toBeLessThanOrEqual(room.height - 8);
      else expect(picture + slot * 1.4 + (hasModel && layout === 'stack' ? 52 : 0), what).toBeLessThanOrEqual(room.height);
      expect(picture, what).toBeGreaterThanOrEqual(80);
    }
  });
  it('leave a way to come down, however many come', () => {
    for (const room of ROOMS) for (const together of [1, 2, 3, 4, 5]) for (const aspect of [1, 2]) {
      const { thing, lanes, lane, top, ground } = meadowPlan(room, together, aspect);
      expect(ground - top, JSON.stringify({ room, together, aspect })).toBeGreaterThan(thing * 0.5);
      expect(lanes * lane).toBeCloseTo(room.width);
      expect(lane).toBeGreaterThanOrEqual(thing * aspect);
    }
  });
});
