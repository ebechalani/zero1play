// What lies where, and the moves of the game. Plain data, so that a test can play without a screen.
import type { ShareRound } from './logic.ts';

/** A plate has the number of its friend. */
export type Place = 'platter' | 'jar' | number;

/** The numbers of the things. On the plates and in the jar in the order in which they came. */
export interface Laid {
  platter: readonly number[];
  jar: readonly number[];
  plates: readonly (readonly number[])[];
}
type Task = Pick<ShareRound, 'shares' | 'rest' | 'count'>;

export const allTogether = ({ count, shares }: Pick<Task, 'count' | 'shares'>): Laid => ({ platter: Array.from({ length: count }, (_, i) => i), jar: [], plates: shares.map(() => []) });

export const at = (laid: Laid, place: Place): readonly number[] => (typeof place === 'number' ? laid.plates[place] : laid[place]);

export function placeOf(laid: Laid, thing: number): Place {
  if (laid.jar.includes(thing)) return 'jar';
  const plate = laid.plates.findIndex((things) => things.includes(thing));
  return plate === -1 ? 'platter' : plate;
}

/** Puts a thing somewhere else. On the platter everything goes back to its own place. */
export function move(laid: Laid, thing: number, to: Place): Laid {
  const without = (things: readonly number[]) => things.filter((other) => other !== thing);
  const left: Laid = { platter: without(laid.platter), jar: without(laid.jar), plates: laid.plates.map(without) };
  if (to === 'platter') return { ...left, platter: [...left.platter, thing].sort((a, b) => a - b) };
  if (to === 'jar') return { ...left, jar: [...left.jar, thing] };
  return { ...left, plates: left.plates.map((things, i) => (i === to ? [...things, thing] : things)) };
}

/** The thing on the platter that goes next. */
export const nextThing = ({ platter }: Laid): number | undefined => platter[0];

const havesOf = ({ plates }: Laid) => plates.map(({ length }) => length);

/** Everybody has what belongs to them, and what is left is in the jar. */
export const isShared = (laid: Laid, { shares, rest }: Task) => laid.platter.length === 0 && laid.jar.length === rest && havesOf(laid).every((have, i) => have === shares[i]);

/** The plates are right, and only the rest lies there still. */
export const isRestLeft = (laid: Laid, { shares }: Task) => laid.platter.length > 0 && havesOf(laid).every((have, i) => have === shares[i]);

/** So many things are still missing on the plates. */
export const missing = (laid: Laid, { shares }: Task) => havesOf(laid).reduce((sum, have, i) => sum + Math.max(0, shares[i] - have), 0);

/** Somebody has more than belongs to them, or is two steps ahead where everybody gets the same. Then the others look at that plate. */
export function envied(laid: Laid, { shares }: Task): { by: number[]; plate: number } | null {
  const ahead = havesOf(laid).map((have, i) => have - shares[i]);
  const [most, least] = [Math.max(...ahead), Math.min(...ahead)];
  const isEarly = shares.every((share) => share === shares[0]) && most - least > 1;
  if (most <= 0 && !isEarly) return null;
  return { by: ahead.flatMap((step, i) => (step < most ? [i] : [])), plate: ahead.indexOf(most) };
}

/** One move of the solution: first back what is too much, then one after the other for everybody in turn, and the rest at the end. */
export function nextMove(laid: Laid, { shares, rest }: Task): { thing: number; to: Place } | null {
  const over = laid.plates.findIndex(({ length }, i) => length > shares[i]);
  if (over !== -1) return { thing: laid.plates[over].at(-1)!, to: 'platter' };
  if (laid.jar.length > rest) return { thing: laid.jar.at(-1)!, to: 'platter' };
  const thing = nextThing(laid);
  if (thing === undefined) return null;
  const short = laid.plates.flatMap(({ length }, i) => (length < shares[i] ? [{ length, i }] : []));
  if (short.length === 0) return { thing, to: 'jar' };
  return { thing, to: short.reduce((least, one) => (one.length < least.length ? one : least)).i };
}

/** All moves of the solution, from here. */
export function solutionFrom(laid: Laid, task: Task): Laid[] {
  const steps: Laid[] = [];
  for (let now = laid, next = nextMove(now, task); next; next = nextMove(now, task)) {
    now = move(now, next.thing, next.to);
    steps.push(now);
  }
  return steps;
}

/** What happens when everybody takes `each`: whoever comes first has all of them, and for the last ones there may be nothing. */
export function tryOut(round: Task, each: number): Laid {
  let left = 0;
  const plates = round.shares.map(() => Array.from({ length: Math.min(each, round.count - left) }, () => left++));
  return { platter: Array.from({ length: round.count - left }, (_, i) => left + i), jar: [], plates };
}
