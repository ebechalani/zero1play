// How a picture is cut into pieces with knobs. The same seed always cuts the same way.
import { createRng } from '@zero1/core';

export interface Grid {
  cols: number;
  rows: number;
}

/** The line between two pieces. */
interface Seam {
  /** Which of the two has the knob: 1 for the one above or on the left. */
  side: 1 | -1;
  /** How far the knob is from the middle, and how big it is. */
  shift: number;
  size: number;
}

export interface Cut extends Grid {
  /** Between a piece and its right neighbour, by the number of the left one. */
  right: Seam[];
  /** Between a piece and the one below, by the number of the upper one. */
  below: Seam[];
}

/** How far a knob stands out, measured by the shorter side of a piece. */
export const KNOB = 0.225;

/** Straight, knob or hole on each of the four sides, clockwise from the top. */
export function sidesOf({ cols, rows, right, below }: Cut, piece: number): string {
  const [col, row] = [piece % cols, Math.floor(piece / cols)];
  return [row > 0 ? -below[piece - cols].side : 0, col < cols - 1 ? right[piece].side : 0, row < rows - 1 ? below[piece].side : 0, col > 0 ? -right[piece - 1].side : 0].join();
}

/** No two pieces have knobs on the same sides: also in a blue sky, the shape tells where a piece belongs. */
export function cutPicture(seed: number, { cols, rows }: Grid): Cut {
  const rng = createRng(seed);
  const count = cols * rows;
  const seam = (): Seam => ({ side: rng.next() < 0.5 ? 1 : -1, shift: (rng.next() - 0.5) * 0.14, size: 0.94 + rng.next() * 0.14 });
  const seams = () => Array.from({ length: count }, seam);
  for (;;) {
    const cut: Cut = { cols, rows, right: seams(), below: seams() };
    if (new Set(Array.from({ length: count }, (_, piece) => sidesOf(cut, piece))).size === count) return cut;
  }
}

type Point = readonly [along: number, out: number];

/** A seam as a chain of curves: a start, and then three points for each curve. `length` and all points are measured by the shorter side of a piece. */
function curve({ side, shift, size }: Seam, length: number): Point[] {
  const middle = length / 2 + shift;
  /** One half, from the edge to the top of the knob. The other half is its mirror image. */
  const half: Point[] = [
    [middle - 0.27, 0.012],
    [middle - 0.07 * size, -0.04],
    [middle - 0.092 * size, 0.04],
    [middle - 0.104 * size, 0.08],
    [middle - 0.152 * size, 0.076],
    [middle - 0.147 * size, 0.135],
    [middle - 0.142 * size, 0.186],
    [middle - 0.08 * size, 0.207 * size],
    [middle, 0.207 * size],
  ];
  const mirrored = half.slice(0, -1).toReversed().map(([along, out]): Point => [2 * middle - along, out]);
  return [[0, 0] as Point, ...half, ...mirrored, [length, 0] as Point].map(([along, out]): Point => [along, out * side]);
}

const round = (value: number) => Math.round(value * 100) / 100;

/** The outline of a piece as the `d` of a path, seen from the upper left corner of its place. */
export function outline(cut: Cut, piece: number, width: number, height: number): string {
  const { cols, rows, right, below } = cut;
  const [col, row] = [piece % cols, Math.floor(piece / cols)];
  const unit = Math.min(width, height);
  const across = (seam: Seam, y: number) => curve(seam, width / unit).map(([along, out]): Point => [along * unit, y + out * unit]);
  const down = (seam: Seam, x: number) => curve(seam, height / unit).map(([along, out]): Point => [x + out * unit, along * unit]);
  const line = (points: readonly Point[]) => `C${points.slice(1).map(([x, y]) => `${round(x)} ${round(y)}`).join(' ')}`;
  return [
    'M0 0',
    row > 0 ? line(across(below[piece - cols], 0)) : `L${round(width)} 0`,
    col < cols - 1 ? line(down(right[piece], width)) : `L${round(width)} ${round(height)}`,
    row < rows - 1 ? line(across(below[piece], height).toReversed()) : `L0 ${round(height)}`,
    col > 0 ? line(down(right[piece - 1], 0).toReversed()) : 'L0 0',
    'Z',
  ].join('');
}

/** A tile with soft corners, for the sliding puzzle. */
export function tileOutline(width: number, height: number): string {
  const r = round(Math.min(width, height) * 0.13);
  const [w, h] = [round(width), round(height)];
  return `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
}

/** The pieces beside a piece. */
export function neighbours(piece: number, { cols, rows }: Grid): number[] {
  const [col, row] = [piece % cols, Math.floor(piece / cols)];
  return [
    ...(col > 0 ? [piece - 1] : []), ...(col < cols - 1 ? [piece + 1] : []),
    ...(row > 0 ? [piece - cols] : []), ...(row < rows - 1 ? [piece + cols] : []),
  ];
}
/** How many sides of a piece are straight: two for a corner. */
export const straightSides = (piece: number, grid: Grid) => 4 - neighbours(piece, grid).length;
