import { createRng, EMPTY_CATALOG, type Difficulty } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { allOf, cellsOf, countOf, maskOf, press, reachOf, shortest, wayAfter, withPress, type House, type Reach } from './house.ts';
import { goalOf, lights, type LightsRound } from './logic.ts';

const cross = (size: number): House => ({ size, reach: 'cross' });
const HOUSES = [3, 4, 5].flatMap((size) => (['cross', 'row'] as Reach[]).map((reach) => ({ size, reach })));
const rules = { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars' as const, passAccuracy: 0.6 };
const plan = (preset: Record<string, unknown>, difficulty: Difficulty, seed: number): LightsRound[] =>
  lights.plan(lights.createConfig({ resources: [], catalog: EMPTY_CATALOG, preset }), {
    lang: 'en', numerals: 'western', difficulty, rules, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  });

/** Every house that can be reached from a dark one, with the fewest presses. Tried out, not calculated. */
function tryEverything(house: House): Map<number, number> {
  const reached = new Map([[0, 0]]);
  for (const [lit, presses] of reached) {
    for (const cell of cellsOf(allOf(house.size))) {
      const next = press(house, lit, [cell]);
      if (!reached.has(next)) reached.set(next, presses + 1);
    }
  }
  return reached;
}

describe('the house', () => {
  it('counts', () => {
    for (const mask of [0, 1, 0b1011, allOf(5), allOf(4)]) expect(countOf(mask)).toBe(mask.toString(2).replaceAll('0', '').length);
    expect(maskOf([0, 3, 24])).toBe((1 << 24) + 9);
    expect(cellsOf(maskOf([0, 3, 24]))).toEqual([0, 3, 24]);
  });
  it('changes a window and its neighbours, but never one on the other side', () => {
    expect(cellsOf(reachOf(cross(3), 4))).toEqual([1, 3, 4, 5, 7]);
    expect(cellsOf(reachOf(cross(3), 0))).toEqual([0, 1, 3]);
    expect(cellsOf(reachOf(cross(3), 5))).toEqual([2, 4, 5, 8]);
    expect(cellsOf(reachOf(cross(5), 24))).toEqual([19, 23, 24]);
    expect(cellsOf(reachOf({ size: 3, reach: 'row' }, 5))).toEqual([2, 3, 4, 5, 8]);
  });
  it('is reached by and reaches the same windows, which the solver relies on', () => {
    for (const house of HOUSES) {
      for (const a of cellsOf(allOf(house.size))) for (const b of cellsOf(reachOf(house, a))) expect(cellsOf(reachOf(house, b))).toContain(a);
    }
  });
});

describe('the solver', () => {
  it.each(HOUSES.filter(({ size }) => size < 5))('knows the fewest presses for all lights of a house: $size, $reach', (house) => {
    const reached = tryEverything(house);
    const wrong: number[] = [];
    for (let lit = 0; lit <= allOf(house.size); lit++) {
      const way = shortest(house, lit, 0);
      const isRight = way === null ? !reached.has(lit) : countOf(way) === reached.get(lit) && press(house, lit, cellsOf(way)) === 0;
      if (!isRight) wrong.push(lit);
    }
    expect(wrong).toEqual([]);
  });
  it('knows the fewest presses of a big house with rows as well', () => {
    const house: House = { size: 5, reach: 'row' };
    for (const [lit, presses] of tryEverything(house)) expect(countOf(shortest(house, lit, 0)!)).toBe(presses);
  });
  it('finds nothing shorter by exchanging presses in the biggest house, and says when there is no way', () => {
    const house = cross(5);
    const rng = createRng(3);
    // All presses that change nothing together.
    const idle = [0b10101_10101_00000_10101_10101, 0b11011_00000_11011_00000_11011];
    for (const mask of idle) expect(press(house, 0, cellsOf(mask))).toBe(0);
    for (let i = 0; i < 300; i++) {
      const lit = press(house, 0, rng.sample(cellsOf(allOf(5)), rng.int(1, 14)));
      const way = shortest(house, lit, 0)!;
      expect(press(house, lit, cellsOf(way))).toBe(0);
      for (const other of [idle[0]!, idle[1]!, idle[0]! ^ idle[1]!]) expect(countOf(way ^ other)).toBeGreaterThanOrEqual(countOf(way));
    }
    expect(shortest(house, 1, 0)).toBeNull();
  });
  it('leads a child home from wherever it has gone, and the shown way changes no more than it has to', () => {
    for (const house of HOUSES) {
      const rng = createRng(house.size);
      for (let i = 0; i < 40; i++) {
        let lit = press(house, 0, rng.sample(cellsOf(allOf(house.size)), 6));
        let way = shortest(house, lit, 0)!;
        for (let k = 0; k < 4; k++) {
          const cell = rng.int(0, house.size ** 2 - 1);
          const isMeant = Boolean(way & (1 << cell));
          lit = press(house, lit, [cell]);
          const next = wayAfter(house, way, cell, lit, 0);
          if (isMeant) expect(next).toBe(way ^ (1 << cell));
          way = next;
          expect(press(house, lit, cellsOf(way))).toBe(0);
          expect(countOf(way)).toBe(countOf(shortest(house, lit, 0)!));
        }
      }
    }
  });
  it('forgets a press that is taken back at once', () => {
    expect([1, 2, 2, 3, 1].reduce<readonly number[]>(withPress, [])).toEqual([1, 3, 1]);
  });
});

describe('the rounds', () => {
  const WISHED = { 1: [1, 2, 2, 3], 2: [3, 4, 4, 5], 3: [5, 6, 8, 9] } as const;
  it.each([1, 2, 3] as const)('can all be solved with as many presses as level %i promises, and no house comes twice', (difficulty) => {
    for (let seed = 1; seed <= 150; seed++) {
      const rounds = plan({}, difficulty, seed);
      expect(rounds.map(({ best }) => best)).toEqual(WISHED[difficulty]);
      expect(new Set(rounds.map(({ lit }) => lit)).size).toBe(rounds.length);
      for (const round of rounds) {
        const way = shortest(round, round.lit, goalOf(round))!;
        expect(countOf(way)).toBe(round.best);
        expect(press(round, round.lit, cellsOf(way))).toBe(goalOf(round));
      }
    }
  });
  it('sleep and have a party in turn on the last level', () => {
    expect(plan({}, 3, 1).map(({ goal }) => goal)).toEqual(['sleep', 'party', 'sleep', 'party']);
    expect(plan({}, 2, 1).every(({ goal }) => goal === 'sleep')).toBe(true);
  });
  it('are never finished before they begin, whatever a teacher wishes', () => {
    for (const reach of ['cross', 'row']) {
      for (const size of [3, 4, 5]) {
        for (const [first, last] of [[1, 1], [12, 12], [1, 12]]) {
          const level = { size, first, last, goal: 'both', rounds: 12 };
          const rounds = plan({ reach, levels: { 1: level } }, 1, 5);
          expect(rounds).toHaveLength(12);
          for (const round of rounds) {
            expect(round.best).toBeGreaterThan(0);
            expect(countOf(shortest(round, round.lit, goalOf(round))!)).toBe(round.best);
          }
        }
      }
    }
  });
});
