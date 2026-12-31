// From fingers to shots.
import { BALL, clamp, distance, mix, towards, type Aim, type Pitch, type Spot } from './pitch.ts';
import { HARDEST, speedFor } from './physics.ts';
import { powerOf, speedAt, type Good } from './shots.ts';

/** Pulled so far, in units, a ball gets the hardest kick. A shorter move than the first one is no shot. */
export const PULL = { least: 0.35, full: 2 };
const SWIPE = 3.4;
/** Nobody shoots away from the goal by accident. */
const WIDEST = 88;

const HERE: Spot = { x: 0, y: 0 };

/** Two ways to use a finger: pull back like a slingshot, or push the ball towards the goal. The first bit of the way decides. */
export type Way = 'pull' | 'swipe';
export const wayOfDrag = (drag: Spot): Way => (Math.abs(towards(HERE, drag)) < 75 ? 'swipe' : 'pull');

/** `drag`: from where the finger began to where it is, in units of the pitch. */
export function aimOfDrag(pitch: Pitch, drag: Spot, way: Way): Aim {
  const length = distance(HERE, drag);
  const angle = way === 'swipe' ? towards(HERE, drag) : towards(drag, HERE);
  const power = way === 'swipe' ? mix(0.35, 1, length / SWIPE) : (length - PULL.least) / (PULL.full - PULL.least);
  return { angle: clamp(angle, -WIDEST, WIDEST), speed: speedAt(pitch, clamp(power, 0, 1)) };
}

/** The ball goes where somebody taps, and a little further. Into the goal it goes for sure. */
export function aimOfTap({ ball, goal }: Pitch, spot: Spot): Aim {
  const isGoal = spot.y < BALL && Math.abs(spot.x - goal.x) < goal.width / 2;
  const far = distance(ball, spot);
  return { angle: towards(ball, spot), speed: Math.min(HARDEST, speedFor(isGoal ? far * 1.5 : far * 1.1)) };
}

/** Pulls an aim that is nearly good to the good one, for children who asked for help more than once. */
export function snap(pitch: Pitch, aim: Aim, good: Good, degrees: number): Aim {
  const isNear = Math.abs(aim.angle - good.angle) <= degrees && Math.abs(powerOf(pitch, aim.speed) - powerOf(pitch, good.speed)) < 0.3;
  return isNear ? { angle: good.angle, speed: good.speed } : aim;
}

/** Where keys begin: straight at the goal, not too hard. */
export const firstAim = (pitch: Pitch): Aim => ({ angle: Math.round(towards(pitch.ball, { x: pitch.goal.x, y: 0 })), speed: speedAt(pitch, 0.5) });

/** One press of an arrow key. */
export function turnAim(pitch: Pitch, { angle, speed }: Aim, turn: number, power: number): Aim {
  return { angle: clamp(angle + turn, -WIDEST, WIDEST), speed: speedAt(pitch, clamp(Math.round(powerOf(pitch, speed) * 10 + power) / 10, 0, 1)) };
}
