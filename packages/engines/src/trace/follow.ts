// How a finger leads the ball along a stroke. Whoever leaves the way gets slower and loses nothing.
import { distance, isDot, pointAt, type Point, type Track } from './track.ts';

/** `on` the way, `beside` it, where it is hard to get on, or `off`. */
export type Footing = 'on' | 'beside' | 'off';

/** The finger has the ball. */
export interface Hold {
  /** Where the ball is now, counted in points of the track. */
  at: number;
  footing: Footing;
  /** How far the finger has gone since the ball last got on well. */
  spent: number;
}

/** The ball looks so far ahead for the finger, in tolerances. Further ahead lies another part of the sign. */
const REACH = 2.5;
/** On the way the ball may catch up with a finger that cuts a corner, beside it everything is slow. */
const CATCH_UP = 1.8;
const MUD = 0.4;
/** What counts of a movement that goes across the way: just enough for a trembling hand. */
const ACROSS = 0.15;
/** A finger that moves fast is looked at so often, in units. */
const LOOK = 2;
/** A finger that wanders about for so long, in tolerances, and does not get on, loses the ball. */
const PATIENCE = 5;

/** The place ahead that lies closest to the finger. Among equal ones, the next one. */
function closest({ points, step }: Track, at: number, finger: Point, reach: number) {
  let best = { index: at, away: Infinity, score: Infinity };
  const last = Math.min(points.length - 1, Math.ceil(at + reach / step));
  for (let index = Math.floor(at); index <= last; index++) {
    const away = distance(points[index], finger);
    const score = away + Math.max(0, index - at) * step * 0.12;
    if (score < best.score) best = { index: Math.max(at, index), away, score };
  }
  return best;
}

/** Which share of a movement goes the way of the stroke at this place. Scribbling across it leads nowhere. */
function along({ points, step }: Track, index: number, move: Point): number {
  const ahead = Math.max(1, Math.round(4 / step));
  const from = Math.max(0, Math.min(Math.floor(index), points.length - 1 - ahead));
  const [a, b] = [points[from], points[Math.min(points.length - 1, from + ahead)]];
  return ((b.x - a.x) * move.x + (b.y - a.y) * move.y) / (distance(a, b) || 1);
}

/** Whether a finger that comes down here takes hold of the ball. */
export const canGrab = (track: Track, at: number, finger: Point, tolerance: number) => distance(pointAt(track, at), finger) <= tolerance * 1.6;

export const grab = (at: number): Hold => ({ at, footing: 'on', spent: 0 });

/** Moves the ball after the finger, which has gone from one place to another. */
export function follow(track: Track, { at, spent }: Hold, from: Point, to: Point, tolerance: number): Hold {
  const way = distance(from, to);
  const looks = Math.max(1, Math.ceil(way / LOOK));
  const move = { x: (to.x - from.x) / looks, y: (to.y - from.y) / looks };
  let ball = at;
  let away = 0;
  for (let i = 1; i <= looks; i++) {
    const next = closest(track, ball, { x: from.x + move.x * i, y: from.y + move.y * i }, tolerance * REACH);
    away = next.away;
    if (away > tolerance * 2) continue;
    const effort = Math.max(along(track, ball, move), along(track, next.index, move), (way / looks) * ACROSS);
    ball = Math.min(next.index, ball + (effort * (away <= tolerance ? CATCH_UP : MUD)) / track.step);
  }
  // Going back over what is painted already is no mistake.
  if (away > tolerance) for (const point of track.points) away = Math.min(away, distance(point, to));
  return {
    at: ball,
    footing: away <= tolerance ? 'on' : away <= tolerance * 2 ? 'beside' : 'off',
    spent: Math.max(0, spent + way - (ball - at) * track.step * 1.9),
  };
}

/** The finger wanders about and has forgotten the ball, or it scribbles. It has to take hold of it again. */
export const hasLost = ({ spent }: Hold, tolerance: number) => spent > tolerance * PATIENCE;

/** The last bit is a present: nobody has to hit the end exactly. */
export function hasArrived(track: Track, at: number, tolerance: number): boolean {
  return !isDot(track) && (track.points.length - 1 - at) * track.step <= Math.min(tolerance * 0.6, track.length * 0.2);
}
