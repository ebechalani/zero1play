// The shape of a rope between two things. All numbers are pixels.
import { centreOf, clamp, type Box } from '../drag/geometry.ts';
import type { Point } from '../drag/machine.ts';
import type { Grid } from '../layout/fitGrid.ts';

/** Where a rope is tied, and the direction in which it leaves. Both are zero for an end that hangs in a hand. */
export interface Knot extends Point {
  dx: number;
  dy: number;
}

/** The middle of the side of a box that faces a point. */
export function knotOn(box: Box, towards: Point): Knot {
  const { x, y } = centreOf(box);
  const [dx, dy] = [towards.x - x, towards.y - y];
  if (Math.abs(dx) * box.height > Math.abs(dy) * box.width) {
    const side = Math.sign(dx);
    return { x: x + (side * box.width) / 2, y, dx: side, dy: 0 };
  }
  const side = Math.sign(dy) || 1;
  return { x, y: y + (side * box.height) / 2, dx: 0, dy: side };
}

/** One of two columns: how many pieces, and the width of a piece divided by its height. */
export interface Column {
  count: number;
  aspect: number;
}

/** Ropes need at least this share of the width, or nobody can see where they go. */
const ROPE_ROOM = 0.26;

/** Two columns side by side, with rows of the same height and room for ropes between them. */
export function planColumns(width: number, height: number, columns: readonly [Column, Column], tallest: number) {
  const rows = Math.max(...columns.map(({ count }) => count));
  const gap = Math.round(clamp((height / rows) * 0.14, 6, 32));
  const aspects = columns[0].aspect + columns[1].aspect;
  const row = Math.floor(Math.min(tallest, (height - gap * (rows - 1)) / rows, (width * (1 - ROPE_ROOM)) / aspects));
  const grid = ({ count, aspect }: Column): Grid => ({ cols: 1, rows: count, width: Math.floor(row * aspect), height: row, gap });
  return {
    columns: columns.map(grid) as [Grid, Grid],
    // Longer ropes than this only make the way longer.
    between: Math.floor(Math.min(width - row * aspects, Math.max(width * ROPE_ROOM, row * 2))),
  };
}

/** A soft curve from knot to knot that hangs through a little, as path data. `sag` 0 is a tight rope, 1 a relaxed one. */
export function ropePath(from: Knot, to: Knot, sag = 1): string {
  const way = Math.hypot(to.x - from.x, to.y - from.y);
  // Between knots that are far above each other, a longer reach would bend the curve back.
  const reach = Math.min(way * 0.4, Math.abs(to.x - from.x) * 0.45);
  const hang = Math.min(way * 0.13, 56) * sag;
  const points = [
    [from.x, from.y],
    [from.x + from.dx * reach, from.y + from.dy * reach + hang],
    [to.x + to.dx * reach, to.y + to.dy * reach + hang],
    [to.x, to.y],
  ].map((point) => point.map((value) => value.toFixed(1)).join(' '));
  return `M${points[0]} C${points.slice(1).join(', ')}`;
}
