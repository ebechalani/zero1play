import { ROOM } from '@zero1/art';
import type { Point } from './placing.ts';

/** How many pixels one unit of the room is at the moment. */
export const unitOf = (scene: Element) => scene.getBoundingClientRect().height / ROOM.height;

/** A place on the screen, in units of the room. */
export function placeIn(scene: Element, { x, y }: Point): Point {
  const { left, top } = scene.getBoundingClientRect();
  const unit = unitOf(scene);
  return { x: (x - left) / unit, y: (y - top) / unit };
}

/**
 * Calls back whenever the content of a scrolling box moves on the screen: somebody scrolled, or the box
 * has another size. What is in it takes its new size a moment later, and that counts as well. So does
 * another element that has to fit into it: its letters may arrive late.
 */
export function follow(box: Element, change: () => void, guest?: Element): () => void {
  const observer = new ResizeObserver(change);
  for (const element of [box, ...box.children, ...(guest ? [guest] : [])]) observer.observe(element);
  box.addEventListener('scroll', change, { passive: true });
  return () => {
    observer.disconnect();
    box.removeEventListener('scroll', change);
  };
}
