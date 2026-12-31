// Whole chess on a small phone has squares that are smaller than a finger.

export interface Point {
  x: number;
  y: number;
}

/** Pixels: below this size of a square a tap that missed is forgiven, and a good square is as wide as this at least. */
const SMALL = 40;
const WIDE = 48;

/**
 * The good square that a finger meant when it came down on an empty one that leads nowhere, or null. `point` is in
 * squares, and each of the `good` ones has its middle in the middle of its place.
 */
export function aimedAt(point: Point, good: Iterable<number>, places: readonly Point[], square: number): number | null {
  if (square >= SMALL) return null;
  let [best, distance] = [null as number | null, WIDE / 2 / square];
  for (const at of good) {
    const away = Math.max(Math.abs(places[at]!.x + 0.5 - point.x), Math.abs(places[at]!.y + 0.5 - point.y));
    if (away <= distance) [best, distance] = [at, away];
  }
  return best;
}
