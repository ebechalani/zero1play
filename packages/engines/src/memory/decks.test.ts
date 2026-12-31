import { describe, expect, it } from 'vitest';
import { createRng, EMPTY_CATALOG, LANGS, zRules, type Difficulty, type Lang, type PlanContext } from '@zero1/core';
import { demoResource } from '@zero1/engine-sdk/harness.ts';
import { lettersOf } from './alphabet.ts';
import { groupOf } from './groups.ts';
import { memory, zMemoryConfig, type MemoryCard, type MemoryConfig, type MemoryRound, type Pairing } from './logic.ts';
import { OPERATIONS, resultOf, sumsUpTo } from './sums.ts';
import { TUNES } from './tunes.ts';

const LEVELS: Difficulty[] = [1, 2, 3];
const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);
const LOUD = ['frog', 'bee', 'owl', 'train'].map((id, i) => demoResource({ id, sounds: [{ hash: String(i).repeat(64), url: `/${id}.wav`, mime: 'audio/wav', bytes: 1 }] as never }));
/** The same recording as that of the frog. */
const ECHO = demoResource({ id: 'echo', sounds: LOUD[0]!.sounds });
const library = new Map([...['apple', 'sun', 'cow'].map((id) => demoResource({ id })), ...LOUD, ECHO].map((one) => [one.id, one]));

const context = (difficulty: Difficulty, seed: number, lang: Lang): PlanContext => ({
  rng: createRng(seed), rules: zRules.parse({}), difficulty, lang, numerals: 'western', catalog: EMPTY_CATALOG, resource: (id) => library.get(id),
});
function deal(config: Partial<Record<keyof MemoryConfig, unknown>>, { level = 1 as Difficulty, seed = 1, lang = 'en' as Lang } = {}): MemoryRound[] {
  return memory.plan(zMemoryConfig.parse(config), context(level, seed, lang));
}
/** The most pairs that a teacher can ask for. */
const full = (more: object = {}) => ({ 1: { pairs: 12, rounds: 3, ...more }, 2: { pairs: 12, rounds: 3, ...more }, 3: { pairs: 12, rounds: 3, ...more } });

/** What a child sees or hears on a card. */
function face({ face, resourceId, text, value, sum, tune }: MemoryCard): string {
  if (tune) return `${tune.shows === 'instrument' ? tune.instrument : tune.steps}`;
  return [face, text ?? value ?? (sum ? `${sum.a} ${sum.operation} ${sum.b}` : resourceId)].join(' ');
}
function expectPairs({ cards }: MemoryRound) {
  expect(new Set(cards.map(({ key }) => key)).size).toBe(cards.length);
  for (const card of cards) expect(cards.filter(({ resourceId }) => resourceId === card.resourceId), face(card)).toHaveLength(2);
}

describe('every pair has exactly one partner', () => {
  const kinds: [Pairing, object][] = [
    ['sounds', { items: LOUD.map(({ id }) => id) }],
    ['case', {}],
    ['quantity', { items: ['apple', 'sun', 'cow'] }],
    ...[...OPERATIONS, 'mixed' as const].map((operation): [Pairing, object] => ['sum', { operation }]),
  ];
  it.each(kinds)('%s %j', (pairing, more) => {
    for (const lang of LANGS) {
      for (const level of LEVELS) {
        for (const seed of SEEDS) {
          for (const levels of [{}, full()]) {
            const rounds = deal({ pairing, ...more, levels }, { level, seed, lang });
            for (const round of rounds) {
              expect(round.cards.length).toBeGreaterThanOrEqual(4);
              expectPairs(round);
              // Nobody can mix up two pairs, because no two of them show the same.
              const shown = round.cards.map(face);
              expect(new Set(shown).size, shown.join(', ')).toBe(pairing === 'sounds' ? shown.length / 2 : shown.length);
            }
          }
        }
      }
    }
  });
});

describe('sums', () => {
  // Smaller limits than these make no sense, and the game does not take them.
  const LEAST: Record<string, number> = { plus: 5, minus: 5, times: 20, divide: 20, mixed: 20 };
  it.each(Object.keys(LEAST))('%s: right, never two with the same result, and never beyond the limit', (kind) => {
    for (const upTo of [5, 10, 20, 37, 100]) {
      for (const seed of SEEDS) {
        for (const { cards } of deal({ pairing: 'sum', operation: kind, levels: full({ upTo }) }, { seed })) {
          const sums = cards.filter(({ face }) => face === 'sum').map(({ sum }) => sum!);
          const results = cards.filter(({ face }) => face === 'number').map(({ value }) => value!);
          expect(sums.map(resultOf).sort()).toEqual(results.sort());
          expect(new Set(results).size).toBe(results.length);
          for (const { a, b, operation } of sums) {
            const result = resultOf({ a, b, operation });
            expect(Number.isInteger(result) && result > 0 && b > 0).toBe(true);
            expect(Math.max(a, b, result)).toBeLessThanOrEqual(Math.max(upTo, LEAST[kind]!));
          }
        }
      }
    }
  });

  it('mixes all four kinds', () => {
    for (const seed of SEEDS) {
      const [round] = deal({ pairing: 'sum', operation: 'mixed' }, { seed, level: 2 });
      expect(new Set(round!.cards.flatMap(({ sum }) => sum?.operation ?? [])).size).toBe(4);
    }
  });

  it('knows how many pairs a limit allows, and says so', () => {
    expect([...sumsUpTo('plus', 5).keys()].sort()).toEqual([2, 3, 4, 5]);
    const config = zMemoryConfig.parse({ pairing: 'sum', levels: full({ upTo: 5 }) });
    const ctx = context(1, 1, 'en');
    expect(memory.validate(config, ctx)).toMatchObject([{ level: 'warning' }]);
    expect(deal(config)[0]!.cards).toHaveLength(8);
    expect(memory.validate(zMemoryConfig.parse({ pairing: 'sum' }), ctx)).toEqual([]);
  });
});

describe('letters', () => {
  it('a big letter and its own small letter, and never a big i with a small L', () => {
    for (const seed of SEEDS) {
      for (const level of LEVELS) {
        for (const { cards } of deal({ pairing: 'case', levels: full() }, { seed, level, lang: 'fr' })) {
          const big = cards.filter(({ face }) => face === 'letter');
          for (const { resourceId, text } of big) expect(cards.find((other) => other.resourceId === resourceId && other.face === 'form')!.text).toBe(text!.toLowerCase());
          expect(big.filter(({ text }) => 'IL'.includes(text!)).length).toBeLessThan(2);
        }
      }
    }
  });

  it('an Arabic letter and its form: some never hold on to the next one', () => {
    for (const seed of SEEDS) {
      for (const level of LEVELS) {
        for (const { cards } of deal({ pairing: 'case', levels: full() }, { seed, level, lang: 'ar' })) {
          for (const { face, resourceId, text } of cards) {
            if (face !== 'form') continue;
            const letter = cards.find((other) => other.resourceId === resourceId && other.face === 'letter')!.text!;
            expect(text!.replaceAll('ـ', '')).toBe(letter);
            expect(text).not.toBe(letter);
            if ('ادذرزو'.includes(letter)) expect(text).toBe(`ـ${letter}`);
          }
        }
      }
    }
  });

  it('plays with chosen letters, but only with those of the language', () => {
    const letters = ['A', 'B', 'ب'].map((sign, i) => demoResource({ id: `letter-${i}`, kind: 'letter', name: { en: sign, fr: sign, ar: sign } }));
    for (const one of letters) library.set(one.id, one);
    const items = letters.map(({ id }) => id);
    expect(deal({ pairing: 'case', items })[0]!.cards.map(({ text }) => text).sort()).toEqual(['A', 'B', 'a', 'b']);
    // A single Arabic letter makes no game, so the whole alphabet plays.
    const [round] = deal({ pairing: 'case', items }, { lang: 'ar' });
    expect(round!.cards).toHaveLength(6);
    for (const { text } of round!.cards) expect(lettersOf('ar')).toContain(text!.replaceAll('ـ', ''));
  });
});

describe('numbers and things', () => {
  it('counts right, and every number has things of its own', () => {
    for (const seed of SEEDS) {
      const [round] = deal({ pairing: 'quantity', items: ['apple', 'sun', 'cow'] }, { seed });
      const things = round!.cards.filter(({ face }) => face === 'things');
      expect(new Set(things.map(({ pictureId }) => pictureId)).size).toBe(3);
      for (const { resourceId, value } of things) {
        expect(round!.cards.find((other) => other.resourceId === resourceId && other.face === 'number')!.value).toBe(value);
        expect(value).toBeLessThanOrEqual(5);
      }
    }
  });

  it('nothing lies on something else or beyond the rim', () => {
    for (let count = 1; count <= 20; count++) {
      for (const aspect of [0.7, 0.9, 1, 1.15, 1.6]) {
        const { places, size } = groupOf(count, aspect);
        expect(places).toHaveLength(count);
        const [width, height] = aspect > 1 ? [aspect, 1] : [1, 1 / aspect];
        for (const [i, { x, y }] of places.entries()) {
          expect(Math.min(x * width, (1 - x) * width, y * height, (1 - y) * height)).toBeGreaterThan(size * 0.47);
          for (const other of places.slice(i + 1)) expect(Math.max(Math.abs(x - other.x) * width, Math.abs(y - other.y) * height), `${count} at ${aspect}`).toBeGreaterThan(size * 0.9);
        }
      }
    }
  });
});

describe('sounds', () => {
  const items = [...LOUD.map(({ id }) => id), 'echo', 'apple'];
  it('uses things that make a sound, and never two with the same recording', () => {
    for (const seed of SEEDS) {
      const [round] = deal({ pairing: 'sounds', items, levels: full() }, { seed });
      const things = [...new Set(round!.cards.filter(({ tune }) => !tune).map(({ resourceId }) => resourceId))];
      expect(things).toHaveLength(4);
      expect(things).not.toContain('apple');
      expect(things.includes('frog') && things.includes('echo')).toBe(false);
    }
  });

  it('instruments at level 2, tunes of one instrument at level 3', () => {
    expect(deal({ pairing: 'sounds' }, { level: 2 })[0]!.cards.every(({ tune }) => tune?.shows === 'instrument')).toBe(true);
    const tunes = deal({ pairing: 'sounds' }, { level: 3 })[0]!.cards.map(({ tune }) => tune!);
    expect(new Set(tunes.map(({ instrument }) => instrument)).size).toBe(1);
    expect(new Set(TUNES.map(String)).size).toBe(TUNES.length);
  });

  it('is not printed, and does not show its cards at the start', () => {
    const config = zMemoryConfig.parse({ pairing: 'sounds' });
    expect((memory.printable as (config: MemoryConfig) => boolean)(config)).toBe(false);
    expect(deal(config)[0]!.peek).toBe(false);
  });
});

describe('for two', () => {
  it('nobody sees the cards at the start, and each level has a friend of its own', () => {
    for (const [level, friend] of [[1, 'little'], [2, 'half'], [3, 'most']] as const) {
      const rounds = deal({ items: ['apple', 'sun', 'cow'], against: 'zero', levels: { 1: { pairs: 3, rounds: 4 }, 2: { rounds: 4 }, 3: { rounds: 4 } } }, { level });
      expect(rounds.map(({ peek }) => peek)).toEqual([false, false, false, false]);
      expect(rounds.map(({ match }) => match!.friend)).toEqual([friend, friend, friend, friend]);
      expect(new Set(rounds.map(({ match }) => match!.seed)).size).toBe(4);
    }
  });

  it('there are as many hints as anybody likes, and nothing is given away', () => {
    const help = memory.help as (config: MemoryConfig) => string;
    expect(help(zMemoryConfig.parse({}))).toBe('answer');
    expect(help(zMemoryConfig.parse({ against: 'friend' }))).toBe('tips');
  });
});
