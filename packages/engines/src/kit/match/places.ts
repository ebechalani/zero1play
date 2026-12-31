// Walking over the places of a board with the arrow keys. Boards look the same in every language, so
// the right arrow always goes to the right.
import { useRef, useState, type KeyboardEvent } from 'react';

/** Where a place lies, in any unit. y grows downwards. */
export interface Place {
  x: number;
  y: number;
}

/** The places of a grid, row by row from the upper left. */
export const gridPlaces = (cols: number, rows: number): Place[] => Array.from({ length: cols * rows }, (_, i) => ({ x: i % cols, y: Math.floor(i / cols) }));

const WAYS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** A detour to the side counts this much more than the way ahead. */
const ASIDE = 3;

/** The nearest place in the direction of an arrow key, or the same one at the edge. */
export function nextPlace(places: readonly Place[], from: number, key: string): number {
  const way = WAYS[key];
  if (!way) return from;
  const [dx, dy] = way;
  let [best, cost] = [from, Infinity];
  places.forEach(({ x, y }, index) => {
    const [ahead, aside] = [(x - places[from]!.x) * dx + (y - places[from]!.y) * dy, Math.abs((x - places[from]!.x) * dy) + Math.abs((y - places[from]!.y) * dx)];
    if (ahead <= 1e-6 || ahead + aside * ASIDE >= cost) return;
    [best, cost] = [index, ahead + aside * ASIDE];
  });
  return best;
}

/**
 * Makes a board one stop for the Tab key, with the arrows for everything on it. Spread `of(index)` on the
 * button of every place. `at` is where somebody is, or was last.
 */
export function usePlaces(places: readonly Place[], start = 0) {
  const [at, setAt] = useState(start);
  const elements = useRef(new Map<number, HTMLElement>());
  return {
    at,
    of: (index: number) => ({
      ref: (element: HTMLElement | null) => {
        if (element) elements.current.set(index, element);
        else elements.current.delete(index);
      },
      tabIndex: index === at ? 0 : -1,
      'data-place': index,
      onFocus: () => setAt(index),
      onKeyDown: (event: KeyboardEvent) => {
        if (!(event.key in WAYS)) return;
        event.preventDefault();
        elements.current.get(nextPlace(places, index, event.key))?.focus();
      },
    }),
  };
}
