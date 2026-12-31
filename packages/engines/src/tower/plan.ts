// Thinks up the rounds: which tower, and how the rings lie at the beginning.
import type { Rng } from '@zero1/core';
import { finishedOn, rightOn, solve, type Sticks } from './rules.ts';

/** There are so many different rings. */
export const RINGS = 7;
export const STICKS = 3;

/** Plain data only. */
export interface TowerRound {
  /** The rings on every stick, from the bottom to the top. */
  sticks: number[][];
  /** The finished tower, from the bottom to the top. */
  goal: number[];
  /** Only for the tower that moves: where it stands, and where its flag is. */
  home: number | null;
  flag: number | null;
  /** The smallest number of moves. */
  best: number;
}

/** Orange and yellow, or two kinds of blue, are easily mixed up. As long as there are other rings, only one of them comes. */
const ALIKE: readonly (readonly number[])[] = [[0, 1, 2], [3, 4], [5, 6]];
function chooseRings(rng: Rng, count: number): number[] {
  const groups = ALIKE.map((group) => rng.shuffle(group));
  const order = [...rng.shuffle(groups.map(([first]) => first)), ...rng.shuffle(groups.flatMap(([, ...others]) => others))];
  return rng.shuffle(order.slice(0, count));
}

/** So many different beginnings are tried, and the one that is as long as wanted is taken. */
const TRIES = 9;

/** `ease` goes from 0 for the first round to 1 for the last one: the way becomes longer. */
export function planSame(rng: Rng, count: number, ease: number): TowerRound {
  const goal = chooseRings(rng, count);
  const wanted = count - 1 + Math.round(ease * count * 0.6);
  let chosen: TowerRound | null = null;
  for (let i = 0; i < TRIES; i++) {
    const sticks: number[][] = Array.from({ length: STICKS }, () => []);
    for (const ring of rng.shuffle(goal)) rng.pick(sticks.filter((rings) => rings.length < Math.max(1, count - 1))).push(ring);
    const puzzle = { goal, home: null };
    if (finishedOn(puzzle, sticks) >= 0 || sticks.some((rings) => rightOn(puzzle, rings) > count / 2)) continue;
    const best = solve(puzzle, sticks).length;
    if (!chosen || Math.abs(best - wanted) < Math.abs(chosen.best - wanted)) chosen = { sticks, goal, home: null, flag: null, best };
    if (best === wanted) break;
  }
  return chosen ?? upsideDown(goal);
}

/** Always possible: the lowest ring lies on top. */
function upsideDown(goal: number[]): TowerRound {
  const sticks: Sticks = [[...goal].reverse(), [], []];
  return { sticks: sticks.map((rings) => [...rings]), goal, home: null, flag: null, best: solve({ goal, home: null }, sticks).length };
}

/** The famous tower. The first one goes from the left to the right, and the others wherever chance wants. */
export function planMoving(rng: Rng, count: number, isFirst: boolean): TowerRound {
  // The same rainbow every time, so that its order is quickly known: the biggest ring is purple, the smallest always red.
  const goal = Array.from({ length: count }, (_, i) => Math.round(((count - 1 - i) * (RINGS - 1)) / Math.max(1, count - 1)));
  const [home, flag] = isFirst ? [0, STICKS - 1] : rng.sample([0, 1, 2], 2);
  const sticks = Array.from({ length: STICKS }, (_, i) => (i === home ? [...goal] : []));
  return { sticks, goal, home, flag, best: 2 ** count - 1 };
}
