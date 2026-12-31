// On paper, every number stands beside its dot, where there is the most room for it.
import { curvesOf, pointOn, type Dot } from './outline.ts';

interface Place {
  x: number;
  y: number;
}
const DIRECTIONS = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12);

/** Whether a place lies inside the line of the picture. */
function isInside(line: readonly Place[], { x, y }: Place): boolean {
  let inside = false;
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  });
  return inside;
}

/**
 * The middle of every number. `away` is its distance from the dot, `wide` how much further away it
 * stands to the left and right of it, because numbers are wider than high.
 */
export function placeLabels(dots: readonly Dot[], away: number, wide: number): Place[] {
  const line = curvesOf(dots).flatMap((curve) => [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((t) => pointOn(curve, t)));
  const placed: Place[] = [];
  for (const dot of dots) {
    const places = DIRECTIONS.map((angle) => ({ x: dot.x + Math.cos(angle) * (away + wide), y: dot.y + Math.sin(angle) * away }));
    const room = (place: Place) => {
      const free = (others: readonly Place[]) => Math.min(...others.map((other) => Math.hypot((other.x - place.x) / (1 + wide / away), other.y - place.y)));
      // Eyes, windows and wheels are inside, so outside is the better side.
      return Math.min(free(line), free(dots) * 0.9, placed.length > 0 ? free(placed) * 0.6 : Infinity) - (isInside(line, place) ? away * 0.3 : 0);
    };
    placed.push(places.reduce((best, place) => (room(place) > room(best) + 0.01 ? place : best)));
  }
  return placed;
}
