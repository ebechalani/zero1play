// How pieces fly: like a toy on a spring, with transforms only.
import type { Point } from './machine.ts';

/** Where a piece is drawn, seen from its place in the layout. */
export interface Pose extends Point {
  /** Degrees. */
  angle: number;
  scale: number;
}
export const HOME: Pose = { x: 0, y: 0, angle: 0, scale: 1 };

export const transformOf = ({ x, y, angle, scale }: Pose) => `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(4)})`;

/** One part of a flight. `at` tells the pose at a moment between 0 and 1. */
export interface Leg {
  ms: number;
  at(time: number): Pose;
}

const DAMPING = 6.2;
const FREQUENCY = 7.6;
/** From 0 to 1, a little too far, and back. */
export const spring = (time: number) =>
  time >= 1 ? 1 : 1 - Math.exp(-DAMPING * time) * (Math.cos(FREQUENCY * time) + (DAMPING / FREQUENCY) * Math.sin(FREQUENCY * time));

const mix = (a: number, b: number, share: number) => a + (b - a) * share;

/** From one pose to another. Long ways take longer, but not by much. `arc` lets the piece hop over the table. */
export function flight(from: Pose, to: Pose, arc = 0): Leg {
  const way = Math.hypot(to.x - from.x, to.y - from.y);
  const height = Math.min(90, way * 0.3) * arc;
  return {
    ms: 380 + Math.min(260, way * 0.35),
    at(time) {
      const share = spring(time);
      const hop = Math.max(0, share * (1 - share)) * 4 * height;
      return {
        x: mix(from.x, to.x, share),
        y: mix(from.y, to.y, share) - hop,
        angle: mix(from.angle, to.angle, share),
        scale: mix(from.scale, to.scale, share),
      };
    },
  };
}

/** A gentle shake of the head: not here. */
export const shake = (pose: Pose): Leg => ({
  ms: 420,
  at: (time) => ({ ...pose, x: pose.x + Math.sin(time * Math.PI * 5) * 9 * (1 - time), angle: pose.angle * (1 - time) + Math.sin(time * Math.PI * 5) * 4 * (1 - time) }),
});

const FRAME = 1000 / 40;

/** Plays the legs one after the other. Afterwards the element is where the layout puts it. */
export function perform(element: HTMLElement, legs: Leg[], speed = 1): Animation {
  const total = legs.reduce((sum, leg) => sum + leg.ms, 0);
  const frames: Keyframe[] = [];
  let start = 0;
  for (const { ms, at } of legs) {
    const count = Math.ceil(ms / FRAME);
    for (let i = 0; i < count; i++) frames.push({ offset: (start + (ms * i) / count) / total, transform: transformOf(at(i / count)) });
    start += ms;
  }
  frames.push({ offset: 1, transform: transformOf(legs.at(-1)!.at(1)) });
  return element.animate(frames, { duration: total / speed });
}
