// Invents puzzles. All of them can be solved by simple thinking, so none has two solutions.
import type { Rng } from '@zero1/core';
import { boardOf, calculate, isThinkable, possibleSigns, type Cage, type Operation, type Puzzle } from './think.ts';

/**
 * `few`: every gap can be filled at once, in any order. `some`: there is always a square where only one sign
 * fits. `many`: sometimes one has to ask where in a row a sign can be.
 */
export type Gaps = 'few' | 'some' | 'many';
export type Operations = 'plus' | 'plus-minus' | 'all';

/** What a puzzle should be like. `open` is the number of gaps. */
export interface Wish {
  size: number;
  gaps: Gaps;
  open: number;
  /** The signs of the cages. Null: a sudoku with blocks. */
  operations: Operations | null;
}

const openIn = ({ given }: Puzzle) => given.filter((sign) => !sign).length;
const isSingle = (set: number) => set !== 0 && (set & (set - 1)) === 0;

/** A board that is full and right. */
function fill(rng: Rng, size: number, hasBlocks: boolean): number[] {
  const empty: Puzzle = { size, given: [], solution: [], cages: hasBlocks ? [] : [{ cells: [], operation: 'plus', total: 0 }] };
  const { peers } = boardOf(empty);
  const cells = Array.from({ length: size * size }, () => 0);
  const signs = Array.from({ length: size }, (_, i) => i + 1);
  const go = (): boolean => {
    let next = -1;
    let choices = signs;
    for (let cell = 0; cell < cells.length; cell++) {
      if (cells[cell]) continue;
      const free = signs.filter((sign) => !peers[cell].some((peer) => cells[peer] === sign));
      if (next < 0 || free.length < choices.length) [next, choices] = [cell, free];
    }
    if (next < 0) return true;
    for (const sign of rng.shuffle(choices)) {
      cells[next] = sign;
      if (go()) return true;
    }
    cells[next] = 0;
    return false;
  };
  go();
  return cells;
}

/** Takes one sign after the other away, as long as the puzzle stays easy enough. */
function carve(rng: Rng, { size, gaps, open }: Wish): Puzzle {
  const solution = fill(rng, size, true);
  const given = [...solution];
  const puzzle: Puzzle = { size, given, solution, cages: [] };
  const isEasy = () => (gaps === 'few' ? possibleSigns(puzzle, given).every((set, cell) => given[cell] || isSingle(set)) : isThinkable(puzzle, gaps === 'many'));
  let left = open;
  for (const cell of rng.shuffle(given.map((_, i) => i))) {
    if (left === 0) break;
    given[cell] = 0;
    if (isEasy()) left -= 1;
    else given[cell] = solution[cell];
  }
  return puzzle;
}

/** Ties the gaps together, two or three at a time. Whoever stays alone is given. */
function tie(rng: Rng, size: number, given: number[], solution: number[], operations: Operations): Cage[] {
  const isFree = given.map((sign) => sign === 0);
  const around = (cell: number) =>
    [cell % size > 0 ? cell - 1 : -1, cell % size < size - 1 ? cell + 1 : -1, cell - size, cell + size].filter((next) => isFree[next]);
  const cages: Cage[] = [];
  // Corners first: they have the fewest neighbours.
  const cells = rng.shuffle(given.map((_, i) => i).filter((cell) => isFree[cell]));
  for (const first of cells) {
    if (!isFree[first]) continue;
    isFree[first] = false;
    const group = [first];
    const wanted = size > 3 && rng.next() < 0.35 ? 3 : 2;
    while (group.length < wanted) {
      const next = group.flatMap(around);
      if (next.length === 0) break;
      // A neighbour that would be alone otherwise comes first.
      const lonely = next.filter((cell) => around(cell).length === 0);
      const chosen = rng.pick(lonely.length > 0 ? lonely : next);
      isFree[chosen] = false;
      group.push(chosen);
    }
    if (group.length === 1) {
      given[first] = solution[first];
      continue;
    }
    group.sort((a, b) => a - b);
    const numbers = group.map((cell) => solution[cell]);
    const possible: Operation[] = ['plus', ...(operations !== 'plus' && group.length === 2 ? (['minus'] as const) : []), ...(operations === 'all' ? (['times'] as const) : [])];
    const operation = rng.pick(possible);
    cages.push({ cells: group, operation, total: calculate(operation, numbers) });
  }
  return cages;
}

/** Cages around the gaps. Tries until simple thinking is enough, and gives one more number now and then. */
function cage(rng: Rng, { size, open, operations }: Wish): Puzzle {
  for (let tries = 0; ; tries++) {
    const solution = fill(rng, size, false);
    const help = Math.floor(tries / 40);
    const shown = new Set(rng.sample(solution.map((_, i) => i), Math.min(size * size - 2, size * size - open + help)));
    const given = solution.map((sign, cell) => (shown.has(cell) ? sign : 0));
    const cages = tie(rng, size, given, solution, operations!);
    const puzzle: Puzzle = { size, given, solution, cages };
    if (cages.length > 0 && openIn(puzzle) >= open - 1 - help && isThinkable(puzzle, true)) return puzzle;
  }
}

/** One puzzle. The same dice give the same one. */
export function makePuzzle(rng: Rng, wish: Wish): Puzzle {
  if (wish.operations) return cage(rng, wish);
  let best = carve(rng, wish);
  for (let tries = 0; tries < 12 && openIn(best) < wish.open; tries++) {
    const next = carve(rng, wish);
    if (openIn(next) > openIn(best)) best = next;
  }
  return best;
}
