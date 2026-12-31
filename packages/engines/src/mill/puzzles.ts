// Positions for paper: one more ring makes three in a line, and there is only one place for it.
import { createRng } from '@zero1/core';
import type { Board } from './board.ts';
import { EMPTY, type MillRules, type MillState } from './rules.ts';

export interface Puzzle {
  cells: string;
  /** Where the next ring belongs. */
  answer: number;
}

/** Pieces of both sides on the first puzzle and on the last one. */
const PIECES: Record<Board['name'], readonly [number, number]> = { three: [2, 3], six: [3, 5], nine: [4, 7] };
const TRIES = 4000;

/** Whether some line holds three pieces of the same side. */
const hasMill = ({ mills }: Board, cells: string) => mills.some((line) => cells[line[0]!] !== EMPTY && line.every((at) => cells[at] === cells[line[0]!]));

/** They are the same for the same seed, all different, and a little fuller from one to the next. */
export function puzzlesFor({ board, moves }: MillRules, seed: number, count: number): Puzzle[] {
  const rng = createRng(seed);
  const found = new Map<string, Puzzle>();
  const [few, many] = PIECES[board.name];
  for (let i = 0; i < TRIES && found.size < count; i++) {
    const each = Math.round(few + ((many - few) * found.size) / Math.max(1, count - 1));
    const spots = rng.sample(board.places.map((_, at) => at), Math.min(2 * each, board.places.length - 1));
    const cells = [...EMPTY.repeat(board.places.length)];
    spots.forEach((at, order) => (cells[at] = String(order % 2)));
    const position = cells.join('');
    if (hasMill(board, position) || found.has(position)) continue;
    const state: MillState = { cells: position, turn: 0, hand: [1, 1], isMill: false, quiet: 0 };
    const places = moves(state).flatMap((move) => ('to' in move && hasMill(board, position.slice(0, move.to) + '0' + position.slice(move.to + 1)) ? [move.to] : []));
    if (places.length === 1) found.set(position, { cells: position, answer: places[0]! });
  }
  return [...found.values()];
}
