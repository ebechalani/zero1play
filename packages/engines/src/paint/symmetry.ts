// What a mirror does with everything that is painted.
import type { Point } from './line.ts';
import type { Parts } from './logic.ts';

/** Where the right and the lower side of a thing point to, around the middle of the sheet. */
export type Turn = readonly [a: number, b: number, c: number, d: number];

const SAME: Turn = [1, 0, 0, 1];
const TURNS: Turn[] = [
  SAME, [-1, 0, 0, 1],
  [1, 0, 0, -1], [-1, 0, 0, -1],
  // The same four, mirrored at the diagonal. Only a square sheet has room for them.
  [0, 1, 1, 0], [0, -1, 1, 0], [0, 1, -1, 0], [0, -1, -1, 0],
];

/** The first one is what the hand itself does. */
export const turnsFor = (parts: 1 | Parts): Turn[] => TURNS.slice(0, parts);

export const turned = ([a, b, c, d]: Turn, { x, y }: Point, middle: Point): Point => ({
  x: middle.x + a * (x - middle.x) + c * (y - middle.y),
  y: middle.y + b * (x - middle.x) + d * (y - middle.y),
});
