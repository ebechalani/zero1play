// How big everything is, and where the pieces wait. Numbers only, so that a test can try every stage.
// A unit is the way from one place to the next.
import type { Size } from '@zero1/engine-sdk';
import { arrangeTable } from '../kit/match/layout.ts';
import type { Board, BoardName } from './board.ts';

/** Where the pieces wait: left and right of the board, above and below it, or on the plates with the names. */
export type Racks = 'beside' | 'ends' | 'plates';

/** The wood around the places, and how big a piece is. */
export const LOOKS: Record<BoardName, { rim: number; piece: number }> = {
  three: { rim: 0.5, piece: 0.62 },
  six: { rim: 0.56, piece: 0.76 },
  nine: { rim: 0.55, piece: 0.86 },
};
/** How thick the wood looks from the front. */
export const LIP = 0.1;
/** Between the board and the pieces that wait. */
const GAP = 0.14;

export const widthOf = (board: Board) => board.span + 2 * LOOKS[board.name].rim;
/** A place for a waiting piece, and the whole rack across. */
export const slotOf = (board: Board) => Math.min(LOOKS[board.name].piece, (widthOf(board) - 0.3) / board.men);
export const rackOf = (board: Board) => slotOf(board) + 0.16;

export function unitsOf(board: Board, racks: Racks): Size {
  const [width, more] = [widthOf(board), 2 * (rackOf(board) + GAP)];
  return { width: width + (racks === 'beside' ? more : 0), height: width + LIP + (racks === 'ends' ? more : 0) };
}

/** Pixels of a unit. Zero when the table would not put the players where these racks are. */
export function unitFor(stage: Size, board: Board, racks: Racks): number {
  const units = unitsOf(board, racks);
  const table = arrangeTable(stage, units.width / units.height);
  if ((racks === 'beside' && table.mode === 'stacked') || (racks === 'ends' && table.mode === 'sides')) return 0;
  return table.board.width / units.width;
}

/** With places closer than this, the board gets the room of the racks. */
const TIGHT = 52;
/** And also when it can be so much bigger without them. */
const MUCH = 1.32;
export function chooseRacks(stage: Size, board: Board): Racks {
  const [beside, ends, plates] = (['beside', 'ends', 'plates'] as const).map((racks) => unitFor(stage, board, racks)) as [number, number, number];
  const best = Math.max(beside, ends);
  if (plates > best * (best < TIGHT ? 1.08 : MUCH)) return 'plates';
  return beside >= ends ? 'beside' : 'ends';
}
