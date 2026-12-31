// Invents stones for a goal. Every task is checked with the solver before a child sees it.
import type { Rng } from '@zero1/core';
import { melt, SIGNS, solve, type Sign, type Step } from './stones.ts';

export interface StonesRound {
  mode: 'goal' | 'twenty-four';
  stones: number[];
  goal: number;
  signs: Sign[];
}

/** Plus is always there, so there is always something that melts. */
export const withPlus = (extra: readonly Sign[]): Sign[] => SIGNS.filter((sign) => sign === 'plus' || extra.includes(sign));

/** How far a game has come: 0 in the first round, 1 in the last. */
export const progress = (i: number, count: number) => (count > 1 ? i / (count - 1) : 0.5);

export interface GoalOptions {
  /** The most stones in one round. */
  stones: number;
  signs: Sign[];
  upTo: number;
  rounds: number;
}

/** Melts stones at random. Null when it leads nowhere worth going. */
function wander(rng: Rng, stones: number[], signs: readonly Sign[], steps: number): Step[] | null {
  let values = stones;
  const way: Step[] = [];
  for (let i = 0; i < steps; i++) {
    const [one, two, ...rest] = rng.shuffle(values);
    // The number that was just made goes on, so the steps belong together.
    const last = way.at(-1)?.result;
    const [x, y] = last === undefined || one === last ? [one, two] : [last, one];
    const others = last === undefined || one === last ? rest : without(values, [last, one]);
    const [a, b] = x >= y ? [x, y] : [y, x];
    const sign = rng.pick(signs);
    const result = melt(a, sign, b);
    if (typeof result !== 'number' || result === 0 || result === a || result === b) return null;
    way.push({ a, sign, b, result });
    values = [...others, result];
  }
  return way;
}
function without(values: readonly number[], gone: readonly number[]): number[] {
  const left = [...values];
  for (const value of gone) left.splice(left.indexOf(value), 1);
  return left;
}

/** Different numbers. Where one can multiply, most of them are small. */
function pickStones(rng: Rng, count: number, signs: readonly Sign[], upTo: number): number[] {
  const multiplies = signs.includes('times') || signs.includes('divided');
  const stones = new Set<number>();
  while (stones.size < count) {
    const isLarge = multiplies ? stones.size === 0 && upTo >= 30 : true;
    const most = isLarge ? Math.max(count + 2, Math.round(upTo * (multiplies ? 0.3 : 0.55))) : Math.max(count + 2, Math.min(10, upTo));
    stones.add(rng.int(multiplies ? 2 : 1, most));
  }
  return rng.shuffle([...stones]);
}

const TRIES = 60;

function planGoal(rng: Rng, { stones: most, signs, upTo, rounds }: GoalOptions, i: number, used: Set<number>): StonesRound {
  const share = progress(i, rounds);
  // Five stones come when children are used to four.
  const count = most > 4 && share < 0.5 ? most - 1 : most;
  const limit = Math.max(count * 2 + 2, Math.round(upTo * (0.6 + 0.4 * share)));
  const fewest = Math.min(3, count - (share < 0.4 ? 2 : 1));
  // Every sign gets its turn, and the newest one comes most often.
  const featured = signs[signs.length - 1 - (i % signs.length)];
  let best: StonesRound | null = null;
  let bestScore = -1;
  for (let tries = 0; tries < TRIES && bestScore < 4; tries++) {
    const stones = pickStones(rng, count, signs, limit);
    const way = wander(rng, stones, signs, fewest);
    const goal = way?.at(-1)?.result;
    if (!way || goal === undefined || goal < 3 || goal > upTo || stones.includes(goal)) continue;
    const isShort = fewest > 1 && solve(stones, { goal, signs, all: false }, fewest - 1) !== null;
    const score = (isShort ? 0 : 2) + (way.some(({ sign }) => sign === featured) ? 1 : 0) + (used.has(goal) ? 0 : 1);
    if (score > bestScore) [best, bestScore] = [{ mode: 'goal', stones, goal, signs }, score];
  }
  if (best) return best;
  // With plus alone something always fits.
  const stones = Array.from({ length: count }, (_, k) => k + 1);
  return { mode: 'goal', stones, goal: count * 2 - 1, signs };
}

export function planGoals(rng: Rng, options: GoalOptions): StonesRound[] {
  const used = new Set<number>();
  return Array.from({ length: options.rounds }, (_, i) => {
    const round = planGoal(rng, options, i, used);
    used.add(round.goal);
    return round;
  });
}

/* ---------- Always twenty-four ---------- */

const GOAL = 24;
/** One for each sign that is needed, in case chance finds none. */
export const KNOWN: Record<Sign, number[]> = { plus: [5, 6, 4, 9], minus: [12, 9, 7, 4], times: [3, 1, 4, 2], divided: [8, 2, 9, 6] };

/** These numbers make 24 with this sign, and not with the signs before it. */
export function needs(stones: readonly number[], sign: Sign, signs: readonly Sign[]): boolean {
  const upTo = signs.slice(0, signs.indexOf(sign) + 1);
  if (!solve(stones, { goal: GOAL, signs: upTo, all: true })) return false;
  return upTo.length === 1 || solve(stones, { goal: GOAL, signs: upTo.slice(0, -1), all: true }) === null;
}

export function planTwentyFour(rng: Rng, signs: Sign[], rounds: number): StonesRound[] {
  const used = new Set<string>();
  const largest = signs.includes('times') ? 10 : 12;
  return Array.from({ length: rounds }, (_, i) => {
    // The newest sign is only needed when children have got into it.
    const sign = signs[Math.max(0, signs.length - (progress(i, rounds) < 0.4 ? 2 : 1))];
    for (let tries = 0; tries < 400; tries++) {
      const stones = Array.from({ length: 4 }, () => rng.int(1, largest));
      const key = [...stones].sort((a, b) => a - b).join();
      if (used.has(key) || new Set(stones).size < 3 || !needs(stones, sign, signs)) continue;
      used.add(key);
      return { mode: 'twenty-four' as const, stones, goal: GOAL, signs };
    }
    return { mode: 'twenty-four' as const, stones: rng.shuffle(KNOWN[sign]), goal: GOAL, signs };
  });
}
