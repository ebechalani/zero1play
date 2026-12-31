// The blanket over a hidden picture: where its patches lie, and which of them a movement wipes away.
import { createRng } from '@zero1/core';

export interface Patch {
  /** The middle of its cell, as a share of the board. */
  x: number;
  y: number;
  /** A turn in degrees, a size and a drawing, so that no two patches look alike. */
  turn: number;
  grown: number;
  look: number;
  /** How many layers lie there. */
  layers: number;
}
export interface Blanket {
  cols: number;
  rows: number;
  patches: Patch[];
}

/** Columns and rows with about `count` nearly square cells. */
export function gridFor(count: number, ratio: number): { cols: number; rows: number } {
  let best = { cols: 1, rows: count };
  let least = Infinity;
  for (let cols = 1; cols <= count; cols++) {
    for (const rows of new Set([Math.floor(count / cols), Math.ceil(count / cols)])) {
      if (rows === 0) continue;
      const cost = Math.abs(Math.log((ratio * rows) / cols)) * 1.4 + (Math.abs(cols * rows - count) / count) * 2;
      if (cost < least) [best, least] = [{ cols, rows }, cost];
    }
  }
  return best;
}

/** `ratio` is the width of the board divided by its height. */
export function layBlanket(count: number, thick: number, ratio: number, seed: number): Blanket {
  const { cols, rows } = gridFor(count, ratio);
  const rng = createRng(seed);
  const all = cols * rows;
  const doubled = new Set(rng.sample(Array.from({ length: all }, (_, i) => i), Math.round(all * thick)));
  const patches = Array.from({ length: all }, (_, i): Patch => ({
    x: ((i % cols) + 0.5) / cols,
    y: (Math.floor(i / cols) + 0.5) / rows,
    turn: rng.int(-28, 28),
    grown: 1 + rng.next() * 0.12,
    look: rng.int(0, 11),
    layers: doubled.has(i) ? 2 : 1,
  }));
  return { cols, rows, patches };
}

export interface Point {
  x: number;
  y: number;
}

/** How far a point is from the way between two others. */
export function distanceTo(point: Point, from: Point, to: Point): number {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = dx * dx + dy * dy;
  const share = length === 0 ? 0 : Math.min(1, Math.max(0, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length));
  return Math.hypot(point.x - from.x - dx * share, point.y - from.y - dy * share);
}

/** So many patches may be left. Then the wind takes the rest, and nobody has to hunt for the last leaf. */
export const mayStay = (all: number, difficulty: 1 | 2 | 3): number => Math.floor(all * [0.17, 0.09, 0.05][difficulty - 1]);
