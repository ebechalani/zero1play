import type { KeyboardEvent } from 'react';
import { isArrow, neighbour } from '../drag/geometry.ts';

/**
 * Arrow keys walk over the buttons inside an element, as they are seen on the screen
 * and therefore right in every reading direction. Moving pieces is the business of the
 * `DragArea`, whose keys never come here.
 */
export function walkWithArrows(event: KeyboardEvent<HTMLElement>) {
  const { key, currentTarget, defaultPrevented, altKey, ctrlKey, metaKey } = event;
  const from = event.target as Element;
  if (!isArrow(key) || defaultPrevented || altKey || ctrlKey || metaKey || !from.matches('button')) return;
  const others = [...currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')].filter((button) => button !== from);
  const next = neighbour(from.getBoundingClientRect(), others.map((button, i) => ({ id: String(i), box: button.getBoundingClientRect() })), key);
  if (next === null) return;
  event.preventDefault();
  others[Number(next)].focus({ preventScroll: true });
}
