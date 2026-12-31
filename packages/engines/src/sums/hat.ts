// What goes into the hat and what comes out again.
import type { Rng } from '@zero1/core';
import { range } from './sums.ts';

export const HAT_STORIES = ['plus', 'minus', 'both'] as const;
export type HatStory = (typeof HAT_STORIES)[number];

/** So many go in, or come out when the number is below zero. */
export interface HatStep {
  kind: 0 | 1;
  count: number;
}
/** One colour, or everything together. */
export type HatAsk = 0 | 1 | 'all';

export interface HatRound {
  mode: 'hat';
  /** A picture each. Null is a star, yellow for the first kind and blue for the second. */
  kinds: (string | null)[];
  steps: HatStep[];
  asks: { of: HatAsk; answer: number; choices: number[] }[];
}

export const inHat = (steps: readonly HatStep[], of: HatAsk = 'all') => steps.reduce((sum, { kind, count }) => (of === 'all' || of === kind ? sum + count : sum), 0);

/** More than this at once cannot be seen at a glance. */
const HANDFUL = 5;

function story(rng: Rng, which: HatStory, hasColours: boolean, most: number, isLong: boolean): HatStep[] {
  const add = (kind: 0 | 1, count: number): HatStep => ({ kind, count });
  if (hasColours) {
    const first = rng.int(1, Math.min(HANDFUL, most - 1));
    const second = rng.int(1, Math.min(HANDFUL, most - first));
    const steps = [add(0, first), add(1, second)];
    const counts = [first, second];
    for (let i = 0; i < (isLong ? 2 : 1); i++) {
      const kind = (i === 0 ? rng.int(0, 1) : 1 - steps[2].kind) as 0 | 1;
      const room = Math.min(HANDFUL, most - counts[0] - counts[1]);
      const goesOut = counts[kind] > 1 && (which === 'minus' || (which === 'both' && (i === 0 || room < 1 || rng.next() < 0.5)));
      if (!goesOut && room < 1) break;
      const count = goesOut ? -rng.int(1, counts[kind] - 1) : rng.int(1, room);
      counts[kind] += count;
      steps.push(add(kind, count));
    }
    return steps;
  }
  if (which === 'plus') {
    const total = rng.int(isLong ? 3 : 2, most);
    if (isLong) {
      const [a, b] = rng.sample(range(1, total - 1), 2).sort((x, y) => x - y);
      return [a, b - a, total - b].map((count) => add(0, count));
    }
    const first = rng.int(1, total - 1);
    return [add(0, first), add(0, total - first)];
  }
  if (which === 'minus') {
    const first = rng.int(3, Math.max(3, most));
    const gone = rng.int(1, first - 1);
    if (isLong && gone > 1) {
      const once = rng.int(1, gone - 1);
      return [add(0, first), add(0, -once), add(0, once - gone)];
    }
    return [add(0, first), add(0, -gone)];
  }
  const first = rng.int(2, most - 1);
  const second = rng.int(1, most - first);
  const steps = [add(0, first), add(0, second), add(0, -rng.int(1, first + second - 1))];
  // Out first and in afterwards is another thing to think about.
  return isLong ? [steps[0], add(0, -rng.int(1, first - 1)), add(0, second)] : steps;
}

/** Numbers in a row around the answer. The right one may stand at every place. */
function choicesNear(rng: Rng, answer: number, count: number): number[] {
  const first = rng.int(Math.max(0, answer - count + 1), answer);
  return range(first, first + count - 1);
}

export interface HatPlan {
  story: HatStory;
  hasColours: boolean;
  most: number;
  choices: number;
  rounds: number;
}

/** `pictures` are what lies ready. Without any, stars go into the hat. */
export function planHat(rng: Rng, { story: which, hasColours, most, choices, rounds }: HatPlan, pictures: readonly string[]): HatRound[] {
  const seen = new Set<string>();
  const order = rng.shuffle(pictures);
  return range(0, rounds - 1).map((i): HatRound => {
    const isLong = i >= Math.ceil(rounds / 2);
    let steps = story(rng, which, hasColours, most, isLong);
    for (let turn = 0; turn < 40 && seen.has(JSON.stringify(steps)); turn++) steps = story(rng, which, hasColours, most, isLong);
    seen.add(JSON.stringify(steps));
    const first = order.length > 0 ? order[i % order.length] : null;
    const second = order.length > 1 ? order[(i + 1) % order.length] : null;
    // First everything together, then one colour, and in the end both of them.
    const asks: HatAsk[] = !hasColours || i < rounds / 3 ? ['all'] : i < (rounds * 2) / 3 ? [rng.int(0, 1) as 0 | 1] : [0, 1];
    return {
      mode: 'hat',
      kinds: hasColours ? [first, second] : [first],
      steps,
      asks: asks.map((of) => ({ of, answer: inHat(steps, of), choices: choicesNear(rng, inHat(steps, of), choices) })),
    };
  });
}
