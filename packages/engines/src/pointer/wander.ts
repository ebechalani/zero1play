// How the friends move over the stage. No screen is needed for it, so a test can watch them for hours.
import type { Rng } from '@zero1/core';
import type { Gait } from './plan.ts';

/** The room for the friends, in pixels, and the size of one of them. */
export interface Room {
  width: number;
  height: number;
  size: number;
}

export interface Walker {
  gait: Gait;
  /** Where it is, as a share of the free room: 0 is left or up, 1 is right or down. */
  x: number;
  y: number;
  toX: number;
  toY: number;
  /** Where it looks. */
  facing: 1 | -1;
  /** Seconds it has been on its way. */
  phase: number;
  /** Seconds of rest that are left. */
  rest: number;
}

/** Those who fly stay above, and those with feet below. */
const HEIGHTS: Record<Gait, [number, number]> = { fly: [0, 0.7], float: [0, 1], swim: [0, 1], hop: [0.6, 1], walk: [0.6, 1], crawl: [0.7, 1] };
const isOnFoot = (gait: Gait) => gait === 'hop' || gait === 'walk' || gait === 'crawl';
const TEMPO: Record<Gait, number> = { fly: 1.15, float: 0.8, swim: 1, hop: 1.1, walk: 0.9, crawl: 0.6 };
/** One hop, in seconds. */
const HOP = 0.62;

const free = (room: number, size: number) => Math.max(1, room - size);
const apart = (a: { x: number; y: number }, b: { x: number; y: number }, room: Room) =>
  Math.hypot((a.x - b.x) * free(room.width, room.size), (a.y - b.y) * free(room.height, room.size));

/** The highest and the lowest place. On an upright phone the meadow is higher than wide, and everybody needs some room. */
const heightsOf = (gait: Gait, room: Room): [number, number] => [HEIGHTS[gait][0] * (room.height > room.width ? 0.75 : 1), HEIGHTS[gait][1]];

/** A place that is far from the others: the best of a few. */
export function placeFor(gait: Gait, others: readonly { x: number; y: number }[], room: Room, rng: Rng): { x: number; y: number } {
  const [top, bottom] = heightsOf(gait, room);
  let best = { x: 0.5, y: (top + bottom) / 2 };
  let most = -1;
  for (let tries = 0; tries < 10; tries++) {
    const place = { x: rng.next(), y: top + rng.next() * (bottom - top) };
    const distance = Math.min(1e4, ...others.map((other) => apart(place, other, room)));
    if (distance > most) [best, most] = [place, distance];
  }
  return best;
}

export function enter(gait: Gait, others: readonly Walker[], room: Room, rng: Rng): Walker {
  const place = placeFor(gait, others, room, rng);
  return { gait, ...place, toX: place.x, toY: place.y, facing: rng.next() < 0.5 ? 1 : -1, phase: rng.next() * 3, rest: 0.4 + rng.next() };
}

/** Moves one friend on by `seconds`. `pace` is in lengths of a friend per second. */
export function walk(walker: Walker, others: readonly Walker[], room: Room, pace: number, rng: Rng, seconds: number): void {
  if (walker.rest > 0) {
    walker.rest -= seconds;
    if (!isOnFoot(walker.gait)) walker.phase += seconds;
    if (walker.rest <= 0) {
      const next = placeFor(walker.gait, others.filter((other) => other !== walker).map(({ toX, toY }) => ({ x: toX, y: toY })), room, rng);
      go(walker, next.x, next.y);
    }
    return;
  }
  walker.phase += seconds;
  const wide = free(room.width, room.size);
  const high = free(room.height, room.size);
  const [dx, dy] = [(walker.toX - walker.x) * wide, (walker.toY - walker.y) * high];
  const way = Math.hypot(dx, dy);
  const step = pace * TEMPO[walker.gait] * room.size * seconds;
  if (way <= step) {
    walker.x = walker.toX;
    walker.y = walker.toY;
    walker.rest = isOnFoot(walker.gait) ? 0.5 + rng.next() * 1.2 : 0.1 + rng.next() * 0.4;
    if (isOnFoot(walker.gait)) walker.phase = 0;
    return;
  }
  walker.x += (dx / way) * (step / wide);
  walker.y += (dy / way) * (step / high);
}

/** Sends a friend to a place. */
export function go(walker: Walker, x: number, y: number): void {
  walker.toX = Math.min(1, Math.max(0, x));
  walker.toY = Math.min(1, Math.max(0, y));
  if (Math.abs(walker.toX - walker.x) > 0.02) walker.facing = walker.toX > walker.x ? 1 : -1;
  walker.rest = 0;
}

/** Brings a friend as near to a point of the stage as it can come: a cat does not walk up into the sky. */
export function call(walker: Walker, room: Room, x: number, y: number): void {
  const [top, bottom] = heightsOf(walker.gait, room);
  go(walker, (x - room.size / 2) / free(room.width, room.size), Math.min(bottom, Math.max(top, (y - room.size / 2) / free(room.height, room.size))));
}

export interface Pose {
  left: number;
  top: number;
  /** How high above its path it is, as a share of its size, and how far it leans, in degrees. */
  lift: number;
  tilt: number;
}

/** How a friend is drawn at this moment: bees bob up and down, frogs hop, cows waddle. */
export function poseOf({ gait, x, y, phase, rest, facing }: Walker, room: Room): Pose {
  const place = { left: x * free(room.width, room.size), top: y * free(room.height, room.size) };
  const swing = Math.sin(phase * 3.2);
  switch (gait) {
    case 'fly':
      return { ...place, lift: 0.045 * swing, tilt: 5 * Math.sin(phase * 2.1) };
    case 'float':
      return { ...place, lift: 0.035 * Math.sin(phase * 1.7), tilt: 4 * Math.sin(phase * 1.1) };
    case 'swim':
      return { ...place, lift: 0.025 * Math.sin(phase * 2.2), tilt: 5 * Math.sin(phase * 2.6) };
    case 'hop':
      return { ...place, lift: rest > 0 ? 0 : 0.22 * Math.abs(Math.sin((phase * Math.PI) / HOP)), tilt: rest > 0 ? 0 : 4 * facing };
    case 'walk':
      return { ...place, lift: rest > 0 ? 0 : 0.03 * Math.abs(Math.sin(phase * 7)), tilt: rest > 0 ? 0 : 3.5 * Math.sin(phase * 7) };
    case 'crawl':
      return { ...place, lift: 0, tilt: rest > 0 ? 0 : 2 * Math.sin(phase * 4) };
  }
}

/** The friend that a finger meant: the nearest one within `reach` lengths around the point. Undefined when nobody is near. */
export function meant<Key>(walkers: ReadonlyMap<Key, Walker>, room: Room, x: number, y: number, reach: number): Key | undefined {
  let found: Key | undefined;
  let least = reach * room.size;
  for (const [key, walker] of walkers) {
    const { left, top, lift } = poseOf(walker, room);
    const distance = Math.hypot(left + room.size / 2 - x, top - lift * room.size + room.size / 2 - y);
    if (distance <= least) [found, least] = [key, distance];
  }
  return found;
}
