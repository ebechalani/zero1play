// What a basket does with its whole body. It always comes back to where it was.
import type { StageEnv } from '@zero1/engine-sdk';

type Motion = Pick<StageEnv, 'speed' | 'reducedMotion'>;

function move(element: Element | null, frames: Keyframe[], ms: number, { speed, reducedMotion }: Motion, delay = 0) {
  if (!reducedMotion) element?.animate([{ transform: 'none' }, ...frames, { transform: 'none' }], { duration: ms / speed, delay: delay / speed, easing: 'ease-in-out' });
}

/** Milliseconds that a piece flies to its basket when nobody carries it, because it was chosen with a tap or a key. */
const FLIGHT = 520;

/** "Not here." It leans from side to side like a head, as soon as the piece is there. */
export function shakeHead(basket: Element | null, piece: Element | null, motion: Motion) {
  const [to, from] = [basket?.getBoundingClientRect(), piece?.getBoundingClientRect()];
  const isThere = to && from && from.bottom > to.top && from.top < to.bottom && from.right > to.left && from.left < to.right;
  move(basket, [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(4.5deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(1.5deg)' }], 620, motion, isThere ? 0 : FLIGHT);
}

/** Something falls into it: it gives way, and springs back. */
export const swallow = (basket: Element | null, motion: Motion) =>
  move(basket, [{ transform: 'scale(1.05, 0.92)', offset: 0.28 }, { transform: 'scale(0.97, 1.05)', offset: 0.58 }, { transform: 'scale(1.01, 0.985)', offset: 0.8 }], 520, motion, 200);

/** "That's me." */
export const nod = (basket: Element | null, motion: Motion) =>
  move(basket, [{ transform: 'scale(1.04, 0.95)', offset: 0.25 }, { transform: 'scale(0.98, 1.04) translateY(-2%)', offset: 0.6 }], 420, motion);
