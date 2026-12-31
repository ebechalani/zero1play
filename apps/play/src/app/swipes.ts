import { useEffect } from 'react';

/** Can this element still move sideways, or up and down, by so much? */
function canFollow(element: Element, isSideways: boolean, way: number): boolean {
  const room = isSideways ? element.scrollWidth - element.clientWidth : element.scrollHeight - element.clientHeight;
  if (room < 2) return false;
  const { direction, overflowX, overflowY } = getComputedStyle(element);
  if (!/auto|scroll/.test(isSideways ? overflowX : overflowY)) return false;
  // An Arabic row begins on the right, at 0, and counts below it.
  const before = isSideways ? element.scrollLeft + (direction === 'rtl' ? room : 0) : element.scrollTop;
  return way > 0 ? before > 1 : before < room - 1;
}

/** Nobody's finger moves quite straight. Up to 60 degrees browsers follow it in both directions. */
const SLANT = Math.sqrt(3);

/** Is there something under the finger that goes along with it? */
function followed(from: Element | null, dx: number, dy: number): boolean {
  const [wide, high] = [Math.abs(dx), Math.abs(dy)];
  for (let element = from; element; element = element.parentElement) {
    if (wide * SLANT > high && canFollow(element, true, dx)) return true;
    if (high * SLANT > wide && canFollow(element, false, dy)) return true;
  }
  return false;
}

/**
 * Some browsers understand a sideways swipe as "back". A child who misses a piece would be thrown
 * out of the game. Such a swipe does nothing, unless there is something to move under the finger.
 */
export function ignoreSwipes(page: Document): () => void {
  let from: Touch | undefined;
  const start = ({ touches }: TouchEvent) => (from = touches.length === 1 ? touches[0] : undefined);
  const move = (event: TouchEvent) => {
    const [finger, another] = event.touches;
    // Two fingers make the page larger, and then one finger moves it.
    if (!from || another || !event.cancelable || (window.visualViewport?.scale ?? 1) > 1.01) return;
    const touched = event.target instanceof Element ? event.target : null;
    if (touched?.closest('input, textarea, select')) return;
    if (!followed(touched, finger.clientX - from.clientX, finger.clientY - from.clientY)) event.preventDefault();
  };
  page.addEventListener('touchstart', start, { capture: true, passive: true });
  page.addEventListener('touchmove', move, { capture: true, passive: false });
  return () => {
    page.removeEventListener('touchstart', start, { capture: true });
    page.removeEventListener('touchmove', move, { capture: true });
  };
}

export const useIgnoreSwipes = () => useEffect(() => ignoreSwipes(document), []);
