// Ways over the squares of a map. North is up and east is right, in every language.
import type { Rng } from '@zero1/core';

export const DIRECTIONS = ['north', 'east', 'south', 'west'] as const;
export type Direction = (typeof DIRECTIONS)[number];

/** Counted from the upper left corner. */
export interface Square {
  x: number;
  y: number;
}
export interface Leg {
  to: Direction;
  count: number;
}
export interface MapSize {
  cols: number;
  rows: number;
}

const MOVES: Record<Direction, Square> = { north: { x: 0, y: -1 }, east: { x: 1, y: 0 }, south: { x: 0, y: 1 }, west: { x: -1, y: 0 } };
/** Nobody likes to count further. */
const LONGEST = 5;

export const same = (a: Square, b: Square) => a.x === b.x && a.y === b.y;
export const squaresOf = ({ cols, rows }: MapSize): Square[] => Array.from({ length: cols * rows }, (_, i) => ({ x: i % cols, y: Math.floor(i / cols) }));
const isInside = ({ x, y }: Square, { cols, rows }: MapSize) => x >= 0 && y >= 0 && x < cols && y < rows;

/** Every square of the way, with the one where it begins. */
export function follow(start: Square, legs: readonly Leg[]): Square[] {
  const way = [start];
  for (const { to, count } of legs) {
    for (let i = 0; i < count; i++) way.push({ x: way.at(-1)!.x + MOVES[to].x, y: way.at(-1)!.y + MOVES[to].y });
  }
  return way;
}

/** How far the way has come when each leg is over. */
export function legEnds(legs: readonly Leg[]): number[] {
  let sum = 0;
  return legs.map(({ count }) => (sum += count));
}

/**
 * Invents a way that turns after every leg, never crosses itself and keeps off the `taken` squares.
 * In a narrow place it has fewer legs than were asked for, but always one. Null: there is no way at all.
 */
export function inventWay(rng: Rng, size: MapSize, start: Square, legCount: number, taken: readonly Square[]): Leg[] | null {
  const grow = (legs: Leg[], missing: number): Leg[] | null => {
    if (missing === 0) return legs;
    const been = follow(start, legs);
    const last = legs.at(-1)?.to;
    const turns = DIRECTIONS.filter((to) => !last || (MOVES[to].x === 0) !== (MOVES[last].x === 0));
    const choices = turns.flatMap((to) => {
      const counts: number[] = [];
      for (let count = 1; count <= LONGEST; count++) {
        const square = follow(been.at(-1)!, [{ to, count }]).at(-1)!;
        if (!isInside(square, size) || [...been, ...taken].some((other) => same(other, square))) break;
        counts.push(count);
      }
      return counts.map((count) => ({ to, count }));
    });
    // Longer legs first, more or less: a single step says little.
    for (const leg of rng.shuffle(choices).sort((a, b) => Number(b.count > 1) - Number(a.count > 1))) {
      const found = grow([...legs, leg], missing - 1);
      if (found) return found;
    }
    return null;
  };
  for (let count = legCount; count > 0; count--) {
    const way = grow([], count);
    if (way) return way;
  }
  return null;
}
