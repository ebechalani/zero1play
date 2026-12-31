// A beach of six-sided stones. They stand on their tips, and every second row is moved by half a stone.
// On an upright phone the whole beach is turned over its diagonal: the same stones stay neighbours.

export interface Beach {
  cols: number;
  rows: number;
}
export interface Point {
  x: number;
  y: number;
}

const HALF = Math.sqrt(3) / 2;
/** From tip to tip, when the distance between two flat sides is 1. */
export const TIP = 1 / HALF;

export const stonesOf = ({ cols, rows }: Beach) => Array.from({ length: cols * rows }, (_, stone) => stone);

/** Cube coordinates. The third one is what is missing to zero, so nobody has to store it. */
function cube(stone: number, cols: number): [q: number, r: number] {
  const row = Math.floor(stone / cols);
  return [(stone % cols) - (row - (row & 1)) / 2, row];
}

/** Steps from one stone to another, always over neighbours. */
export function stepsBetween(one: number, other: number, cols: number): number {
  const [a, b] = [cube(one, cols), cube(other, cols)];
  const [q, r] = [a[0] - b[0], a[1] - b[1]];
  return (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
}

export const neighboursOf = (stone: number, beach: Beach) => stonesOf(beach).filter((other) => stepsBetween(stone, other, beach.cols) === 1);

/** The longest walk on this beach. */
export function longestWalk(beach: Beach): number {
  const stones = stonesOf(beach);
  return Math.max(...stones.flatMap((one) => stones.map((other) => stepsBetween(one, other, beach.cols))));
}

/** The middle of a stone, in widths of a stone. `turned` lays the rows upright. */
export function middleOf(stone: number, { cols }: Beach, turned: boolean): Point {
  const row = Math.floor(stone / cols);
  const [along, across] = [(stone % cols) + 0.5 + (row & 1) * 0.5, row * HALF + TIP / 2];
  return turned ? { x: across, y: along } : { x: along, y: across };
}

/**
 * Where an arrow key leads: along the row, or to the same place in the next one. Every stone can be
 * reached like that, although the rows are moved against each other. Null: the beach ends here.
 */
export function stoneBeside(stone: number, key: string, { cols, rows }: Beach, turned: boolean): number | null {
  const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key] ?? [0, 0];
  const [along, across] = turned ? [dy, dx] : [dx, dy];
  const [col, row] = [(stone % cols) + along, Math.floor(stone / cols) + across];
  if ((along === 0 && across === 0) || col < 0 || col >= cols || row < 0 || row >= rows) return null;
  return row * cols + col;
}

/** The room that a beach takes, in widths of a stone. */
export function roomOf({ cols, rows }: Beach, turned: boolean): { width: number; height: number } {
  const [along, across] = [cols + (rows > 1 ? 0.5 : 0), (rows - 1) * HALF + TIP];
  return turned ? { width: across, height: along } : { width: along, height: across };
}
