// Stones in the water. The friend stands on one of them and wants to get to another one.
import type { Rng } from '@zero1/core';

export const WAYS = ['near', 'far', 'ten'] as const;
/** `near`: up to six jumps. `far`: up to ten, also back. `ten`: first to the next ten, and then the rest. */
export type Way = (typeof WAYS)[number];

export interface JumpWish {
  way: Way;
  max: number;
  back: boolean;
  choices: number;
}

/** One question: from one stone to another. */
export interface Leg {
  from: number;
  to: number;
  jumps: number;
  choices: number[];
}

export interface JumpRound {
  mode: 'jump';
  /** The first and the last stone. */
  first: number;
  last: number;
  /** One leg, or two when it stops at the ten. */
  legs: Leg[];
  way: Way;
  answer: 'dice' | 'choose' | 'type';
  /** The picture that waits at the end. Null: a shell of our own. */
  goalId: string | null;
}

/** So many stones a phone has room for. */
export const MOST_STONES = 21;

const MOST: Record<Way, number> = { near: 6, far: 10, ten: 17 };

function legOf(rng: Rng, from: number, to: number, count: number, most: number): Leg {
  const jumps = Math.abs(to - from);
  const near = [jumps - 1, jumps + 1, jumps - 2, jumps + 2];
  const others = [...rng.shuffle(near.slice(0, 2)), ...rng.shuffle(near.slice(2)), ...rng.shuffle(Array.from({ length: most }, (_, i) => i + 1))];
  const usable = [...new Set(others)].filter((value) => value >= 1 && value <= most && value !== jumps);
  return { from, to, jumps, choices: rng.shuffle([jumps, ...usable.slice(0, count - 1)]) };
}

export function makeJump(rng: Rng, { way, max, back, choices }: JumpWish, progress: number): Pick<JumpRound, 'first' | 'last' | 'legs' | 'way'> {
  if (way === 'ten' && max >= 20) {
    // Not from a full ten, and always over the next one.
    const starts = Array.from({ length: max - 11 }, (_, i) => i + 2).filter((start) => start % 10 !== 0 && start % 10 !== 9);
    const start = progress < 0.3 ? rng.int(5, 8) : rng.pick(starts);
    const ten = Math.ceil(start / 10) * 10;
    const furthest = Math.min(max, start + MOST.ten, ten + (progress < 0.5 ? 9 : 15));
    const goal = rng.int(Math.min(ten + 2, furthest), furthest);
    return {
      way,
      first: Math.max(0, start - 1),
      last: Math.min(max, goal + 2),
      legs: [legOf(rng, start, ten, choices, 10), legOf(rng, ten, goal, choices, 15)],
    };
  }
  const most = Math.min(MOST[way], max);
  const least = way === 'near' ? 2 : 3;
  // From round to round the way gets longer.
  const jumps = Math.min(most, Math.max(least, Math.round(least + progress * (most - least - 1) + rng.next() * 2 - 0.5)));
  const goesBack = back && progress > 0.5 && rng.next() < 0.7;
  const low = progress === 0 ? 0 : rng.int(0, max - jumps);
  const [from, to] = goesBack ? [low + jumps, low] : [low, low + jumps];
  // Some stones more on both sides, so that somebody can jump too far.
  let [first, last] = [Math.max(0, low - 1), Math.min(max, low + jumps + 1)];
  const enough = way === 'near' ? 7 : 11;
  while (last - first + 1 < enough) {
    if (first === 0 || (last < max && last - from <= from - first)) last++;
    else first--;
  }
  return { way, first, last, legs: [legOf(rng, from, to, choices, way === 'near' ? 6 : 10)] };
}
