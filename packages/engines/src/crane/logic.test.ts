import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { crane, type CraneRound } from './logic.ts';
import { advise, distance, hasMadeWay, inventPuzzle, nextTo, solve, towards, waysFrom, type Yard } from './world.ts';

const IDS = Array.from({ length: 12 }, (_, i) => `thing-${i}`);
const resource = (id: string) =>
  IDS.includes(id)
    ? zResource.parse({ id, version: 1, kind: 'object', name: { en: id }, category: 'food', image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 1 }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' })
    : undefined;
const contextOf = (difficulty: Difficulty, seed: number): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource,
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const plan = (difficulty: Difficulty, seed: number, level: object = {}, items = IDS): CraneRound[] => crane.plan(crane.schema.parse({ items, levels: { [difficulty]: level } }), contextOf(difficulty, seed));
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);
const LEVELS = [1, 2, 3] as const;
const startsOf = ({ things }: CraneRound) => things.map(({ start }) => start);
const goalsOf = ({ things }: CraneRound) => things.map(({ goal }) => goal);

/** Plays trips one move at a time, by the rules of the yard. */
function play(yard: Yard, places: readonly number[], trips: NonNullable<ReturnType<typeof solve>>): number[] {
  const now = [...places];
  for (const { thing, way, to } of trips) {
    for (const direction of way) {
      const next = nextTo(yard, now[thing], direction);
      expect(next).not.toBeNull();
      expect(yard.posts).not.toContain(next);
      expect(now).not.toContain(next);
      now[thing] = next!;
    }
    expect(now[thing]).toBe(to);
  }
  return now;
}

describe('the rounds of the crane', () => {
  it('have a start that clearly differs from the plan, and a solution by the rules', () => {
    for (const difficulty of LEVELS) {
      for (const seed of SEEDS) {
        for (const round of plan(difficulty, seed)) {
          const [starts, goals] = [startsOf(round), goalsOf(round)];
          const inside = [...starts, ...goals].every((place) => place >= 0 && place < round.cols * round.rows && !round.posts.includes(place));
          expect(inside).toBe(true);
          expect(new Set(starts).size).toBe(starts.length);
          expect(new Set(goals).size).toBe(goals.length);
          for (const { start, goal, least } of round.things) {
            expect(start).not.toBe(goal);
            expect(least).toBe(waysFrom(round, [], start).get(goal)!.length);
            expect(least).toBeGreaterThanOrEqual(2);
            expect(least).toBeLessThanOrEqual(7);
          }
          const trips = solve(round, starts, goals);
          expect(play(round, starts, trips!)).toEqual(goals);
        }
      }
    }
  });
  it('get harder from level to level, and within a level', () => {
    const counts = LEVELS.map((difficulty) => plan(difficulty, 5).map(({ things }) => things.length));
    expect(counts).toEqual([[1, 1, 2, 2], [3, 3, 4, 4], [5, 5, 6, 6]]);
  });
  it('have posts that are in somebody’s way on level 3', () => {
    const rounds = SEEDS.flatMap((seed) => plan(3, seed));
    const isDetour = (round: CraneRound) => round.things.some(({ start, goal, least }) => least > distance(round, start, goal));
    expect(rounds.every(({ posts }) => posts.length === 4)).toBe(true);
    expect(rounds.filter(isDetour).length / rounds.length).toBeGreaterThan(0.95);
  });
  it('never ask for two things to change places on the easy levels', () => {
    for (const difficulty of [1, 2] as const) {
      for (const seed of SEEDS) for (const round of plan(difficulty, seed)) expect(solve(round, startsOf(round), goalsOf(round))).toHaveLength(round.things.length);
    }
  });
  it('let things step aside twice at the most on level 3', () => {
    for (const seed of SEEDS) for (const round of plan(3, seed)) expect(solve(round, startsOf(round), goalsOf(round))!.length - round.things.length).toBeLessThanOrEqual(2);
  });
  it('can be solved whatever a teacher wishes for', () => {
    for (const [cols, rows, things, posts] of [[3, 2, 8, 6], [3, 3, 8, 6], [6, 2, 8, 6], [6, 4, 8, 6], [4, 2, 1, 6], [6, 4, 8, 0]]) {
      for (const seed of SEEDS.slice(0, 12)) {
        for (const round of plan(3, seed, { cols, rows, things, posts })) expect(play(round, startsOf(round), solve(round, startsOf(round), goalsOf(round))!)).toEqual(goalsOf(round));
      }
    }
  });
  it('show every picture once before any comes back, and never the same one twice in a round', () => {
    for (const seed of SEEDS) {
      const ids = plan(3, seed).map(({ things }) => things.map(({ id }) => id));
      for (const round of ids) expect(new Set(round).size).toBe(round.length);
      expect(new Set(ids.flat().slice(0, IDS.length)).size).toBe(IDS.length);
    }
    expect(plan(3, 1, {}, IDS.slice(0, 3)).every(({ things }) => things.length === 3)).toBe(true);
  });
});

describe('help', () => {
  it('leads home from wherever a child has put things', () => {
    for (const seed of SEEDS) {
      const rng = createRng(seed);
      const { starts, goals, ...yard } = inventPuzzle(rng, { cols: 5, rows: 4, things: 6, posts: 4 });
      let places = [...starts];
      for (let i = 0; i < 80; i++) {
        const thing = rng.int(0, places.length - 1);
        const next = nextTo(yard, places[thing], rng.pick(['up', 'down', 'left', 'right']));
        if (next !== null && !places.includes(next) && !yard.posts.includes(next)) places = places.with(thing, next);
      }
      expect(play(yard, places, solve(yard, places, goals)!)).toEqual(goals);
      // One piece of advice after the other gets there as well.
      for (let i = 0; i < 40 && places.join() !== goals.join(); i++) places = play(yard, places, [advise(yard, places, goals, rng.int(0, places.length - 1))!]);
      expect(places).toEqual(goals);
    }
  }, 30_000);
  it('lets one thing step aside when two have to change places', () => {
    const yard: Yard = { cols: 3, rows: 2, posts: [] };
    const trips = solve(yard, [0, 2], [2, 0])!;
    expect(play(yard, [0, 2], trips)).toEqual([2, 0]);
    expect(trips.length).toBeGreaterThan(2);
  });
});

describe('a thing that is left somewhere', () => {
  const yard: Yard = { cols: 4, rows: 2, posts: [5] };
  it('has made way when somebody else can go home now', () => {
    // Thing 0 stood at 1 and closed the only way of thing 1 from 0 to 3. Now it stands at 2 and then at 6.
    expect(hasMadeWay(yard, [6, 0], [7, 3], 0, 1, 1)).toBe(true);
    expect(hasMadeWay(yard, [2, 0], [7, 3], 0, 1, 1)).toBe(false);
  });
  it('has not made way where nobody had to wait for it', () => {
    expect(hasMadeWay({ ...yard, posts: [] }, [6, 0], [7, 3], 0, 2, 1)).toBe(false);
    expect(hasMadeWay(yard, [6, 3], [7, 3], 0, 1, 1)).toBe(false);
  });
});

describe('the wishes of a teacher', () => {
  const warnings = (levels: object, items = IDS) => crane.validate(crane.schema.parse({ items, levels }), contextOf(1, 1)).map(({ level }) => level);
  it('are fine as they come', () => expect(warnings({})).toEqual([]));
  it('are answered with a warning when they do not fit', () => {
    expect(warnings({ 1: { things: 8, posts: 6 } })).toEqual(['warning', 'warning']);
    expect(warnings({ 3: { things: 8, cols: 6, rows: 4, posts: 6 } })).toEqual([]);
    expect(warnings({}, IDS.slice(0, 3))).toEqual(['warning', 'warning']);
  });
});

describe('pointing at a place', () => {
  const yard: Yard = { cols: 5, rows: 3, posts: [6, 7] };
  it('leads straight there, around things where that costs nothing', () => {
    expect(towards({ ...yard, posts: [] }, [], 0, 4)).toBe('right');
    // Down first: to the right, the posts would close the way.
    expect(towards(yard, [], 0, 12)).toBe('down');
    expect(towards(yard, [], 3, 3)).toBeNull();
  });
  it('never goes around a post by itself, but bumps into it', () => {
    expect(towards(yard, [], 5, 9)).toBe('right');
    expect(nextTo(yard, 5, 'right')).toBe(6);
  });
  it('comes nearer with every move', () => {
    for (const seed of SEEDS) {
      const rng = createRng(seed);
      const [from, to] = [rng.int(0, 14), rng.int(0, 14)];
      const direction = towards(yard, [rng.int(0, 14)], from, to);
      if (direction) expect(distance(yard, nextTo(yard, from, direction)!, to)).toBe(distance(yard, from, to) - 1);
    }
  });
});
