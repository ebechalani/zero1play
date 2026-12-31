// Arrows choose and Enter acts, in every one of these games.
import { useEffect, useEffectEvent, type RefObject } from 'react';

const WAYS: Partial<Record<string, [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Everything that arrows can choose carries `data-choice`. */
const choicesIn = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-choice]:not(:disabled)')];
const middleOf = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
};

/** Gives the keyboard to whatever is nearest to a point of the window. */
export function focusNear(root: HTMLElement | null, x: number, y: number): void {
  let best: HTMLElement | undefined;
  let least = Infinity;
  for (const choice of root ? choicesIn(root) : []) {
    const middle = middleOf(choice);
    const distance = Math.hypot(middle.x - x, middle.y - y);
    if (distance < least) [best, least] = [choice, distance];
  }
  best?.focus();
}

/** Moves the focus to the next choice in the direction of an arrow. The first arrow finds the first one. */
export function useArrows(ref: RefObject<HTMLElement | null>, isOn: boolean): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    const way = WAYS[event.key];
    const root = ref.current;
    const active = document.activeElement;
    if (!way || !isOn || !root || event.defaultPrevented || (active && active !== document.body && !root.contains(active))) return;
    event.preventDefault();
    const choices = choicesIn(root);
    if (!(active instanceof HTMLElement) || !choices.includes(active)) return choices[0]?.focus();
    const from = middleOf(active);
    let best: HTMLElement | undefined;
    let least = Infinity;
    for (const choice of choices) {
      const to = middleOf(choice);
      const along = (to.x - from.x) * way[0] + (to.y - from.y) * way[1];
      const across = Math.abs((to.x - from.x) * way[1]) + Math.abs((to.y - from.y) * way[0]);
      if (choice !== active && along > 4 && along + across * 2 < least) [best, least] = [choice, along + across * 2];
    }
    best?.focus();
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => press(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);
}

/** Whoever leans on Enter has pressed it once. */
export const noRepeat = {
  onKeyDown(event: { repeat: boolean; key: string; preventDefault(): void }) {
    if (event.repeat && event.key === 'Enter') event.preventDefault();
  },
};
