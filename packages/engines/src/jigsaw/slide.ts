// The rules of the sliding puzzle, without a screen. A board lists which tile lies on each place, row by
// row. Tiles count from 1, 0 is the empty place, and it belongs into the last corner.
import type { Rng } from '@zero1/core';

export type Board = readonly number[];

export const solvedBoard = (cols: number, rows: number): number[] => Array.from({ length: cols * rows }, (_, i) => (i + 1) % (cols * rows));
export const isSolved = (board: Board) => board.every((tile, place) => tile === (place + 1) % board.length);

/** The places next to a place. */
function around(place: number, cols: number, length: number): number[] {
  const col = place % cols;
  return [col > 0 ? place - 1 : -1, col < cols - 1 ? place + 1 : -1, place - cols, place + cols].filter((other) => other >= 0 && other < length);
}

/** The tiles that can move now. */
export const movable = (board: Board, cols: number): number[] => around(board.indexOf(0), cols, board.length).map((place) => board[place]);

/** One tile changes places with the empty one. A tile that cannot move leaves everything as it is. */
export function move(board: Board, cols: number, tile: number): Board {
  if (!movable(board, cols).includes(tile)) return board;
  return board.map((other) => (other === tile ? 0 : other === 0 ? tile : other));
}

/** Everything that moves when somebody pushes this tile: itself, and those between it and the empty place in the same row or column. The first one goes first. */
export function pushed(board: Board, cols: number, tile: number): number[] {
  const [from, hole] = [board.indexOf(tile), board.indexOf(0)];
  const sameRow = Math.floor(from / cols) === Math.floor(hole / cols);
  if (tile === 0 || from < 0 || (!sameRow && from % cols !== hole % cols)) return [];
  const step = (sameRow ? 1 : cols) * Math.sign(from - hole);
  return Array.from({ length: Math.abs(from - hole) / Math.abs(step) }, (_, i) => board[hole + step * (i + 1)]);
}

/** How many steps all tiles are away from their places together. No solution can be shorter. */
export const distance = (board: Board, cols: number): number =>
  board.reduce((sum, tile, place) => {
    if (tile === 0) return sum;
    const home = tile - 1;
    return sum + Math.abs((home % cols) - (place % cols)) + Math.abs(Math.floor(home / cols) - Math.floor(place / cols));
  }, 0);

export interface Mixed {
  board: number[];
  /** The tiles to move, one after the other. */
  solution: number[];
}

const WALKS = 8;

/** Mixes by legal moves only, never back and forth, so the way back is a solution. Of a few tries the most mixed one is taken. */
export function mix(rng: Rng, cols: number, rows: number, moves: number): Mixed {
  let best: Mixed | null = null;
  for (let walk = 0; walk < WALKS || !best; walk++) {
    let board: Board = solvedBoard(cols, rows);
    const way: number[] = [];
    while (way.length < moves) {
      const tile = rng.pick(movable(board, cols).filter((one) => one !== way.at(-1)));
      board = move(board, cols, tile);
      way.push(tile);
    }
    // Small boards come back to their beginning when one walks in circles.
    if (!isSolved(board) && (!best || distance(board, cols) > distance(best.board, cols))) best = { board: [...board], solution: way.toReversed() };
  }
  return best;
}

/** The solution after somebody moved a tile: one step shorter, or one step longer because the tile has to go back. */
export const afterMove = (solution: readonly number[], tile: number): number[] => (solution[0] === tile ? solution.slice(1) : [tile, ...solution]);

const PATIENCE = 8000;
/** Somebody in a hurry walks towards the picture and does not look at every detour. First without any, then with more and more. */
const HURRIES = [1, 5, 10, 40];

/** The shortest solution, or null when it cannot be found quickly. In a `hurry` it is found sooner, but it can be longer. */
export function search(start: Board, cols: number, patience = PATIENCE, hurry = 1): number[] | null {
  interface Step {
    board: Board;
    tile: number;
    before: Step | null;
    cost: number;
  }
  /** Steps by the length that their solution has at least, the most promising ones first. */
  const waiting: Step[][] = [];
  let length = 0;
  const add = (step: Step) => {
    const promise = step.cost + hurry * distance(step.board, cols);
    (waiting[promise] ??= []).push(step);
    length = Math.min(length, promise);
  };
  const seen = new Set<string>();
  add({ board: start, tile: 0, before: null, cost: 0 });
  for (; length < waiting.length; length++) {
    for (let step = waiting[length]?.pop(); step; step = waiting[length]?.pop()) {
      const key = step.board.join();
      if (seen.has(key)) continue;
      seen.add(key);
      if (isSolved(step.board)) {
        const way: number[] = [];
        for (let one: Step = step; one.before; one = one.before) way.unshift(one.tile);
        return way;
      }
      if (seen.size > patience) return null;
      for (const tile of movable(step.board, cols)) {
        if (tile !== step.tile) add({ board: move(step.board, cols, tile), tile, before: step, cost: step.cost + 1 });
      }
    }
  }
  return null;
}

/** The best known way to the picture. `known` always leads there, and it is used when no shorter one is found. */
export function wayHome(board: Board, cols: number, known: readonly number[]): readonly number[] {
  for (const hurry of HURRIES) {
    const found = search(board, cols, PATIENCE, hurry);
    if (found) return found.length < known.length ? found : known;
  }
  return known;
}
