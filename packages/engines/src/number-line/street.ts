// Houses in a street, and some of them have lost their number.
import type { Rng } from '@zero1/core';

export interface StreetWish {
  max: number;
  steps: number[];
  /** Houses in the street: 3 to 5. */
  houses: number;
  /** Empty houses at most: 1 or 2. */
  gaps: number;
  choices: number;
}

export interface StreetRound {
  mode: 'neighbours';
  /** The number of every house, from left to right. */
  houses: number[];
  /** Which houses are empty: places in `houses`. */
  gaps: number[];
  step: number;
  choices: number[];
  answer: 'choose' | 'type';
}

/** The rule of the street can be seen: two neighbours still have their numbers, or the empty house stands between two. */
export function isFair(houses: number, gaps: readonly number[]): boolean {
  const has = (i: number) => i >= 0 && i < houses && !gaps.includes(i);
  return Array.from({ length: houses }, (_, i) => i).some((i) => (has(i) && has(i + 1)) || (houses === 3 && has(0) && has(2)));
}

/** What is read out in the end: the street, or only the number and who lives beside it when the whole street would take too long. */
export function toldAfter(houses: readonly number[], found: number): number[] {
  if (houses.at(-1)! <= 100 && houses.length <= 4) return [...houses];
  const first = Math.min(Math.max(found - 1, 0), houses.length - 2);
  return houses.slice(first, first + (houses.at(-1)! <= 100 ? 3 : 2));
}

/** After is easiest, then before, then between. */
function chooseGaps(rng: Rng, { houses, gaps }: StreetWish, progress: number): number[] {
  const inside = Array.from({ length: houses - 2 }, (_, i) => i + 1);
  // With one number left nobody could see how the street goes on.
  if (gaps < 2 || houses < 4 || progress < 0.5) return [progress < 0.3 ? houses - 1 : progress < 0.6 ? 0 : rng.pick(inside)];
  const pairs = Array.from({ length: houses }, (_, a) => Array.from({ length: houses }, (_, b) => [a, b])).flat();
  return rng.pick(pairs.filter(([a, b]) => a < b && isFair(houses, [a, b])));
}

/** Where the street begins. Every second time it crosses a full ten or hundred, because that is the interesting part. */
function chooseStart(rng: Rng, { max, houses }: StreetWish, step: number, progress: number): number {
  const way = (houses - 1) * step;
  // Counting in fives begins at a five, and later in tens also at 7: 7, 17, 27.
  const offset = step === 1 || progress < 0.6 || step === 5 ? 0 : rng.int(0, step - 1);
  const starts: number[] = [];
  for (let start = offset === 0 ? step : offset; start + way <= max; start += step) starts.push(start);
  const ten = max > 100 ? 100 : 10;
  const crossing = starts.filter((start) => max > 10 && start % ten !== 0 && Math.floor(start / ten) < Math.floor((start + way) / ten));
  return rng.pick(crossing.length > 0 && rng.next() < 0.5 ? crossing : starts);
}

/** What could be mixed up: a little too far, the wrong step, digits the other way round. */
function chooseNumbers(rng: Rng, houses: number[], gaps: number[], step: number, { choices, max }: StreetWish): number[] {
  const wanted = gaps.map((gap) => houses[gap]);
  const turned = (value: number) => Number([...String(value)].reverse().join(''));
  const near = wanted.flatMap((value) => [value + step, value - step, value + 2 * step, value - 2 * step]);
  const far = wanted.flatMap((value) => [value + 1, value - 1, value + 10, value - 10, turned(value), value + 3, value - 3, value + 4, value - 4, value + 5, value - 5]);
  const isPossible = (value: number) => value >= 0 && value <= Math.max(max, 12) && !houses.includes(value);
  const others = [...new Set([...rng.shuffle(near.filter(isPossible)), ...rng.shuffle(far.filter(isPossible))])];
  return rng.shuffle([...wanted, ...others.slice(0, Math.max(1, choices - wanted.length))]);
}

export function makeStreet(rng: Rng, wish: StreetWish, progress: number): Omit<StreetRound, 'mode' | 'answer'> {
  // The steps come one after the other: 1, then 2, then 5.
  const fitting = wish.steps.filter((step) => step * wish.houses <= wish.max);
  const steps = fitting.length > 0 ? fitting : [1];
  const step = steps[Math.min(steps.length - 1, Math.floor(progress * steps.length))];
  const start = chooseStart(rng, wish, step, progress);
  const houses = Array.from({ length: wish.houses }, (_, i) => start + i * step);
  const gaps = chooseGaps(rng, wish, progress);
  return { houses, gaps, step, choices: chooseNumbers(rng, houses, gaps, step, wish) };
}
