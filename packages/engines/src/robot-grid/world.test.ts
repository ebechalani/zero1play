import { createRng } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { robotGrid, zRobotConfig, type RobotRound } from './logic.ts';
import { countBlocks, flatten, inventMap, runProgram, solve, solveWithRepeats, type Control } from './world.ts';

/** The rounds of one game, as the player plans them. */
const game = (config: object, seed: number, difficulty: 1 | 2 | 3) =>
  robotGrid.plan(zRobotConfig.parse(config), { rng: createRng(seed), rules: {}, difficulty, resource: () => undefined } as never) as RobotRound[];
const seeds = Array.from({ length: 40 }, (_, i) => i + 1);

describe('maps that are about repeating', () => {
  const LOOPS = { levels: { 1: { control: 'arrows', repeat: true, cols: 5, rows: 4, walls: 2 }, 2: { control: 'arrows', repeat: true, cols: 6, rows: 5, walls: 4 } } };

  it.each([1, 2, 3] as const)('mix rings with several beads and at most one corridor in nearly every game of level %i', (level) => {
    const bodies = ({ solution }: RobotRound) => solution.map((block) => (block.type === 'repeat' ? block.body.length : 0));
    const mixed = seeds
      .map((seed) => game(LOOPS, seed, level).map(bodies))
      .filter((rounds) => rounds.some((body) => Math.max(...body) > 1) && rounds.filter((body) => body.join() === '1').length <= 1);
    expect(mixed.length / seeds.length).toBeGreaterThan(0.95);
  });

  it.each([1, 2, 3] as const)('begin with a ring that waits for its beads on level %i', (level) => {
    for (const seed of seeds) {
      const [first, ...others] = game(LOOPS, seed, level);
      const ring = first.starter.length - 1;
      expect(first.starter[ring]).toEqual({ type: 'repeat', times: 2, body: [] });
      expect(first.starter.slice(0, ring)).toEqual(first.solution.slice(0, ring));
      expect(first.solution[ring].type).toBe('repeat');
      expect(others.every(({ starter }) => starter.length === 0)).toBe(true);
    }
  });

  it.each([1, 2, 3] as const)('can be done without rings at first, but not any more at the end of level %i', (level) => {
    for (const seed of seeds) {
      const rounds = game(LOOPS, seed, level);
      rounds.forEach(({ map, control, solution, maxBlocks }, round) => {
        const steps = solve(map, control)!.length;
        expect(maxBlocks).toBeGreaterThanOrEqual(countBlocks(solution));
        expect(maxBlocks >= steps, `seed ${seed}, round ${round + 1}`).toBe(round < rounds.length / 2);
      });
    }
  });

  it('are worth a ring, and have as many rocks as wanted', () => {
    for (const seed of seeds) {
      const wish = { cols: 6, rows: 5, walls: 6, items: 0, control: 'turns', repeating: true } as const;
      const map = inventMap(createRng(seed), wish);
      expect(map.walls).toHaveLength(wish.walls);
      expect(countBlocks(solveWithRepeats(map, 'turns')!)).toBeLessThan(solve(map, 'turns')!.length);
    }
  });
});

it('no program comes twice in a game, and the easiest comes first', () => {
  for (const seed of seeds) {
    for (const level of [1, 2, 3] as const) {
      const rounds = game({}, seed, level).map(({ solution }) => ({ program: JSON.stringify(solution), length: countBlocks(solution) }));
      expect(new Set(rounds.map(({ program }) => program)).size, `level ${level}, seed ${seed}`).toBe(rounds.length);
      expect(rounds).toEqual(rounds.toSorted((a, b) => a.length - b.length));
    }
  }
});

it('a program with repeats is a shortest way, apart from one turn after the arrival', () => {
  for (const seed of seeds) {
    const control: Control = seed % 2 ? 'arrows' : 'turns';
    const map = inventMap(createRng(seed), { cols: 6, rows: 5, walls: 6, items: 2, control, repeating: false });
    const program = solveWithRepeats(map, control)!;
    expect(runProgram(map, program).success).toBe(true);
    expect(flatten(program).length - solve(map, control)!.length).toBeLessThanOrEqual(control === 'turns' ? 1 : 0);
  }
});
