import { createRng, EMPTY_CATALOG, type Difficulty } from '@zero1/core';
import { ANSWER_TIME } from '@zero1/engine-sdk';
import { describe, expect, it } from 'vitest';
import { tower, type TowerRound } from './logic.ts';
import { allows, finishedOn, flagOn, move, solve, type Move, type Puzzle, type Sticks } from './rules.ts';
import { shownIn } from './showing.ts';

const LEVELS: Difficulty[] = [1, 2, 3];
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const RULES = { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars' as const, passAccuracy: 0.6 };
const plan = (mode: string, difficulty: Difficulty, seed: number): TowerRound[] =>
  tower.plan(tower.schema.parse({ mode }), { lang: 'en', numerals: 'western', difficulty, rules: RULES, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined });

const keyOf = (sticks: Sticks) => JSON.stringify(sticks);
const MOVES: Move[] = [0, 1, 2].flatMap((from) => [0, 1, 2].filter((to) => to !== from).map((to) => ({ from, to })));
const play = (sticks: Sticks, way: Move[]) => way.reduce(move, sticks);

/** Every position of the puzzle, however it can be reached. */
function positions({ goal, home }: Puzzle): Sticks[] {
  let all: Sticks[] = [[[], [], []]];
  if (home !== null) {
    // Big rings first, each on any stick.
    for (const ring of goal) all = all.flatMap((sticks) => [0, 1, 2].map((at) => sticks.map((rings, i) => (i === at ? [...rings, ring] : rings))));
    return all;
  }
  const found = new Map<string, Sticks>();
  const visit = (sticks: Sticks, left: number[]) => {
    if (left.length === 0) found.set(keyOf(sticks), sticks);
    for (const ring of left) for (const at of [0, 1, 2]) visit(sticks.map((rings, i) => (i === at ? [...rings, ring] : rings)), left.filter((other) => other !== ring));
  };
  visit(all[0], [...goal]);
  return [...found.values()];
}
/** The distance of every position from the finished tower, by walking backwards from it. Moves of `moving` can be taken back, and so can all others. */
function distances(puzzle: Puzzle): Map<string, number> {
  const all = positions(puzzle);
  let edge = all.filter((sticks) => finishedOn(puzzle, sticks) >= 0);
  const far = new Map(edge.map((sticks) => [keyOf(sticks), 0]));
  for (let steps = 1; edge.length > 0; steps++) {
    edge = edge.flatMap((sticks) => MOVES.filter((by) => allows(puzzle, sticks, by)).map((by) => move(sticks, by))).filter((sticks) => {
      if (far.has(keyOf(sticks))) return false;
      far.set(keyOf(sticks), steps);
      return true;
    });
  }
  expect(far.size).toBe(all.length);
  return far;
}

describe('the solver', () => {
  it.each([[3], [4], [5]])('knows the smallest number of moves from every position of a moving tower with %i rings', (count) => {
    const puzzle: Puzzle = { goal: Array.from({ length: count }, (_, i) => i), home: 0 };
    const far = distances(puzzle);
    expect(far.size).toBe(3 ** count);
    for (const [key, steps] of far) {
      const sticks = JSON.parse(key) as Sticks;
      for (const wish of [1, 2]) {
        const way = solve(puzzle, sticks, wish);
        expect(way.length, key).toBe(steps);
        expect(finishedOn(puzzle, play(sticks, way))).toBeGreaterThan(0);
      }
    }
  });
  it.each([[3], [4]])('and from every position of a tower to copy with %i rings', (count) => {
    const puzzle: Puzzle = { goal: Array.from({ length: count }, (_, i) => i), home: null };
    for (const [key, steps] of distances(puzzle)) {
      const sticks = JSON.parse(key) as Sticks;
      const way = solve(puzzle, sticks);
      expect(way.length, key).toBe(steps);
      expect(finishedOn(puzzle, play(sticks, way))).toBeGreaterThanOrEqual(0);
    }
  });
  it('and from a sample of those with 5 rings', () => {
    const puzzle: Puzzle = { goal: [0, 1, 2, 3, 4], home: null };
    const all = [...distances(puzzle)];
    expect(all.length).toBe(120 * 21);
    all.forEach(([key, steps], i) => i % 5 === 0 && expect(solve(puzzle, JSON.parse(key) as Sticks).length, key).toBe(steps));
  });
  it('moves the whole tower with 3, 7, 15, 31 and 63 moves, to the stick with the flag', () => {
    for (const count of [2, 3, 4, 5, 6]) {
      const goal = Array.from({ length: count }, (_, i) => i);
      for (const flag of [1, 2]) {
        const way = solve({ goal, home: 0 }, [goal, [], []], flag);
        expect(way.length).toBe(2 ** count - 1);
        expect(play([goal, [], []], way)[flag]).toEqual(goal);
      }
    }
  });
});

describe('the rules', () => {
  const puzzle: Puzzle = { goal: [2, 1, 0], home: 0 };
  it('never let a big ring lie on a small one', () => {
    expect(allows(puzzle, [[2, 1], [0], []], { from: 0, to: 1 })).toBe(false);
    expect(allows(puzzle, [[2, 1], [0], []], { from: 0, to: 2 })).toBe(true);
    expect(allows(puzzle, [[2, 1], [0], []], { from: 1, to: 0 })).toBe(true);
    expect(allows(puzzle, [[2, 1], [0], []], { from: 2, to: 0 })).toBe(false);
    expect(allows({ ...puzzle, home: null }, [[2, 1], [0], []], { from: 0, to: 1 })).toBe(true);
  });
  it('do not count the tower where it began, and let the flag follow the biggest ring', () => {
    expect(finishedOn(puzzle, [[2, 1, 0], [], []])).toBe(-1);
    expect(finishedOn(puzzle, [[], [2, 1, 0], []])).toBe(1);
    expect(finishedOn({ ...puzzle, home: null }, [[2, 1, 0], [], []])).toBe(0);
    expect(flagOn(puzzle, [[2, 1], [0], []], 2)).toBe(2);
    expect(flagOn(puzzle, [[], [2], [1, 0]], 2)).toBe(1);
  });
});

describe('fair rounds', () => {
  it.each(LEVELS)('the tower to copy can be built, needs some moves, and `best` is right, at level %i', (level) => {
    for (const seed of SEEDS) {
      const rounds = plan('same', level, seed);
      for (const { sticks, goal, best } of rounds) {
        expect(sticks.flat().sort()).toEqual([...goal].sort());
        expect(new Set(goal).size).toBe(goal.length);
        const way = solve({ goal, home: null }, sticks);
        expect(way.length).toBe(best);
        expect(best).toBeGreaterThanOrEqual(goal.length - 1);
        expect(finishedOn({ goal, home: null }, play(sticks, way))).toBeGreaterThanOrEqual(0);
      }
      expect(rounds.map(({ goal }) => goal.length)).toEqual({ 1: [3, 3, 3, 3], 2: [4, 4, 5, 5], 3: [6, 6, 7, 7] }[level]);
      if (level === 1) expect(Math.max(...rounds.map(({ best }) => best))).toBeLessThanOrEqual(6);
    }
  });
  it.each(LEVELS)('the moving tower stands on one stick and its flag on another, at level %i', (level) => {
    for (const seed of SEEDS) {
      const rounds = plan('moving', level, seed);
      expect(rounds.map(({ goal }) => goal.length)).toEqual({ 1: [2, 3, 3], 2: [3, 4], 3: [4, 5] }[level]);
      for (const { sticks, goal, home, flag, best } of rounds) {
        expect(sticks[home!]).toEqual(goal);
        expect(flag).not.toBe(home);
        expect([...goal].sort((a, b) => b - a)).toEqual(goal);
        expect(new Set(goal).size).toBe(goal.length);
        expect(solve({ goal, home }, sticks, flag!).length).toBe(best);
      }
    }
  });
  it('plans quickly, also the biggest towers', () => {
    const config = tower.schema.parse({ levels: { 3: { rounds: 12, rings: 7, most: 7 } } });
    const start = performance.now();
    tower.plan(config, { lang: 'en', numerals: 'western', difficulty: 3, rules: RULES, rng: createRng(5), catalog: EMPTY_CATALOG, resource: () => undefined });
    expect(performance.now() - start).toBeLessThan(3000);
  });
});

it('keeps fewer rings for the tower that moves, and what a teacher sets', () => {
  expect(tower.schema.parse({ mode: 'moving' }).levels[3]).toEqual({ rounds: 2, rings: 4, most: 5 });
  expect(tower.schema.parse({ mode: 'moving', levels: { 3: { most: 6 } } }).levels[3]).toEqual({ rounds: 2, rings: 4, most: 6 });
  expect(tower.schema.parse({}).levels[3]).toEqual({ rounds: 4, rings: 6, most: 7 });
});

it('shows every solution to its end before the player goes on, also a long one at half speed', () => {
  for (const count of [2, 3, 4, 5, 6, 7]) {
    const goal = Array.from({ length: count }, (_, i) => i);
    for (const speed of [0.5, 1, 2]) {
      const { states, times } = shownIn({ goal, home: 0 }, [goal, [], []], 2, speed);
      expect(states.at(-1)![2]).toEqual(goal);
      expect(times.length).toBe(states.length + 1);
      times.slice(1).forEach((time, i) => expect(time - times[i]).toBeGreaterThan(120));
      expect(times.at(-1)!).toBeLessThan(ANSWER_TIME - 1500);
    }
  }
});
