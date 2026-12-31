import { createRng } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { robotGrid, zRobotConfig, type RobotRound } from './logic.ts';
import { answersFor, closestAnswer, runWheel, type WheelTask } from './wheel.ts';
import { ahead, isFree, isInside, runProgram, same, solve, TURN_COMMANDS } from './world.ts';

const LEVELS = [1, 2, 3] as const;
const game = (config: object, seed: number, difficulty: 1 | 2 | 3, rules: object = {}) =>
  robotGrid.plan(zRobotConfig.parse(config), { rng: createRng(seed), rules, difficulty, resource: () => undefined } as never) as RobotRound[];
const seeds = Array.from({ length: 80 }, (_, i) => i + 1);
const every = (config: object, check: (round: RobotRound, about: string) => void) => {
  for (const seed of seeds) for (const level of LEVELS) game(config, seed, level).forEach((round, i) => check(round, `seed ${seed}, level ${level}, round ${i + 1}`));
};

describe.each(['read', 'read-turns'])('orders that are given (%s)', (mode) => {
  it('stay on the board, never meet a stone, and end on the one tile that counts', () => {
    every({ mode }, ({ map, solution }, about) => {
      const run = runProgram(map, solution);
      expect(run.steps.length, about).toBe(solution.length);
      expect(run.steps.some(({ bump }) => bump), about).toBe(false);
      expect(run.success, about).toBe(true);
      expect(same(run.steps.at(-1)!, map.goal), about).toBe(true);
      expect(same(map.start, map.goal), about).toBe(false);
      // No tile is used twice, so a touch always has one meaning.
      const tiles = [map.start, ...run.steps.filter(({ command }) => !command.startsWith('turn'))].map(({ x, y }) => `${x},${y}`);
      expect(new Set(tiles).size, about).toBe(tiles.length);
    });
  });
  it('after every turn the robot looks at a free tile, and the last order is a step', () => {
    every({ mode }, ({ map, solution }, about) => {
      for (const step of runProgram(map, solution).steps.filter(({ command }) => command.startsWith('turn'))) expect(isFree(map, ahead(step, step.dir)), about).toBe(true);
      expect(solution.at(-1)!.type.startsWith('turn'), about).toBe(false);
    });
  });
  it('grow from round to round and are never the same twice', () => {
    for (const seed of seeds) {
      for (const level of LEVELS) {
        const rounds = game({ mode }, seed, level);
        const lengths = rounds.map(({ solution }) => solution.length);
        expect(lengths).toEqual(lengths.toSorted((a, b) => a - b));
        expect(lengths.at(-1)).toBeGreaterThan(lengths[0]);
        expect(new Set(rounds.map(({ solution }) => JSON.stringify(solution))).size).toBe(rounds.length);
      }
    }
  });
  it('work on the smallest map with the longest row, and follow the wish of a teacher for rounds', () => {
    const small = { cols: 3, rows: 2, walls: 16, items: 3, orders: 14, rounds: 12 };
    for (const seed of seeds.slice(0, 15)) {
      const rounds = game({ mode, levels: { 1: small, 2: small, 3: small } }, seed, 3, { rounds: 7 });
      expect(rounds).toHaveLength(7);
      for (const { map, solution } of rounds) expect(runProgram(map, solution).success).toBe(true);
    }
  });
  it('lead over a map that a teacher drew, and whoever turns round looks at a tile', () => {
    // The robot looks away from the goal and stands at the upper shore.
    const maps = LEVELS.map((level) => ({ level, cols: 4, rows: 2, start: { x: 1, y: 0, dir: 'left' }, goal: { x: 3, y: 0 } }));
    for (const level of LEVELS) {
      const [{ map, solution }] = game({ mode, maps }, 1, level);
      const { steps, success } = runProgram(map, solution);
      expect(success).toBe(true);
      for (const step of steps) if (step.command.startsWith('turn')) expect(isInside(map, ahead(step, step.dir))).toBe(true);
    }
  });
});

describe('the wheel', () => {
  const taskOf = ({ map, maxBlocks, wheel }: RobotRound): WheelTask => ({ map, size: maxBlocks, orders: wheel!.orders, turning: wheel!.turning, given: wheel!.times });

  it('leads to the goal with the answer that is known', () => {
    every({ mode: 'loop' }, ({ map, wheel, maxBlocks }, about) => {
      expect(runWheel(map, wheel!.slots, wheel!.times).success, about).toBe(true);
      expect(wheel!.slots.length, about).toBe(maxBlocks);
    });
  });
  it('is needed: without repeating, the way does not fit into its places, and no place is too many', () => {
    every({ mode: 'loop' }, (round, about) => {
      const { map, control, maxBlocks, wheel } = round;
      expect(solve(map, control)!.length, about).toBeGreaterThan(maxBlocks);
      expect(answersFor({ ...taskOf(round), size: maxBlocks - 1 }).next().done, about).toBe(true);
      if (wheel!.turning === 'until') expect(answersFor({ ...taskOf(round), orders: TURN_COMMANDS }).next().done, `${about}: no stone needed`).toBe(true);
    });
  });
  it('stops with a number only where it stops, and never turns for ever', () => {
    const map = { cols: 4, rows: 2, start: { x: 0, y: 0, dir: 'right' as const }, goal: { x: 2, y: 0 }, walls: [], items: [] };
    expect(runWheel(map, ['go-right'], 2).success).toBe(true);
    expect(runWheel(map, ['go-right'], 3)).toMatchObject({ success: false, endless: false });
    expect(runWheel(map, ['go-right'], null)).toMatchObject({ success: true });
    expect(runWheel(map, ['turn-left'], null)).toMatchObject({ success: false, endless: true });
    expect(runWheel(map, [null, null], null).steps).toHaveLength(0);
  });
  it('looks for stones, and the shore is none', () => {
    const map = { cols: 3, rows: 2, start: { x: 0, y: 0, dir: 'right' as const }, goal: { x: 1, y: 1 }, walls: [{ x: 2, y: 0 }], items: [] };
    const { steps, success } = runWheel(map, ['stone-right', 'forward'], null);
    expect(success).toBe(true);
    expect(steps.map(({ acts }) => acts)).toEqual([false, true, true, true]);
    expect(runWheel({ ...map, walls: [] }, ['stone-right', 'forward'], null).steps.at(-1)).toMatchObject({ bump: true });
  });
  it('gives hints that keep what is right already', () => {
    for (const seed of seeds.slice(0, 25)) {
      for (const level of LEVELS) {
        for (const round of game({ mode: 'loop' }, seed, level)) {
          const { slots, times } = round.wheel!;
          expect(closestAnswer(taskOf(round), slots, times)).toEqual({ slots, times });
        }
      }
    }
  });
});

it('games that were saved before the new modes are planned as they always were', () => {
  const old = { mode: 'program', levels: { 1: { control: 'arrows', repeat: false, cols: 4, rows: 3, walls: 1, items: 0, rounds: 4 } } };
  expect(JSON.stringify(game(old, 3, 1).map(({ map, solution, maxBlocks }) => ({ map, solution, maxBlocks })))).toMatchInlineSnapshot(`"[{"map":{"cols":4,"rows":3,"start":{"x":2,"y":0,"dir":"left"},"goal":{"x":1,"y":1},"walls":[{"x":2,"y":2}],"items":[]},"solution":[{"type":"go-down"},{"type":"go-left"}],"maxBlocks":8},{"map":{"cols":4,"rows":3,"start":{"x":2,"y":2,"dir":"up"},"goal":{"x":3,"y":0},"walls":[{"x":1,"y":1}],"items":[]},"solution":[{"type":"go-up"},{"type":"go-up"},{"type":"go-right"}],"maxBlocks":8},{"map":{"cols":4,"rows":3,"start":{"x":2,"y":0,"dir":"right"},"goal":{"x":2,"y":2},"walls":[{"x":2,"y":1}],"items":[]},"solution":[{"type":"go-left"},{"type":"go-down"},{"type":"go-down"},{"type":"go-right"}],"maxBlocks":8},{"map":{"cols":4,"rows":3,"start":{"x":0,"y":1,"dir":"up"},"goal":{"x":3,"y":0},"walls":[{"x":0,"y":2}],"items":[]},"solution":[{"type":"go-up"},{"type":"go-right"},{"type":"go-right"},{"type":"go-right"}],"maxBlocks":8}]"`);
});
