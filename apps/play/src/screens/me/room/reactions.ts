// The small movements of things that are touched. Each lasts less than a second and ends where it began.
import type { Act } from './things.ts';

export const isCalm = () => document.documentElement.dataset.motion === 'reduced';
/** For everything that scrolls by itself. */
export const glide = (): ScrollBehavior => (isCalm() ? 'auto' : 'smooth');

const REST = 'none';
/** How a thing moves, and what its shadow does on the floor if it does not lie still. */
const MOVES: Record<Act, { frames: string[]; floor?: string[]; ms: number }> = {
  glow: { frames: [REST, 'scale(1.05, 0.95)', 'scale(0.98, 1.03)', REST], ms: 420 },
  stretch: { frames: [REST, 'scale(1.12, 0.86)', 'scale(1.14, 0.85)', 'scale(0.94, 1.12)', REST], ms: 900 },
  hop: { frames: [REST, 'scale(1.08, 0.86)', 'translateY(-30%) rotate(-4deg)', 'scale(1.07, 0.88)', 'translateY(-14%) rotate(3deg)', 'scale(1.03, 0.95)', REST], floor: [REST, REST, 'scale(0.78)', REST, 'scale(0.88)', REST, REST], ms: 900 },
  roll: { frames: [REST, 'translateX(-10%) rotate(-3deg)', 'translateX(45%) rotate(3deg)', 'translateX(38%)', 'translateX(-8%) rotate(-2deg)', REST], floor: [REST, 'translateX(-10%)', 'translateX(45%)', 'translateX(38%)', 'translateX(-8%)', REST], ms: 1300 },
  sway: { frames: [REST, 'rotate(6deg)', 'rotate(-5deg)', 'rotate(3deg)', 'rotate(-2deg)', REST], ms: 1000 },
  swing: { frames: [REST, 'rotate(9deg)', 'rotate(-7deg)', 'rotate(4deg)', 'rotate(-2deg)', REST], ms: 1100 },
  squash: { frames: [REST, 'scale(1.06, 0.84)', 'scale(0.97, 1.07)', 'scale(1.02, 0.97)', REST], ms: 650 },
  wobble: { frames: [REST, 'rotate(-4deg) scale(1.03)', 'rotate(4deg) scale(1.03)', 'rotate(-2deg)', 'rotate(1deg)', REST], ms: 700 },
  launch: { frames: [REST, 'rotate(-2deg)', 'rotate(2deg)', 'rotate(-2deg)', 'translateY(-75%) scale(0.94, 1.08)', 'translateY(-85%)', 'translateY(-20%)', 'scale(1.1, 0.88)', REST], floor: [REST, REST, REST, REST, 'scale(0.6)', 'scale(0.55)', 'scale(0.85)', REST, REST], ms: 1700 },
  wave: { frames: [REST, 'rotate(-8deg)', 'rotate(7deg)', 'rotate(-6deg)', 'rotate(4deg)', REST], ms: 1100 },
};

/** Lets something react. A thing in the room leaves its shadow on the floor. Nothing moves when somebody prefers calm. */
export function perform(element: Element | null | undefined, act: Act) {
  if (!element || isCalm()) return;
  const { frames, floor, ms } = MOVES[act];
  const move = (part: Element | null, steps: string[]) => part?.animate(steps.map((transform) => ({ transform, easing: 'ease-in-out' })), { duration: ms });
  move(element.querySelector('.room-body') ?? element, frames);
  if (floor) move(element.querySelector('.room-ground'), floor);
}

/** Lets something travel from where it was, given in pixels, to where it is now. */
export function arrive(element: HTMLElement, dx: number, dy: number, how: 'glide' | 'drop' = 'glide') {
  if (isCalm()) return;
  const from = `translate(${dx}px, ${dy}px)`;
  if (how === 'glide') element.animate([{ transform: from }, { transform: REST }], { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  else
    element.animate(
      [
        { transform: from, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
        { transform: REST, offset: 0.5, easing: 'ease-out' },
        { transform: 'scale(1.05, 0.93)', offset: 0.68, easing: 'ease-in-out' },
        { transform: 'scale(0.99, 1.02)', offset: 0.86, easing: 'ease-in-out' },
        { transform: REST },
      ],
      { duration: 420 },
    );
}

/** Crosses the floor in small hops. Returns how long that takes. */
export function hopFrom(element: HTMLElement, dx: number, dy: number, hop: number): number {
  const distance = Math.hypot(dx, dy);
  if (isCalm() || distance < 1) return 0;
  const hops = Math.min(6, Math.max(1, Math.round(distance / (hop * 3))));
  const frames: Keyframe[] = [];
  for (let i = 0; i <= hops * 2; i++) {
    const rest = 1 - i / (hops * 2);
    const isInAir = i % 2 === 1;
    frames.push({ transform: `translate(${dx * rest}px, ${dy * rest - (isInAir ? hop : 0)}px)`, easing: isInAir ? 'ease-in' : 'ease-out' });
  }
  const duration = 170 + hops * 250;
  element.animate(frames, { duration });
  return duration;
}
