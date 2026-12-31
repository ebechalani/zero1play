import { neighbours, straightSides, type Grid } from './shapes.ts';

/** The piece that is easiest to place now: a corner, or one whose neighbours lie there already. */
export function nextPiece(free: readonly number[], placed: readonly number[], grid: Grid): number | null {
  const ease = (piece: number) => straightSides(piece, grid) + 2 * neighbours(piece, grid).filter((other) => placed.includes(other)).length;
  return free.reduce<number | null>((best, piece) => (best === null || ease(piece) > ease(best) ? piece : best), null);
}
