import { createRng, EMPTY_CATALOG, type Difficulty } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { STEP } from '@zero1/engine-sdk/shared/loop.ts';
import { leastPlace, planStage, RIM, type Mode } from './layout.ts';
import { maze as logic, zMazeConfig, type MazeRound } from './logic.ts';
import { beside, cornersOf, distances, exits, HEADINGS, inventMaze, isOpen, ordersTo, stepFrom, turn, viewOf, wayTo, type Maze } from './maze.ts';
import { follow, headingOf, inSight, isDeadEnd, runAlong, traceOn, walkTo } from './steer.ts';
import { advance, isBusy, isGateOpen, leadOf, startWalk, type News, type Walk } from './walk.ts';

const SEEDS = Array.from({ length: 16 }, (_, i) => i + 1);
const LEVELS: Difficulty[] = [1, 2, 3];
const roundsOf = (config: unknown, difficulty: Difficulty, seed: number, rounds: number | null = null): MazeRound[] =>
  logic.plan(zMazeConfig.parse(config), {
    lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
    rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
  });
const everyMaze = function* () {
  for (const difficulty of LEVELS) for (const seed of SEEDS) for (const round of roundsOf({}, difficulty, seed)) for (const maze of round.mazes) yield { maze, difficulty };
};
/** Lets a walk go on until nothing happens any more, as the clock of the game does. */
function play(maze: Maze, walk: Walk): News[] {
  const news: News[] = [];
  for (let i = 0; i < 100_000 && isBusy(walk); i++) news.push(...[advance(maze, walk, STEP, 6)].filter((one) => one !== null));
  return news;
}

describe('every maze', () => {
  it('can be walked everywhere, and its walls look the same from both sides', () => {
    for (const { maze } of everyMaze()) {
      const { cols, rows, ways, start, goal, items } = maze;
      expect(ways).toHaveLength(cols * rows);
      expect(distances(maze, start).size).toBe(cols * rows);
      for (let place = 0; place < ways.length; place++) {
        for (const heading of exits(maze, place)) expect(isOpen(maze, beside(maze, place, heading)!, turn(heading, 2))).toBe(true);
      }
      expect(new Set([start, goal, ...items]).size).toBe(2 + items.length);
      // The gate has one door.
      expect(exits(maze, goal)).toHaveLength(1);
    }
  });
  it('has one way only, and a few openings more at the last level', () => {
    let extra = 0;
    for (const { maze, difficulty } of everyMaze()) {
      const openings = maze.ways.reduce((sum, _, place) => sum + exits(maze, place).length, 0) / 2;
      const more = openings - (maze.cols * maze.rows - 1);
      if (difficulty < 3) expect(more).toBe(0);
      else expect(more).toBeLessThanOrEqual(3);
      extra += more;
    }
    expect(extra).toBeGreaterThan(60);
  });
  it('is easy at first, and has a long way with things to collect later', () => {
    const steps = LEVELS.map((level) => SEEDS.map((seed) => roundsOf({}, level, seed).map(({ mazes: [maze] }) => wayTo(maze, { place: maze.start }).length)));
    const mean = (numbers: number[]) => numbers.reduce((a, b) => a + b) / numbers.length;
    const [one, two, three] = steps.map((all) => mean(all.flat()));
    expect(one).toBeLessThan(13);
    expect(two).toBeGreaterThan(one * 1.7);
    expect(three).toBeGreaterThan(two * 1.3);
    // Within a level the last round is longer than the first.
    for (const all of steps) expect(mean(all.map((rounds) => rounds.at(-1)!))).toBeGreaterThan(mean(all.map((rounds) => rounds[0])));
    // Nobody arrives after two steps.
    for (const all of steps) expect(Math.min(...all.flat())).toBeGreaterThanOrEqual(4);
  });
  it('also comes from odd wishes', () => {
    for (const seed of SEEDS) {
      const maze = inventMaze(createRng(seed), { cols: 3, rows: 3, items: 4, loops: 6, branching: 1, isFacing: true });
      expect(new Set(maze.items).size).toBe(4);
      expect(wayTo(maze, { place: maze.start }).at(-1)).toBe(maze.goal);
    }
  });
});

describe('the solution', () => {
  it('leads the friend to the goal with everything collected, by hand', () => {
    for (const { maze } of everyMaze()) {
      const walk = { ...startWalk(maze), way: wayTo(maze, { place: maze.start }) };
      const news = play(maze, walk);
      expect(walk.place).toBe(maze.goal);
      expect(walk.taken.size).toBe(maze.items.length);
      expect(news.every(({ type }) => type === 'arrived')).toBe(true);
    }
  });
  it('and with orders', () => {
    for (const { maze } of everyMaze()) {
      const walk = { ...startWalk(maze), orders: ordersTo(maze, { place: maze.start }) };
      const news = play(maze, walk);
      expect(walk.place).toBe(maze.goal);
      expect(news.some(({ type }) => type === 'bumped')).toBe(false);
    }
  });
  it('is the shortest one, and goes on from everywhere', () => {
    for (const seed of SEEDS) {
      const [{ mazes: [maze] }] = roundsOf({}, 1, seed);
      const far = distances(maze, maze.goal);
      for (let place = 0; place < maze.ways.length; place++) {
        expect(wayTo(maze, { place })).toHaveLength(far.get(place)!);
        expect(ordersTo(maze, { place, heading: 0 }).filter((order) => order === 'forward')).toHaveLength(far.get(place)!);
      }
    }
  });
  it('waits in front of the gate until everything is there', () => {
    for (const seed of SEEDS) {
      const { mazes: [maze] } = roundsOf({}, 2, seed)[0];
      const [door] = exits(maze, maze.goal);
      const doorstep = beside(maze, maze.goal, door)!;
      expect(stepFrom(maze, doorstep, turn(door, 2), false)).toBeNull();
      expect(stepFrom(maze, doorstep, turn(door, 2), true)).toBe(maze.goal);
    }
  });
});

describe('a friend who is led', () => {
  it('comes to the goal when a finger goes along the way, also when it is far ahead', () => {
    for (const difficulty of LEVELS) {
      for (const seed of SEEDS) {
        const { mazes: [maze] } = roundsOf({}, difficulty, seed)[0];
        const walk = startWalk(maze);
        const way = wayTo(maze, { place: maze.start });
        for (const [i, place] of way.entries()) {
          if (i % 2 === 0 && i < way.length - 1 && !maze.items.includes(place)) continue;
          walk.finger = { x: (place % maze.cols) + 0.5, y: Math.floor(place / maze.cols) + 0.5 };
          for (let tick = 0; tick < 60; tick++) advance(maze, walk, STEP, 6);
        }
        expect(walk.place).toBe(maze.goal);
      }
    }
  });
  it('goes where a finger went that was much too quick, and gets everything that it has shown', () => {
    for (const difficulty of LEVELS) {
      for (const seed of SEEDS) {
        const { mazes: [maze] } = roundsOf({}, difficulty, seed)[0];
        const walk = startWalk(maze);
        const { goal } = maze;
        const way = [maze.start, ...wayTo(maze, { place: maze.start })];
        const lead = (place: number) => {
          walk.finger = { x: (place % maze.cols) + 0.5, y: Math.floor(place / maze.cols) + 0.5 };
          walk.trail = traceOn(maze, leadOf(maze, walk, walk.finger));
        };
        walk.trail = [maze.start];
        // To the goal, half of the way back, and to the goal again, before the friend has made one step.
        const half = way.slice(Math.floor(way.length / 2));
        for (const place of [...way, ...half.toReversed(), ...half]) lead(place);
        if (maze.items.length === 0) expect(walk.trail).toEqual(way);
        for (let tick = 0; tick < 60 * way.length && walk.place !== goal; tick++) advance(maze, walk, STEP, 6);
        expect(walk.place).toBe(goal);
        expect(walk.taken.size).toBe(maze.items.length);
      }
    }
  });
  it('never walks through walls and never walks to and fro for ever', () => {
    for (const { maze } of everyMaze()) {
      const rng = createRng(maze.start + 1);
      for (let i = 0; i < 6; i++) {
        const [from, to] = [rng.int(0, maze.ways.length - 1), rng.int(0, maze.ways.length - 1)];
        const heading = rng.pick(HEADINGS);
        for (const way of [walkTo(maze, from, to, false), follow(maze, from, { finger: { x: (to % maze.cols) + 0.4, y: Math.floor(to / maze.cols) + 0.7 }, isGateOpen: false, trail: [], missing: [] }), runAlong(maze, from, heading, false)]) {
          [from, ...way].reduce((a, b) => {
            expect(HEADINGS.some((heading) => stepFrom(maze, a, heading, false) === b)).toBe(true);
            return b;
          });
          expect(new Set(way).size).toBe(way.length);
        }
      }
      for (const place of inSight(maze, maze.start, true)) expect(walkTo(maze, maze.start, place, true).at(-1)).toBe(place);
    }
  });
  it('knows swipes, corners and dead ends', () => {
    expect([headingOf(30, 4, 20), headingOf(-30, 4, 20), headingOf(3, 24, 20), headingOf(3, -24, 20), headingOf(9, 9, 20)]).toEqual([1, 3, 2, 0, null]);
    // One corridor of six places in two rows, like a U that lies on its side.
    const u: Maze = { cols: 3, rows: 2, ways: [2, 10, 12, 2, 10, 9], start: 0, heading: 1, goal: 3, items: [] };
    expect(runAlong(u, 0, 1, true)).toEqual([1, 2, 5, 4, 3]);
    expect(cornersOf(u, [0, 1, 2, 5, 4, 3])).toEqual(['right', 'right']);
    expect(cornersOf(u, [3, 4, 5, 2, 1, 0])).toEqual(['left', 'left']);
    expect([isDeadEnd(u, 0), isDeadEnd(u, 3), isDeadEnd(u, 1)]).toEqual([true, false, false]);
    expect(ordersTo(u, { place: 0 })).toEqual(['forward', 'forward', 'right', 'forward', 'right', 'forward', 'forward']);
  });
  it('bumps when there is a wall, and forgets the other orders', () => {
    const u: Maze = { cols: 3, rows: 2, ways: [2, 10, 12, 2, 10, 9], start: 0, heading: 0, goal: 3, items: [1] };
    const walk = { ...startWalk(u), orders: ['forward' as const, 'right' as const] };
    expect(play(u, walk)).toEqual([{ type: 'bumped', heading: 0 }]);
    expect(isGateOpen(u, walk)).toBe(false);
  });
});

describe('a maze that is turned for an upright phone', () => {
  it('has the same ways, and left stays left', () => {
    for (const seed of SEEDS) {
      const [{ mazes: [maze] }] = roundsOf({}, 2, seed);
      const view = viewOf(maze, true);
      for (let place = 0; place < maze.ways.length; place++) {
        const { x, y } = view.at(place);
        expect(view.placeAt(x, y)).toBe(place);
        for (const heading of HEADINGS) {
          expect(view.headingFrom(view.heading(heading))).toBe(heading);
          expect(view.heading(turn(heading, 1))).toBe(turn(view.heading(heading), 1));
          const next = beside(maze, place, heading);
          if (next === null) continue;
          const [dx, dy] = [view.at(next).x - x, view.at(next).y - y];
          expect(headingOf(dx, dy, 1)).toBe(view.heading(heading));
        }
      }
      expect(view.placeAt(-1, 0)).toBeNull();
      expect(view.placeAt(maze.rows, 0)).toBeNull();
    }
  });
});

describe('the stage', () => {
  const STAGES = [[340, 380], [344, 420], [374, 520], [560, 250], [600, 296], [640, 310], [720, 540], [768, 760], [1010, 640], [1060, 600], [1500, 900]];
  it('shows every maze in full, with places that are big enough for a finger', () => {
    for (const [width, height] of STAGES) {
      for (const scale of [1, 1.4]) {
        for (const mode of ['see', 'turns', 'dark'] as Mode[]) {
          for (const difficulty of LEVELS) {
            for (const { mazes } of roundsOf({ mode }, difficulty, 5)) {
              const plan = planStage({ width, height, scale, mode, mazes, playing: null });
              const where = `${width} x ${height}, ${mode}, level ${difficulty}, scale ${scale}`;
              expect(plan.place, where).toBeGreaterThanOrEqual(leastPlace({ width, height, scale }));
              const { board, buttons, place, view } = plan;
              expect(board.width).toBeCloseTo((view.cols + 2 * RIM.side) * place);
              for (const box of [board, buttons].filter((box) => box !== null)) {
                expect(Math.min(box.x, box.y), where).toBeGreaterThanOrEqual(-0.01);
                expect(box.x + box.width, where).toBeLessThanOrEqual(width + 0.01);
                expect(box.y + box.height, where).toBeLessThanOrEqual(height + 0.01);
              }
              if (buttons) {
                expect(buttons.size).toBeGreaterThanOrEqual(64);
                expect(buttons.x >= board.x + board.width || buttons.y >= board.y + board.height, where).toBe(true);
              }
            }
          }
        }
      }
    }
  });
  it('keeps the maze that is being played when a tablet is turned', () => {
    const [{ mazes }] = roundsOf({}, 3, 2).slice(-1);
    const before = planStage({ width: 1010, height: 640, scale: 1, mode: 'see', mazes, playing: null });
    const after = planStage({ width: 380, height: 560, scale: 1, mode: 'see', mazes, playing: before.index });
    expect(before.isTurned).toBe(false);
    expect([after.index, after.isTurned]).toEqual([before.index, true]);
  });
});

describe('the sentence of the friend', () => {
  it('speaks of collecting exactly where the gate waits for it', () => {
    for (const mode of ['see', 'turns', 'dark'] as const) {
      const config = zMazeConfig.parse({ mode, levels: { 1: { items: 0 }, 2: { items: 2 } } });
      expect(logic.instructions!(config, 1).en).not.toMatch(/collect/i);
      expect(logic.instructions!(config, 2).en).toMatch(/collect/i);
    }
  });
});
