import type { KeyboardEvent } from 'react';

const WAYS: Record<string, [x: number, y: number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Arrow keys go to the next place in that direction. The picture is never mirrored, so left is always left. */
export function goToNeighbour(event: KeyboardEvent<HTMLElement>): void {
  const way = WAYS[event.key];
  const from = event.target as HTMLElement;
  if (!way || !from.matches('.df-key')) return;
  event.preventDefault();
  const middleOf = (element: Element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  };
  const start = middleOf(from);
  let best: HTMLElement | null = null;
  let least = Infinity;
  for (const key of event.currentTarget.querySelectorAll<HTMLElement>('.df-key')) {
    const { x, y } = middleOf(key);
    const ahead = (x - start.x) * way[0] + (y - start.y) * way[1];
    const aside = Math.abs((x - start.x) * way[1]) + Math.abs((y - start.y) * way[0]);
    // Further away is better than far off the way.
    if (key !== from && ahead > 4 && ahead + aside * 2 < least) [best, least] = [key, ahead + aside * 2];
  }
  best?.focus();
}
