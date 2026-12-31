import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { inHat, type HatRound } from './hat.ts';
import { helpFor } from './help.ts';
import { sums, type RocketRound, type SumsConfig, type SumsRound } from './logic.ts';
import { paperHat, paperSums, paperTen } from './paper.ts';
import { choicesFor, keyOf, makeSums, SIGNS, type Sign, type Sum } from './sums.ts';
import { isTen, tensIn, type FriendsRound, type PairsRound, type SplitRound } from './ten.ts';

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 1);
const LEVELS = [1, 2, 3] as const;
const time = '2026-01-01T00:00:00.000Z';
const picture = (id: string) => zResource.parse({ id, version: 1, kind: 'object', name: { en: id }, category: 'toys', image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 1 }, createdAt: time, updatedAt: time });
const THINGS = ['ball', 'star', 'car'].map(picture);

function plan<R extends SumsRound>(config: unknown, difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): R[] {
  return sums.plan(sums.schema.parse(config), {
    lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => THINGS.find((thing) => thing.id === id),
    rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
  }) as R[];
}
const result = ({ a, sign, b }: Sum) => ({ plus: a + b, minus: a - b, times: a * b, divided: a / b })[sign];

describe('sums of a flight', () => {
  const LIMITS = { 1: 10, 2: 20, 3: 100 };
  it.each(SIGNS)('are right, inside their limits, and never the same twice: %s', (sign) => {
    for (const level of LEVELS) {
      const config = sums.schema.parse({ signs: [sign] }) as SumsConfig;
      for (const seed of SEEDS) {
        for (const { sums: flight } of plan<RocketRound>(config, level, seed)) {
          expect(flight).toHaveLength(10);
          expect(new Set(flight.map(keyOf)).size).toBe(10);
          for (const sum of flight) {
            expect(sum.answer).toBe(result(sum));
            expect(Number.isInteger(sum.answer) && sum.answer > 0 && sum.a > 0 && sum.b > 0).toBe(true);
            if (sign === 'plus') expect(sum.answer).toBeLessThanOrEqual(LIMITS[level]);
            if (sign === 'minus') expect(sum.a).toBeLessThanOrEqual(LIMITS[level]);
            const { tables } = config.levels[level];
            if (sign === 'times') expect(tables.includes(sum.a) || tables.includes(sum.b)).toBe(true);
            if (sign === 'times') expect(Math.max(sum.a, sum.b)).toBeLessThanOrEqual(10);
            if (sign === 'divided') expect(tables.includes(sum.b) && sum.answer <= 10).toBe(true);
          }
        }
      }
    }
  });
  it('mix all signs evenly', () => {
    for (const seed of SEEDS) {
      const [{ sums: flight }] = plan<RocketRound>({ signs: [...SIGNS] }, 2, seed);
      for (const sign of SIGNS) expect(flight.filter((sum) => sum.sign === sign).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('get harder: the first ones are easier than the last ones', () => {
    const crosses = ({ a, b }: Sum) => (a % 10) + (b % 10) > 10;
    const flights = SEEDS.map((seed) => plan<RocketRound>({}, 3, seed)[0].sums);
    expect(flights.filter((flight) => crosses(flight[0]))).toHaveLength(0);
    expect(flights.every((flight) => crosses(flight[9]))).toBe(true);
  });
  it('one table fills a whole flight, from times one to times ten', () => {
    for (const table of [2, 7, 12]) {
      for (const sign of ['times', 'divided'] as const) {
        const flight = makeSums(createRng(table), { signs: [sign], upTo: 10, tables: [table] }, 10);
        expect(new Set(flight.map(keyOf)).size).toBe(10);
      }
    }
  });
  it('survive every choice of a teacher', () => {
    for (const signs of [['divided'], ['times'], ['plus', 'divided']] as Sign[][]) {
      const flight = makeSums(createRng(3), { signs, upTo: 5, tables: [1] }, 20);
      expect(flight).toHaveLength(20);
      for (const sum of flight) expect(sum.answer).toBe(result(sum));
    }
    expect(makeSums(createRng(3), { signs: ['plus'], upTo: 5, tables: [2] }, 20)).toHaveLength(20);
  });
  it('have three different balloons, the right one once, and none above the limit', () => {
    for (const sign of SIGNS) {
      for (const level of LEVELS) {
        for (const seed of SEEDS.slice(0, 20)) {
          for (const sum of plan<RocketRound>({ signs: [sign] }, level, seed)[0].sums) {
            expect(new Set(sum.choices).size).toBe(3);
            expect(sum.choices).toContain(sum.answer);
            expect(Math.min(...sum.choices)).toBeGreaterThanOrEqual(1);
            if (sign === 'plus' || sign === 'minus') expect(Math.max(...sum.choices)).toBeLessThanOrEqual(LIMITS[level]);
            for (const choice of sum.choices) expect(Math.abs(choice - sum.answer)).toBeLessThanOrEqual(Math.max(10, sum.a, sum.b));
          }
        }
      }
    }
  });
  it('the right balloon hangs everywhere', () => {
    const places = SEEDS.map((seed) => choicesFor(createRng(seed), { a: 3, sign: 'plus', b: 4, answer: 7 }, 3, 10).indexOf(7));
    expect(new Set(places).size).toBe(3);
  });
  it('are explained correctly', () => {
    for (const sign of SIGNS) {
      for (const level of LEVELS) {
        for (const seed of SEEDS) {
          for (const sum of plan<RocketRound>({ signs: [sign] }, level, seed)[0].sums) {
            const help = helpFor(sum);
            if (help.kind === 'frames') expect(help.first + (sign === 'minus' ? -help.second : help.second)).toBe(sum.answer);
            if (help.kind === 'rows') expect(sign === 'times' ? help.rows * help.cols === sum.answer : help.rows * help.cols === sum.a && help.rows === sum.answer).toBe(true);
            if (help.kind === 'jumps') {
              expect(help.stops[0]).toBe(sum.a);
              expect(help.stops.at(-1)).toBe(sum.answer);
              expect(new Set(help.stops).size).toBe(help.stops.length);
              expect(help.stops.length).toBeLessThanOrEqual(4);
            }
          }
        }
      }
    }
  });
});

describe('friends of ten', () => {
  it('level 1: the number that is missing, and other ones', () => {
    for (const seed of SEEDS) {
      const rounds = plan<FriendsRound>({ mode: 'ten' }, 1, seed);
      expect(new Set(rounds.map(({ have }) => have)).size).toBe(rounds.length);
      for (const { have, answer, choices } of rounds) {
        expect(have + answer).toBe(10);
        expect(choices.filter((value) => value === answer)).toHaveLength(1);
        expect(new Set(choices).size).toBe(4);
        expect(Math.min(...choices) >= 1 && Math.max(...choices) <= 9).toBe(true);
      }
    }
  });
  it('level 2: there is always a ten, and never a question which one', () => {
    for (const seed of SEEDS) {
      const rounds = plan<PairsRound>({ mode: 'ten' }, 2, seed);
      const rows = rounds.map(({ numbers }) => [...numbers].sort().join());
      expect(new Set(rows).size).toBe(rows.length);
      expect(rounds.some(({ numbers }) => tensIn(numbers) === 2)).toBe(true);
      for (const { numbers, answer } of rounds) {
        expect(numbers.reduce((a, b) => a + b)).toBe(answer);
        expect(answer).toBeLessThanOrEqual(20);
        expect(tensIn(numbers)).toBe(numbers.length === 4 && answer === 20 ? 2 : 1);
        // What is not part of a ten has no second friend.
        const [a, b] = numbers.flatMap((one, i) => numbers.slice(i + 1).filter((other) => isTen(one, other)).map((other) => [one, other]))[0];
        expect(numbers.filter((value) => value === a || value === b)).toHaveLength(2);
      }
    }
  });
  it('level 3: the second number is split so that ten is full', () => {
    for (const seed of SEEDS) {
      const rounds = plan<SplitRound>({ mode: 'ten' }, 3, seed);
      expect(rounds[0].a).toBeLessThan(10);
      expect(rounds.at(-1)!.a).toBeGreaterThan(10);
      for (const { a, b, fill, rest, answer } of rounds) {
        expect((a + fill) % 10).toBe(0);
        expect(fill + rest).toBe(b);
        expect(a + b).toBe(answer);
        expect(fill).toBeGreaterThan(0);
        expect(rest).toBeGreaterThan(0);
        expect(answer).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe('the magic hat', () => {
  it('never holds less than nothing or more than fits, and all answers are right', () => {
    for (const colours of [false, true]) {
      for (const story of ['plus', 'minus', 'both']) {
        for (const most of [4, 6, 12]) {
          for (const seed of SEEDS) {
            const level = { story, colours, most, rounds: 6 };
            for (const round of plan<HatRound>({ mode: 'hat', items: ['ball', 'star', 'car'], levels: { 1: level } }, 1, seed)) {
              expect(round.steps.length).toBeGreaterThanOrEqual(2);
              round.steps.forEach((step, i) => {
                const until = round.steps.slice(0, i + 1);
                expect(step.count).not.toBe(0);
                expect(inHat(until, 0)).toBeGreaterThanOrEqual(0);
                expect(inHat(until, 1)).toBeGreaterThanOrEqual(0);
                expect(inHat(until)).toBeLessThanOrEqual(most);
              });
              if (story === 'plus') expect(round.steps.every(({ count }) => count > 0)).toBe(true);
              else if (!colours) expect(round.steps.some(({ count }) => count < 0)).toBe(true);
              for (const { of, answer, choices } of round.asks) {
                expect(answer).toBe(inHat(round.steps, of));
                expect(answer).toBeGreaterThan(0);
                expect(choices.filter((value) => value === answer)).toHaveLength(1);
                expect(new Set(choices).size).toBe(choices.length);
              }
              if (colours) expect(new Set(round.kinds).size).toBe(2);
            }
          }
        }
      }
    }
  });
  it('takes stars when there are no pictures', () => {
    for (const { kinds } of plan<HatRound>({ mode: 'hat' }, 3, 5)) expect(kinds).toEqual([null, null]);
  });
});

describe('what grown-ups and children are told', () => {
  it('every way to ten has a sentence of its own', () => {
    const config = sums.schema.parse({ mode: 'ten' });
    expect(new Set(LEVELS.map((level) => sums.instructions(config, level).en)).size).toBe(3);
  });
  it('warns when only the table of 1 is there to divide by', () => {
    const ctx = { resource: () => undefined } as unknown as PlanContext;
    const issuesOf = (config: unknown) => sums.validate(sums.schema.parse(config), ctx).map(({ level }) => level);
    expect(issuesOf({ signs: ['divided'], levels: { 1: { tables: [1] } } })).toEqual(['warning']);
    expect(issuesOf({ signs: ['divided'] })).toEqual([]);
    expect(issuesOf({ signs: ['times'], levels: { 1: { tables: [1] } } })).toEqual([]);
  });
});

it('a teacher decides how many rounds there are', () => {
  for (const mode of ['rocket', 'ten', 'hat']) for (const level of LEVELS) for (const rounds of [1, 12, 20]) expect(plan({ mode }, level, 9, { rounds })).toHaveLength(rounds);
});

describe('sheets of paper', () => {
  it('have at least twenty sums in every game, all right, and the same ones for the solutions', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS.slice(0, 20)) {
        for (const sign of SIGNS) {
          const config = sums.schema.parse({ signs: [sign] });
          const [round] = plan<RocketRound>(config, level, seed);
          const sheet = paperSums(config, config.levels[level], round);
          expect(sheet).toHaveLength(30);
          for (const sum of sheet) expect(sum.answer).toBe(result(sum));
          expect(paperSums(config, config.levels[level], round)).toEqual(sheet);
        }
        const tens = paperTen(plan({ mode: 'ten' }, level, seed));
        expect(new Set(tens.map((round) => JSON.stringify(round))).size).toBe(20);
        const { levels } = sums.schema.parse({ mode: 'hat' });
        const stories = paperHat(levels[level], plan({ mode: 'hat', items: ['ball', 'star'] }, level, seed));
        expect(stories).toHaveLength(20);
        for (const { steps, asks } of stories) for (const { of, answer } of asks) expect(answer).toBe(inHat(steps, of));
      }
    }
  });
});
