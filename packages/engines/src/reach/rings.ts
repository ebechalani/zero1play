// A round target. Which numbers stand on its rings, and how arrows add up to a number.
import type { Rng } from '@zero1/core';

/** `add`: throw, then add up. `reach`: hit exactly a number. `two`: do it in two different ways. */
export const TARGET_WAYS = ['add', 'reach', 'two'] as const;
export type TargetWay = (typeof TARGET_WAYS)[number];

export interface TargetRound {
  mode: 'target';
  way: TargetWay;
  /** What the rings are worth, from the middle to the edge. */
  rings: number[];
  arrows: number;
  /** The number to reach. Null when everything is right that is added up right. */
  goal: number | null;
  /** For the numbers to choose from, and for arrows on paper. */
  seed: number;
}

export const totalOf = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);
/** The order of the arrows does not matter: 5 + 10 is the same way as 10 + 5. */
export const keyOf = (values: readonly number[]) => [...values].sort((a, b) => b - a).join('+');

/** All ways to reach a number with exactly so many arrows, each with the largest number first. */
export function waysTo(goal: number, arrows: number, rings: readonly number[]): number[][] {
  const sorted = [...rings].sort((a, b) => b - a);
  const find = (left: number, count: number, from: number): number[][] =>
    count === 0
      ? left === 0 ? [[]] : []
      : sorted.slice(from).flatMap((ring, i) => (ring > left ? [] : find(left - ring, count - 1, from + i).map((way) => [ring, ...way])));
  return find(goal, arrows, 0);
}

/** What the next arrows can hit to finish a way that is not there yet, or null when an arrow has to come back first. */
export function finish(thrown: readonly number[], { goal, arrows, rings }: TargetRound, found: readonly string[] = []): number[] | null {
  if (goal === null) return null;
  const ways = waysTo(goal - totalOf(thrown), arrows - thrown.length, rings);
  return ways.find((way) => !found.includes(keyOf([...thrown, ...way]))) ?? null;
}

/** Which arrow to take back, so that the others can still be finished. The last one when none alone helps. */
export function arrowToTakeBack(thrown: readonly number[], round: TargetRound, found: readonly string[] = []): number {
  const helps = (index: number) => finish(thrown.filter((_, i) => i !== index), round, found) !== null;
  for (let i = thrown.length - 1; i >= 0; i--) if (helps(i)) return i;
  return thrown.length - 1;
}

/** How many steps it takes to show everything from here: arrows to take back, arrows to throw, and a look at every way. */
export function stepsToShow(thrown: readonly number[], round: TargetRound, found: readonly string[] = []): number {
  const { goal, arrows, way } = round;
  if (goal === null) return arrows - thrown.length;
  const known = [...found];
  let values = [...thrown];
  let steps = 0;
  for (; known.length < (way === 'two' ? 2 : 1) && steps < 40; steps++) {
    const next = finish(values, round, known);
    if (next === null) values.splice(arrowToTakeBack(values, round, known), 1);
    else if (next.length > 0) values.push(next[0]);
    else {
      known.push(keyOf(values));
      values = [];
    }
  }
  return steps;
}

/** More would be too narrow for a finger on a phone. */
const RINGS = 4;

/** Three different totals that children could take for the right one. */
export function totalsNear(rng: Rng, total: number, rings: readonly number[]): number[] {
  const steps = rng.shuffle([1, 2, rings.at(-1)! + 1, rings[0]].filter((step, i, all) => all.indexOf(step) === i));
  const near = steps.flatMap((step) => rng.shuffle([total - step, total + step])).filter((value) => value > 0);
  return [total, ...near.slice(0, 2)].sort((a, b) => a - b);
}

/** Numbers that always work: some of about the same size, one with what is missing. */
function plainRings(goal: number, arrows: number, count: number): number[] {
  const each = Math.floor(goal / arrows);
  const last = goal - each * (arrows - 1);
  const rings = new Set([each, last, each - 1, last + 1]);
  for (let value = 1; rings.size < count; value++) rings.add(value);
  return [...rings];
}

export interface TargetOptions {
  way: TargetWay;
  arrows: number;
  /** The number to reach, or the largest total. */
  aim: number;
  rounds: number;
}

export function planTargets(rng: Rng, { way, arrows, aim, rounds }: TargetOptions): TargetRound[] {
  const used = new Set<string>();
  return Array.from({ length: rounds }, (_, i): TargetRound => {
    const share = rounds > 1 ? i / (rounds - 1) : 0.5;
    const largest = way === 'add' ? Math.max(RINGS, Math.floor((aim / arrows) * (0.7 + 0.3 * share))) : Math.max(RINGS + 2, Math.round(aim * 0.55));
    // Large numbers begin with tens and fives.
    const step = way !== 'add' && aim >= 50 && aim % 5 === 0 && share < 0.5 ? 5 : 1;
    const values = Array.from({ length: Math.floor(largest / step) }, (_, k) => (k + 1) * step).filter((value) => way === 'add' || value >= aim * 0.04);
    // Many ways are easy to find, few are hard.
    const [fewest, most] = way === 'two' ? (share < 0.5 ? [3, 9] : [2, 3]) : share < 0.5 ? [2, 6] : [1, 2];
    const isGood = (rings: number[]) => {
      if (used.has(keyOf(rings))) return false;
      if (way === 'add') return true;
      const ways = waysTo(aim, arrows, rings);
      return ways.length >= fewest && ways.length <= most && ways.some((found) => new Set(found).size > 1);
    };
    let rings = values.length < RINGS ? [] : rng.sample(values, RINGS);
    for (let tries = 0; tries < 150 && !(rings.length > 0 && isGood(rings)) && values.length >= RINGS; tries++) rings = rng.sample(values, RINGS);
    if (way !== 'add' && waysTo(aim, arrows, rings).length < (way === 'two' ? 2 : 1)) rings = plainRings(aim, arrows, RINGS);
    used.add(keyOf(rings));
    return { mode: 'target', way, rings: rings.sort((a, b) => b - a), arrows, goal: way === 'add' ? null : aim, seed: rng.int(1, 2 ** 31 - 1) };
  });
}
