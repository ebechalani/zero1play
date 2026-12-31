// What flies over the board: a piece on its way, and what it takes on its flight to the plate of the taker.
import { useEffect, useRef } from 'react';
import type { Point } from './useCarry.ts';

/** Milliseconds for one hop over a piece, for a walk, and for the flight of a taken piece. */
export const HOP = 380;
export const WALK = 300;
export const FLIGHT = 620;

/** Moves a piece through these points, which are squares away from where it is now. The last one is its place. */
export function travel(element: HTMLElement, points: readonly Point[], square: number, hop: number, isTaking: boolean): void {
  const at = ({ x, y }: Point, lift: number, scale: number) => ({ transform: `translate(${x * square}px, ${(y - lift) * square}px) scale(${scale})`, zIndex: 4 });
  const frames = points.flatMap((point, i) => {
    const next = points[i + 1];
    const here = { ...at(point, 0, 1), offset: i / (points.length - 1), easing: 'cubic-bezier(.3,.2,.5,1)' };
    if (!next) return [here];
    return [here, { ...at({ x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 }, isTaking ? 0.42 : 0.1, isTaking ? 1.2 : 1.07), offset: (i + 0.5) / (points.length - 1), easing: 'cubic-bezier(.5,0,.7,.8)' }];
  });
  element.animate(frames, { duration: hop * (points.length - 1) });
}

/** A taken piece hops off the board and flies to the plate, or up and away when there is none. */
export function flyOff(element: HTMLElement, plate: Element | null | undefined, wait: number, duration: number): void {
  const [from, to] = [element.getBoundingClientRect(), plate?.getBoundingClientRect()];
  const [x, y] = to?.width ? [to.x + to.width / 2 - from.x - from.width / 2, to.y + to.height / 2 - from.y - from.height / 2] : [0, -from.height];
  const small = to?.width ? Math.min(1, Math.max(0.3, (to.height * 0.8) / from.height)) : 0.4;
  const share = wait / (wait + duration);
  const after = (part: number) => share + (1 - share) * part;
  element.animate(
    [
      { opacity: 1, transform: 'none', offset: 0 },
      { opacity: 1, transform: 'none', offset: share, easing: 'ease-out' },
      { opacity: 1, transform: `translate(${x * 0.12}px, ${y * 0.12 - from.height * 0.5}px) scale(1.12)`, offset: after(0.3), easing: 'ease-in-out' },
      { opacity: 1, transform: `translate(${x}px, ${y}px) scale(${small}) rotate(${x < 0 ? -200 : 200}deg)`, offset: after(0.96) },
      { opacity: 0, transform: `translate(${x}px, ${y}px) scale(${small})`, offset: 1 },
    ],
    { duration: wait + duration },
  );
}

export const shake = (element: Element | null | undefined) =>
  element?.animate([0, -9, 9, -5, 5, 0].map((x) => ({ transform: `translateX(${x}%)` })), { duration: 380, easing: 'ease-out' });
export const hopUp = (element: Element | null | undefined) =>
  element?.animate(['none', 'translateY(-16%) scale(1.05)', 'none'].map((transform) => ({ transform })), { duration: 360, easing: 'ease-out' });

/** Sounds that come with the hops. They fall silent when something new begins, and when the board goes. */
export function useTimers() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => stop, []);
  return { stop, after: (ms: number, what: () => void) => void timers.current.push(setTimeout(what, ms)) };
}
