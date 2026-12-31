import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { numberHunt, SIZES, type GardenRound } from './logic.ts';
import { plotOf } from './layout.ts';
import { equationOf, exampleFor, factorsOf, fits, isPrime, reasonOf, RULES, SIGNS, sumsMaking, valueOf, type Equation, type Rule } from './stones.ts';

const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);
const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const plan = (preset: Record<string, unknown>, level: Difficulty, seed: number, rules = {}) => numberHunt.plan(numberHunt.schema.parse(preset), context(level, seed, rules));
const everyRound = (preset: Record<string, unknown>, check: (round: GardenRound, level: Difficulty) => void) => {
  for (const level of LEVELS) for (const seed of SEEDS) for (const round of plan(preset, level, seed)) check(round, level);
};
const label = (stone: GardenRound['stones'][number]) => equationOf(stone).join('');
/** Works out one side of an equation in the simplest way there is. */
const workOut = (side: Equation): number => {
  if (side.length === 1) return Number(side[0]);
  const [a, sign, b] = side as [number, string, number];
  return { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[sign]!;
};
/** Prime numbers by the sieve of Eratosthenes, to compare with. */
const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]);

const RIGHT: Record<Rule, (value: number, number: number) => boolean> = {
  equal: (value, number) => value === number,
  'not-equal': (value, number) => value !== number,
  multiples: (value, number) => Array.from({ length: 100 }, (_, i) => (i + 1) * number).includes(value),
  factors: (value, number) => Array.from({ length: number }, (_, i) => (i + 1) * value).includes(number),
  primes: (value) => PRIMES.has(value),
};

describe.each(RULES)('a garden with the rule "%s"', (rule) => {
  it('knows for every stone whether it fits, and has 5 to 9 that do', () => {
    everyRound({ rule }, (round) => {
      expect(round.stones).toHaveLength(round.cols * round.rows);
      for (const stone of round.stones) expect(fits(round, stone), label(stone)).toBe(RIGHT[rule](valueOf(stone), round.number));
      const right = round.stones.filter((stone) => fits(round, stone)).length;
      expect(right).toBeGreaterThanOrEqual(5);
      expect(right).toBeLessThanOrEqual(9);
      expect(fits(round, round.stones[round.start])).toBe(false);
    });
  });
  it('only has whole numbers from 1 to 100', () => {
    everyRound({ rule }, ({ stones }) => {
      for (const stone of stones) {
        for (const value of [valueOf(stone), stone.a, stone.b ?? 1]) {
          expect(Number.isInteger(value), label(stone)).toBe(true);
          expect(value).toBeGreaterThanOrEqual(1);
          expect(value).toBeLessThanOrEqual(100);
        }
      }
    });
  });
  it('says something true about every stone', () => {
    everyRound({ rule }, (round) => {
      for (const stone of round.stones) {
        const reason = reasonOf(round, stone);
        const value = valueOf(stone);
        if (reason.type === 'equation') {
          const at = reason.equation.indexOf('=');
          expect(workOut(reason.equation.slice(0, at)), reason.equation.join(' ')).toBe(workOut(reason.equation.slice(at + 1)));
          // A number that is not prime shows two numbers above 1.
          if (rule === 'primes') expect(reason.equation.includes(1)).toBe(fits(round, stone));
        } else {
          expect(fits(round, stone)).toBe(false);
          if (reason.type === 'between') expect([reason.low < value, value < reason.high, reason.low % round.number, reason.high - reason.low]).toEqual([true, true, 0, round.number]);
          if (reason.type === 'left') expect([Math.floor(round.number / value) * value + reason.rest, reason.rest > 0]).toEqual([round.number, true]);
          if (reason.type === 'bigger') expect(value).toBeGreaterThan(round.number);
          if (reason.type === 'one') expect(value).toBe(1);
        }
      }
    });
  });
  it('shows examples in its tips that are right', () => {
    everyRound({ rule }, (round) => {
      for (const sign of [undefined, ...SIGNS]) {
        for (const example of exampleFor(round, sign)) {
          const value = workOut(rule === 'factors' ? example.slice(0, 3) : example);
          if (rule === 'multiples') expect(value % round.number).toBe(0);
          else expect(value, example.join(' ')).toBe(round.number);
        }
      }
    });
  });
  it('can be played in every size, with as many gardens as somebody wants', () => {
    for (const size of SIZES) {
      const levels = { 1: { size }, 2: { size }, 3: { size } };
      for (const level of LEVELS) for (const seed of [1, 2, 3]) {
        const rounds = plan({ rule, levels }, level, seed, { rounds: 7 });
        expect(rounds).toHaveLength(7);
        for (const { stones, cols, rows } of rounds) expect([`${cols}x${rows}`, stones.length]).toEqual([size, cols * rows]);
      }
    }
  });
});

describe('sums', () => {
  it('stay below the limit of their level and use its signs', () => {
    const LIMITS = { 1: { upTo: 10, signs: ['plus'] }, 2: { upTo: 20, signs: ['plus', 'minus'] }, 3: { upTo: 100, signs: [...SIGNS] } };
    for (const rule of ['equal', 'not-equal']) {
      everyRound({ rule }, ({ stones }, level) => {
        for (const stone of stones) {
          expect(LIMITS[level].signs).toContain(stone.sign);
          expect(Math.max(stone.a, stone.b!, valueOf(stone)), label(stone)).toBeLessThanOrEqual(LIMITS[level].upTo);
        }
        expect(new Set(stones.map(({ sign }) => sign)).size).toBe(LIMITS[level].signs.length);
      });
    }
  });
  it('are never the same twice when a result is looked for', () => {
    everyRound({ rule: 'equal' }, ({ stones, number }) => {
      const right = stones.filter((stone) => valueOf(stone) === number).map(label);
      expect(new Set(right).size, `${number}: ${right.join(' ')}`).toBe(right.length);
    });
  });
  it('are complete', () => {
    expect(sumsMaking(8, 'plus', 10).map(label)).toEqual(['1+7', '2+6', '3+5', '4+4', '5+3', '6+2', '7+1']);
    expect(sumsMaking(8, 'minus', 10).map(label)).toEqual(['9−1', '10−2']);
    expect(sumsMaking(8, 'times', 100).map(label)).toEqual(['2×4', '4×2']);
    expect(sumsMaking(8, 'divided', 30).map(label)).toEqual(['16÷2', '24÷3']);
    expect(sumsMaking(12, 'plus', 10)).toEqual([]);
  });
  it('follow every wish of a teacher', () => {
    for (const rule of ['equal', 'not-equal']) {
      for (const signs of [...SIGNS.map((sign) => [sign]), ['times', 'divided'], ['plus', 'divided']]) {
        for (const upTo of [10, 20, 35, 100]) {
          for (const target of [0, 5, 13, 24, 50]) {
            const wish = { size: '7x6', signs, upTo, target };
            for (const round of plan({ rule, levels: { 1: wish, 2: wish, 3: wish } }, 2, upTo + target)) {
              const right = round.stones.filter((stone) => fits(round, stone)).length;
              if (target) expect(round.number).toBe(target);
              expect(round.stones, `${rule} ${signs} ${upTo} ${target}`).toHaveLength(42);
              expect(right).toBeGreaterThanOrEqual(5);
              expect(right).toBeLessThanOrEqual(9);
            }
          }
        }
      }
    }
  });
});

it('tells teachers when a number cannot be made', () => {
  const issues = (signs: string[], target: number) => numberHunt.validate(numberHunt.schema.parse({ levels: { 2: { signs, target } } }), context(2, 1)).length;
  expect([issues(['times'], 13), issues(['times'], 12), issues(['times', 'minus'], 13), issues(['times'], 0)]).toEqual([1, 0, 0, 0]);
});

describe('numbers', () => {
  it('come from the tables of the level, from the easiest to the hardest', () => {
    for (const seed of SEEDS) expect(plan({ rule: 'multiples' }, 1, seed).map(({ number }) => number)).toEqual([10, 5, 2]);
    everyRound({ rule: 'multiples' }, ({ number }, level) => expect({ 1: [2, 5, 10], 2: [3, 4, 6], 3: [7, 8, 9, 12] }[level]).toContain(number));
    expect(plan({ rule: 'multiples' }, 3, 5, { shuffle: false }).map(({ number }) => number)).toEqual([7, 8, 9]);
  });
  it('are found once each among multiples, factors and prime numbers', () => {
    for (const rule of ['multiples', 'factors', 'primes']) {
      everyRound({ rule }, (round) => {
        const right = round.stones.filter((stone) => fits(round, stone)).map(valueOf);
        expect(new Set(right).size).toBe(right.length);
      });
    }
  });
  it('always ask whether 1 is prime', () => {
    everyRound({ rule: 'primes' }, ({ stones }) => expect(stones.filter(({ a }) => a === 1)).toHaveLength(1));
    expect(isPrime(1)).toBe(false);
    expect(Array.from({ length: 100 }, (_, i) => i + 1).filter(isPrime)).toEqual([...PRIMES]);
    expect(factorsOf(24)).toEqual([1, 2, 3, 4, 6, 8, 12, 24]);
  });
});

it('writes numbers and sums large enough for every phone', () => {
  for (const rule of RULES)
    for (const level of LEVELS)
      for (const round of plan({ rule }, level, 5))
        for (const [width, height] of [[344, 420], [374, 580], [560, 300], [780, 600], [1100, 660]]) {
          const plot = plotOf({ width, height }, round, 1);
          const label = `${rule} ${level} ${width}x${height}`;
          expect(plot.letters, label).toBeGreaterThanOrEqual(12.5);
          expect(plot.letters * (plot.isStacked ? 2 : 1), label).toBeLessThanOrEqual(plot.height * 0.65);
          if (width > 700) expect(plot.isStacked, label).toBe(false);
        }
});
