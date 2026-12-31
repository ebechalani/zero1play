import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { sudoku, type SudokuConfig, type SudokuRound } from './logic.ts';
import { makePuzzle, type Wish } from './make.ts';
import { boardOf, clashes, isThinkable, nextStep, possibleSigns, type Puzzle } from './think.ts';

const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const config = (values: object) => sudoku.schema.parse({ signs: 'numbers', ...values }) as SudokuConfig;
const plan = (values: object, level: Difficulty, seed: number, rules = {}): SudokuRound[] => sudoku.plan(config(values), context(level, seed, rules));
const seeds = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

/** Counts solutions in the plainest possible way and shares nothing with the game, so that a mistake there shows. */
function countSolutions({ size, given, cages }: Puzzle, limit = 2): number {
  const cells = [...given];
  const width = size === 9 || size === 6 ? 3 : 2;
  const height = size === 9 ? 3 : 2;
  const block = (cell: number) => Math.floor(Math.floor(cell / size) / height) * 10 + Math.floor((cell % size) / width);
  const peers = cells.map((_, a) =>
    cells.map((__, b) => b).filter((b) => b !== a && (a % size === b % size || Math.floor(a / size) === Math.floor(b / size) || (cages.length === 0 && block(a) === block(b)))),
  );
  const fits = (cell: number, sign: number) => {
    if (peers[cell].some((peer) => cells[peer] === sign)) return false;
    const cage = cages.find((one) => one.cells.includes(cell));
    if (!cage) return true;
    const numbers = cage.cells.map((one) => (one === cell ? sign : cells[one]));
    if (numbers.includes(0)) return true;
    const sorted = [...numbers].sort((a, b) => b - a);
    const made = { plus: numbers.reduce((a, b) => a + b), times: numbers.reduce((a, b) => a * b), minus: sorted[0] - sorted[1] }[cage.operation];
    return made === cage.total;
  };
  let found = 0;
  const go = () => {
    let best = -1;
    let options: number[] = [];
    for (let cell = 0; cell < cells.length; cell++) {
      if (cells[cell]) continue;
      const free = Array.from({ length: size }, (_, i) => i + 1).filter((sign) => fits(cell, sign));
      if (best < 0 || free.length < options.length) [best, options] = [cell, free];
    }
    if (best < 0) return void (found += 1);
    for (const sign of options) {
      cells[best] = sign;
      go();
      if (found >= limit) break;
    }
    cells[best] = 0;
  };
  go();
  return found;
}

function expectRight(puzzle: Puzzle) {
  const { size, given, solution, cages } = puzzle;
  expect(given).toHaveLength(size * size);
  for (const { cells } of boardOf(puzzle).units) expect(cells.map((cell) => solution[cell]).sort()).toEqual(Array.from({ length: size }, (_, i) => i + 1));
  given.forEach((sign, cell) => sign && expect(sign).toBe(solution[cell]));
  expect(countSolutions(puzzle)).toBe(1);
  if (cages.length > 0) {
    // Every gap lies in one cage, and no number that is given.
    expect(cages.flatMap(({ cells }) => cells).sort((a, b) => a - b)).toEqual(given.flatMap((sign, cell) => (sign ? [] : [cell])));
    for (const { cells, operation } of cages) {
      expect(cells.length).toBeGreaterThanOrEqual(2);
      expect(cells.length).toBeLessThanOrEqual(operation === 'minus' ? 2 : 3);
      for (const cell of cells) expect(cells.some((other) => [1, size].includes(Math.abs(cell - other)))).toBe(true);
    }
  }
}

describe('puzzles', () => {
  const COUNTS: Record<Difficulty, number> = { 1: 150, 2: 150, 3: 70 };
  it.each([1, 2, 3] as const)('have exactly one solution at level %i, with blocks and with cages', (level) => {
    for (const cages of [false, true]) {
      for (const seed of seeds(COUNTS[level])) {
        for (const { puzzle, smaller } of plan({ cages }, level, seed)) {
          expectRight(puzzle);
          if (smaller) expectRight(smaller);
        }
      }
    }
  });
  it('have as many gaps as the level says, and more from round to round', () => {
    const open = (round: SudokuRound) => round.puzzle.given.filter((sign) => !sign).length;
    for (const seed of seeds(60)) {
      expect(plan({}, 1, seed).map(open)).toEqual([4, 5, 5, 6]);
      expect(plan({}, 2, seed).map(open)).toEqual([9, 10, 16, 19]);
      expect(plan({}, 3, seed).map(open)).toEqual([21, 24, 46]);
      expect(plan({}, 1, seed).map(({ puzzle }) => puzzle.size)).toEqual([4, 4, 4, 4]);
      expect(plan({}, 2, seed).map(({ puzzle }) => puzzle.size)).toEqual([4, 4, 6, 6]);
      expect(plan({}, 3, seed).map(({ puzzle }) => puzzle.size)).toEqual([6, 6, 9]);
      expect(plan({ cages: true }, 1, seed).every(({ puzzle }) => puzzle.size === 3 && puzzle.cages.length >= 2)).toBe(true);
      expect(plan({ cages: true }, 2, seed).every(({ puzzle }) => puzzle.size === 4 && puzzle.cages.every(({ operation }) => operation === 'plus'))).toBe(true);
      expect(plan({ cages: true }, 3, seed).map(({ puzzle }) => puzzle.size)).toEqual([4, 4, 5]);
    }
  });
  it('need no guessing: every gap at once at level 1, one after the other at level 2', () => {
    for (const seed of seeds(80)) {
      for (const { puzzle } of plan({}, 1, seed)) {
        possibleSigns(puzzle, puzzle.given).forEach((set, cell) => !puzzle.given[cell] && expect(set).toBe(1 << (puzzle.solution[cell] - 1)));
      }
      for (const { puzzle } of plan({}, 2, seed)) expect(isThinkable(puzzle, false)).toBe(true);
      for (const { puzzle, smaller } of plan({}, 3, seed)) for (const one of [puzzle, smaller!]) if (one) expect(isThinkable(one, true)).toBe(true);
    }
  });
  it('come in no time', () => {
    const wishes: Wish[] = [
      { size: 9, gaps: 'many', open: 48, operations: null },
      { size: 9, gaps: 'few', open: 30, operations: null },
      { size: 6, gaps: 'many', open: 24, operations: null },
      { size: 5, gaps: 'some', open: 22, operations: 'all' },
      { size: 5, gaps: 'some', open: 19, operations: 'plus' },
    ];
    for (const wish of wishes) {
      const start = performance.now();
      for (const seed of seeds(60)) makePuzzle(createRng(seed), wish);
      expect((performance.now() - start) / 60, JSON.stringify(wish)).toBeLessThan(50);
    }
  });
  it('exist for all settings that a teacher can combine', () => {
    for (const board of ['4', '4-6', '6', '6-9', '9']) {
      for (const gaps of ['few', 'some', 'many']) {
        for (const { puzzle } of plan({ levels: { 1: { board, gaps, rounds: 6 } } }, 1, 5)) expectRight(puzzle);
      }
    }
    for (const cageBoard of ['3', '3-4', '4', '4-5', '5']) {
      for (const operations of ['plus', 'plus-minus', 'all']) {
        for (const { puzzle } of plan({ cages: true, levels: { 1: { cageBoard, operations, rounds: 6 } } }, 1, 5)) expectRight(puzzle);
      }
    }
  });
  it('have at most six rows with shapes', () => {
    expect(plan({ signs: 'shapes' }, 3, 1).every(({ puzzle, smaller }) => puzzle.size === 6 && smaller === null)).toBe(true);
  });
});

describe('help', () => {
  it('always finds the next square, up to the end, and is always right', () => {
    for (const cages of [false, true]) {
      for (const level of [1, 2, 3] as const) {
        for (const seed of seeds(25)) {
          for (const { puzzle } of plan({ cages }, level, seed)) {
            const cells = [...puzzle.given];
            while (cells.includes(0)) {
              const step = nextStep(puzzle, cells)!;
              expect(step).not.toBeNull();
              expect(step.sign).toBe(puzzle.solution[step.cell]);
              expect(step.units.every(({ cells }) => cells.includes(step.cell))).toBe(true);
              expect(clashes(puzzle, cells, step.cell, step.sign)).toEqual({ twins: [], cage: null });
              cells[step.cell] = step.sign;
            }
          }
        }
      }
    }
  });
  it('names the row that has only one gap', () => {
    const solution = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
    const puzzle: Puzzle = { size: 4, solution, given: solution.map((sign, cell) => ([2, 9].includes(cell) ? 0 : sign)), cages: [] };
    expect(nextStep(puzzle, puzzle.given)).toMatchObject({ cell: 2, sign: 3, why: 'one', units: [{ kind: 'row' }] });
  });
});

describe('what does not fit', () => {
  const puzzle: Puzzle = {
    size: 3, given: [1, 0, 0, 0, 0, 0, 0, 0, 0], solution: [1, 2, 3, 2, 3, 1, 3, 1, 2],
    cages: [{ cells: [1, 2], operation: 'minus', total: 1 }, { cells: [3, 6], operation: 'times', total: 6 }, { cells: [4, 5], operation: 'plus', total: 4 }, { cells: [7, 8], operation: 'plus', total: 3 }],
  };
  it('is the same sign in a row, a column or a block', () => {
    expect(clashes(puzzle, puzzle.given, 2, 1).twins).toEqual([0]);
    expect(clashes(puzzle, puzzle.given, 4, 1).twins).toEqual([]);
    const blocks: Puzzle = { size: 4, given: [1, ...Array<number>(15).fill(0)], solution: [], cages: [] };
    expect(clashes(blocks, blocks.given, 5, 1).twins).toEqual([0]);
    expect(clashes(blocks, blocks.given, 6, 1).twins).toEqual([]);
  });
  it('is a cage that comes out wrong, as soon as it is full', () => {
    expect(clashes(puzzle, puzzle.given, 4, 2).cage).toBeNull();
    const cells = [...puzzle.given];
    cells[4] = 2;
    expect(clashes(puzzle, cells, 5, 1).cage).toBe(puzzle.cages[2]);
    cells[4] = 3;
    expect(clashes(puzzle, cells, 5, 1).cage).toBeNull();
  });
});
