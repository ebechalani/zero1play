import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { edgeOf, numberAt, spotIn } from './board.ts';
import { planStones, planTarget } from './layout.ts';
import { reach, type ReachConfig } from './logic.ts';
import { KNOWN, needs, planGoals, planTwentyFour, withPlus, type StonesRound } from './plan.ts';
import { arrowToTakeBack, finish, keyOf, planTargets, stepsToShow, totalOf, totalsNear, waysTo, type TargetRound } from './rings.ts';
import { melt, SIGNS, solve, type Sign, type Task } from './stones.ts';
import { advise, begin, canStepBack, isReached, meltBowls, put, stepBack, stepsToShow as sumsToShow, takeOut, type Table } from './table.ts';

const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const context = (difficulty: Difficulty, seed: number, rounds: number | null = null): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const configOf = (mode: ReachConfig['mode']) => reach.schema.parse({ mode });
const plan = <R>(mode: ReachConfig['mode'], difficulty: Difficulty, seed: number, rounds: number | null = null) => reach.plan(configOf(mode), context(difficulty, seed, rounds)) as R[];
const taskOf = ({ goal, signs, mode }: StonesRound): Task => ({ goal, signs, all: mode === 'twenty-four' });

const CALCULATE: Record<Sign, (a: number, b: number) => number> = { plus: (a, b) => a + b, minus: (a, b) => a - b, times: (a, b) => a * b, divided: (a, b) => a / b };

/** Every number that can be made, found without any of the shortcuts of the solver. */
function everything(values: number[], signs: readonly Sign[], all: boolean): Set<number> {
  const found = new Set<number>();
  const look = (now: number[]) => {
    if (now.length === 1 && all) found.add(now[0]);
    for (let i = 0; i < now.length; i++)
      for (let j = 0; j < now.length; j++) {
        if (i === j) continue;
        for (const sign of signs) {
          const result = CALCULATE[sign](now[i], now[j]);
          if (!Number.isInteger(result) || result < 0 || result > 999) continue;
          if (!all) found.add(result);
          look([...now.filter((_, k) => k !== i && k !== j), result]);
        }
      }
  };
  look(values);
  return found;
}

/** Follows the hints with the machine itself. */
function follow(start: Table, round: StonesRound): Table {
  let table = start;
  for (let moves = 0; moves < 20 && !isReached(table, taskOf(round)); moves++) {
    const { next } = advise(table, taskOf(round));
    if (!next) {
      expect(canStepBack(table)).toBe(true);
      table = stepBack(table);
      continue;
    }
    const melted = meltBowls({ ...put(put({ ...table, bowls: [null, null] }, next.ids[0], 0), next.ids[1], 1), sign: next.sign }, round.signs);
    if (melted === null || typeof melted === 'string') throw new Error(`The hint does not work: ${melted}`);
    table = melted;
  }
  return table;
}

describe('stones that melt', () => {
  it('gives whole numbers from zero to 999 and says why something does not work', () => {
    for (const sign of SIGNS)
      for (let a = 0; a <= 40; a++)
        for (let b = 0; b <= 40; b++) {
          const [result, exact] = [melt(a, sign, b), CALCULATE[sign](a, b)];
          if (typeof result === 'number') expect(result).toBe(exact);
          else if (result === 'turned') expect(typeof melt(b, sign, a)).toBe('number');
          else if (result === 'byZero') expect([sign, b]).toEqual(['divided', 0]);
          else if (result === 'leftOver') expect(exact % 1).not.toBe(0);
          else expect(exact).toBeGreaterThan(999);
        }
  });
  it('the solver finds a way exactly when there is one', () => {
    const rng = createRng(3);
    for (let i = 0; i < 60; i++) {
      const values = Array.from({ length: rng.int(2, 4) }, () => rng.int(1, 12));
      const signs = withPlus(rng.sample(SIGNS, 2));
      for (const all of [true, false]) {
        const can = everything(values, signs, all);
        for (const goal of [...rng.sample([...can], 3), rng.int(1, 200), rng.int(1, 60), 24]) {
          // What lies on the table already is no goal.
          if (!all && values.includes(goal)) continue;
          const way = solve(values, { goal, signs, all });
          expect(way !== null, `${values} → ${goal} with ${signs}, all: ${all}`).toBe(can.has(goal));
        }
      }
    }
  });
});

describe('the table', () => {
  it('goes back step by step to exactly where it began', () => {
    const start = begin([4, 7, 2], ['plus']);
    let table = put(put(start, 'stone-0', 0), 'stone-2', 1);
    expect(stepBack(table).bowls).toEqual(['stone-0', null]);
    table = meltBowls(table, ['plus']) as Table;
    expect(table.stones.map(({ value }) => value)).toEqual([7, 6]);
    expect(stepBack(table)).toEqual(start);
    expect(stepBack(start)).toBe(start);
    expect(canStepBack(start)).toBe(false);
  });
  it('a stone lies in one bowl only, and gives way to another one', () => {
    const table = put(put(begin([4, 7, 2], ['plus']), 'stone-0', 0), 'stone-0', 1);
    expect(table.bowls).toEqual([null, 'stone-0']);
    expect(put(table, 'stone-1', 1).bowls).toEqual([null, 'stone-1']);
    expect(takeOut(table, 'stone-0').bowls).toEqual([null, null]);
  });
  it('24 counts only when no stone is left', () => {
    const table = meltBowls({ ...put(put(begin([12, 12, 3, 3], SIGNS), 'stone-0', 0), 'stone-1', 1), sign: 'plus' }, SIGNS) as Table;
    expect(isReached(table, { goal: 24, signs: SIGNS, all: true })).toBe(false);
    expect(isReached(table, { goal: 24, signs: SIGNS, all: false })).toBe(true);
  });
});

describe.each(['goal', 'twenty-four'] as const)('%s', (mode) => {
  it('can always be solved, and the hints lead there from the start and from anywhere else', () => {
    for (const difficulty of LEVELS)
      for (const seed of SEEDS)
        for (const round of plan<StonesRound>(mode, difficulty, seed)) {
          expect(round.stones).not.toContain(mode === 'goal' ? round.goal : 0);
          const start = begin(round.stones, round.signs);
          expect(isReached(follow(start, round), taskOf(round)), JSON.stringify(round)).toBe(true);
          // Somebody melts two stones without thinking.
          const rash = meltBowls({ ...put(put(start, 'stone-0', 0), 'stone-1', 1), sign: 'plus' }, round.signs) as Table;
          expect(isReached(follow(rash, round), taskOf(round)), JSON.stringify(round)).toBe(true);
        }
  });
});

describe('levels', () => {
  const steps = (round: StonesRound) => solve(round.stones, taskOf(round))!.length;
  it('a goal needs more stones, more signs and more steps', () => {
    const lengths = LEVELS.map((difficulty) => {
      const rounds = SEEDS.flatMap((seed) => plan<StonesRound>('goal', difficulty, seed));
      const most = [20, 50, 100][difficulty - 1];
      for (const { stones, goal, signs } of rounds) {
        expect(goal).toBeLessThanOrEqual(most);
        expect(goal).toBeGreaterThan(2);
        expect(stones.length).toBeLessThanOrEqual([3, 4, 5][difficulty - 1]);
        expect(new Set(stones).size).toBe(stones.length);
        expect(signs.length).toBe([1, 2, 4][difficulty - 1]);
      }
      return rounds.reduce((sum, round) => sum + steps(round), 0) / rounds.length;
    });
    expect(lengths[1]).toBeGreaterThan(lengths[0] + 0.3);
    expect(lengths[2]).toBeGreaterThan(2.3);
  });
  it('the first round of level 1 needs a single sum', () => {
    for (const seed of SEEDS) expect(steps(plan<StonesRound>('goal', 1, seed)[0])).toBe(1);
  });
  it('the last rounds of 24 need the newest sign', () => {
    for (const difficulty of LEVELS)
      for (const seed of SEEDS.slice(0, 20)) {
        const { stones, signs } = plan<StonesRound>('twenty-four', difficulty, seed).at(-1)!;
        expect(needs(stones, signs.at(-1)!, signs), stones.join()).toBe(true);
      }
    for (const sign of SIGNS) expect(needs(KNOWN[sign], sign, SIGNS), sign).toBe(true);
  });
});

describe('the target', () => {
  it('can always be hit, twice where two ways are asked for', () => {
    for (const difficulty of LEVELS)
      for (const seed of SEEDS)
        for (const { rings, goal, arrows, way } of plan<TargetRound>('target', difficulty, seed)) {
          expect(new Set(rings).size).toBe(4);
          expect(rings).toEqual([...rings].sort((a, b) => b - a));
          if (goal === null) {
            expect(way).toBe('add');
            expect(rings[0] * arrows).toBeLessThanOrEqual(20);
            continue;
          }
          const ways = waysTo(goal, arrows, rings);
          expect(ways.length).toBeGreaterThanOrEqual(way === 'two' ? 2 : 1);
          for (const found of ways) expect([totalOf(found), found.length]).toEqual([goal, arrows]);
          expect(new Set(ways.map(keyOf)).size).toBe(ways.length);
        }
  });
  it('helps from everywhere', () => {
    for (const seed of SEEDS)
      for (const round of plan<TargetRound>('target', 3, seed)) {
        const rng = createRng(seed);
        const known = [keyOf(waysTo(round.goal!, round.arrows, round.rings)[0])];
        let thrown = Array.from({ length: rng.int(0, round.arrows) }, () => rng.pick(round.rings));
        for (let moves = 0; moves < 20; moves++) {
          const next = finish(thrown, round, known);
          if (next?.length === 0) break;
          thrown = next ? [...thrown, next[0]] : thrown.filter((_, i) => i !== arrowToTakeBack(thrown, round, known));
        }
        expect([thrown.length, totalOf(thrown)]).toEqual([round.arrows, round.goal]);
        expect(known).not.toContain(keyOf(thrown));
      }
  });
  it('offers three different totals, one of them right', () => {
    const rng = createRng(9);
    for (let i = 0; i < 300; i++) {
      const rings = rng.sample([1, 2, 3, 4, 5, 6, 7, 8], 4).sort((a, b) => b - a);
      const total = totalOf(Array.from({ length: rng.int(2, 5) }, () => rng.pick(rings)));
      const totals = totalsNear(rng, total, rings);
      expect(new Set(totals).size).toBe(3);
      expect(totals).toContain(total);
      expect(Math.min(...totals)).toBeGreaterThan(0);
    }
  });
  it('arrows land in their ring, and not on its number', () => {
    for (let ring = 0; ring < 4; ring++)
      for (let shot = 0; shot < 5; shot++) {
        const { x, y } = spotIn(ring, 4, shot);
        const away = Math.hypot(x, y);
        expect(away).toBeLessThan(edgeOf(ring, 4));
        if (ring > 0) expect(away).toBeGreaterThan(edgeOf(ring - 1, 4));
        for (const at of [-1, 1]) expect(Math.hypot(x, y - at * numberAt(ring, 4))).toBeGreaterThan(0.08);
      }
    expect(edgeOf(3, 4)).toBeCloseTo(1);
  });
});

describe('a solution that shows itself', () => {
  it('knows how many arrows it needs, also after a wrong beginning', () => {
    for (const seed of SEEDS) {
      const rng = createRng(seed);
      for (const round of plan<TargetRound>('target', 3, seed)) {
        expect(stepsToShow([], round)).toBe(2 * (round.arrows + 1));
        const [way] = waysTo(round.goal!, round.arrows, round.rings);
        expect(stepsToShow([], round, [keyOf(way)])).toBe(round.arrows + 1);
        const thrown = Array.from({ length: rng.int(1, round.arrows) }, () => rng.pick(round.rings));
        expect(stepsToShow(thrown, round)).toBeLessThanOrEqual(3 * round.arrows + 2);
      }
      for (const round of plan<TargetRound>('target', 1, seed)) expect(stepsToShow([round.rings[0]], round)).toBe(round.arrows - 1);
    }
  });
  it('knows how many sums it needs, also when it has to begin again', () => {
    for (const mode of ['goal', 'twenty-four'] as const)
      for (const seed of SEEDS.slice(0, 20))
        for (const round of plan<StonesRound>(mode, 3, seed)) {
          const start = begin(round.stones, round.signs);
          const least = solve(round.stones, taskOf(round))!.length;
          expect(sumsToShow(start, round.stones, taskOf(round))).toBe(least);
          // Everything was added up, and that is not the number.
          let table = start;
          while (table.stones.length > 1) table = meltBowls({ ...put(put(table, table.stones[0].id, 0), table.stones[1].id, 1), sign: 'plus' }, round.signs) as Table;
          if (table.stones[0].value !== round.goal) expect(sumsToShow(table, round.stones, taskOf(round))).toBe(least + 1);
        }
  });
});

describe('whatever teachers choose', () => {
  it('can be played', () => {
    const extras: Sign[][] = [[], ['minus'], ['times'], ['divided'], ['minus', 'divided'], ['minus', 'times', 'divided']];
    for (const signs of extras.map(withPlus))
      for (const seed of [1, 2, 3]) {
        for (const stones of [3, 4, 5])
          for (const upTo of [10, 50, 200])
            for (const round of planGoals(createRng(seed), { stones, signs, upTo, rounds: 6 })) {
              expect(solve(round.stones, taskOf(round)), JSON.stringify(round)).not.toBeNull();
              expect(round.goal).toBeLessThanOrEqual(upTo);
            }
        for (const round of planTwentyFour(createRng(seed), signs, 6)) expect(solve(round.stones, taskOf(round)), JSON.stringify(round)).not.toBeNull();
      }
    for (const way of ['add', 'reach', 'two'] as const)
      for (const arrows of [2, 3, 4, 5])
        for (let aim = 15; aim <= 200; aim += 5)
          for (const round of planTargets(createRng(aim), { way, arrows, aim, rounds: 4 })) {
            expect(new Set(round.rings).size).toBe(4);
            if (round.goal !== null) expect(waysTo(round.goal, arrows, round.rings).length).toBeGreaterThanOrEqual(way === 'two' ? 2 : 1);
          }
  });
  it('is planned quickly', () => {
    const begins = performance.now();
    for (const mode of ['goal', 'twenty-four', 'target'] as const) for (const difficulty of LEVELS) plan(mode, difficulty, 5, 20);
    expect(performance.now() - begins).toBeLessThan(1500);
  });
});

it('fits every stage', () => {
  for (const [width, height] of [[340, 380], [360, 400], [366, 560], [560, 250], [600, 290], [700, 600], [1000, 600], [1500, 900]])
    for (const scale of [1, 1.4]) {
      for (const count of [3, 4, 5])
        for (const signs of [1, 2, 3, 4]) {
          const { shape, stone, sign, friend, gap, way } = planStones({ width, height }, { count, signs, scale });
          const label = `${width}x${height}, ${count} stones, ${signs} signs`;
          expect(stone, label).toBeGreaterThanOrEqual(44);
          if (signs > 1) expect(sign, label).toBeGreaterThanOrEqual(46);
          expect(stone * (1.2 * count + 0.3) + (shape === 'wide' ? friend + gap : 0), label).toBeLessThanOrEqual(width);
          const machine = Math.max(stone * 1.66, Math.min(2, signs) * (sign + 6) + stone * 0.2);
          expect(machine + stone * 1.42 + way + (gap + stone * 0.1) * 2 + (shape === 'tall' ? friend : 0), label).toBeLessThanOrEqual(height);
        }
      for (const arrows of [2, 3, 4, 5])
        for (const rows of [1, 2]) {
          const { shape, board, slot, panel, quiver, gap } = planTarget({ width, height }, { arrows, rows, scale });
          const label = `${width}x${height}, ${arrows} arrows, ${rows} rows`;
          expect(board, label).toBeGreaterThanOrEqual(170);
          expect(slot, label).toBeGreaterThanOrEqual(shape === 'tall' ? 34 : 24);
          if (shape === 'wide') expect(board + panel + gap * 2, label).toBeLessThanOrEqual(width);
          else expect(board + rows * (slot * 1.3 + gap) + quiver, label).toBeLessThanOrEqual(height);
        }
    }
});
