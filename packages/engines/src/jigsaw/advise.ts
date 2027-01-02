import { serve } from './layout.ts';
import { neighbours, straightSides, type Grid } from './shapes.ts';

/** The piece that is easiest to place now: a corner, or one whose neighbours lie there already. */
export function nextPiece(free: readonly number[], placed: readonly number[], grid: Grid): number | null {
  const ease = (piece: number) => straightSides(piece, grid) + 2 * neighbours(piece, grid).filter((other) => placed.includes(other)).length;
  return free.reduce<number | null>((best, piece) => (best === null || ease(piece) > ease(best) ? piece : best), null);
}

/** The order in which the rest of the picture is put together for everybody to see: always the easiest piece on the table. */
export function wayToEnd(order: readonly number[], served: number, placed: readonly number[], grid: Grid): number[] {
  const way = [...placed];
  while (way.length < order.length) {
    const free = serve(order, served, way).table.filter((piece): piece is number => piece !== null);
    way.push(nextPiece(free, way, grid)!);
  }
  return way.slice(placed.length);
}
