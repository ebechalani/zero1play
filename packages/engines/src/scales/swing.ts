// How a balance leans and swings. Degrees, and positive when the right side is down.
import { STEP } from '@zero1/engine-sdk';

export interface Swing {
  angle: number;
  /** Degrees per second. */
  speed: number;
}

const [LEAST, MOST] = [3.2, 13];
/** How strongly the beam is pulled to its place, and how quickly it comes to rest. */
const PULL = 38;
const DAMPING = 3.4;

/** Even the smallest difference can be seen, and a large one does not turn the balance over. `about` is a usual weight of the round. */
export function angleOf(difference: number, about: number): number {
  if (difference === 0) return 0;
  const share = 1 - Math.exp((-2.2 * Math.abs(difference)) / about);
  return Math.sign(difference) * (LEAST + (MOST - LEAST) * share);
}

/** One step of the clock. True when it has come to rest, exactly at its goal. */
export function settle(swing: Swing, goal: number): boolean {
  swing.speed += ((goal - swing.angle) * PULL - swing.speed * DAMPING) * STEP;
  swing.angle += swing.speed * STEP;
  if (Math.abs(goal - swing.angle) > 0.06 || Math.abs(swing.speed) > 0.5) return false;
  swing.angle = goal;
  swing.speed = 0;
  return true;
}
