// Three ways to become friends with ten: fill it up, find it in a row of numbers, and stop there on the way.
import type { Rng } from '@zero1/core';
import { range } from './sums.ts';

export const TEN_WAYS = ['friends', 'pairs', 'split'] as const;
export type TenWay = (typeof TEN_WAYS)[number];

/** 7 + ? = 10, or ? + 7 = 10. */
export interface FriendsRound {
  mode: 'ten';
  way: 'friends';
  have: number;
  answer: number;
  /** The empty place stands in front. */
  isFirst: boolean;
  choices: number[];
}
/** 7 + 5 + 3: two of them make ten. */
export interface PairsRound {
  mode: 'ten';
  way: 'pairs';
  numbers: number[];
  answer: number;
}
/** 8 + 6 = 8 + 2 + 4 = 14 */
export interface SplitRound {
  mode: 'ten';
  way: 'split';
  a: number;
  b: number;
  /** What is missing to the next ten, and what stays of the second number. */
  fill: number;
  rest: number;
  answer: number;
}
export type TenRound = FriendsRound | PairsRound | SplitRound;

/** Takes from the pile until it is empty, and only then begins again. */
function deal<T>(rng: Rng, cards: readonly T[], count: number): T[] {
  const dealt: T[] = [];
  while (dealt.length < count) dealt.push(...rng.shuffle(cards));
  return dealt.slice(0, count);
}

function friends(rng: Rng, count: number): FriendsRound[] {
  return deal(rng, range(1, 9), count)
    .sort((a, b) => b - a)
    .map((have, i) => {
      const answer = 10 - have;
      const wrong = rng.sample(range(1, 9).filter((value) => value !== answer && Math.abs(value - answer) <= 3), 3);
      return { mode: 'ten', way: 'friends', have, answer, isFirst: i >= count / 2 && rng.next() < 0.5, choices: [answer, ...wrong].sort((a, b) => a - b) };
    });
}

export const isTen = (a: number, b: number) => a + b === 10;
/** How many pairs of these numbers make ten. */
export const tensIn = (numbers: readonly number[]) => numbers.flatMap((a, i) => numbers.slice(i + 1).filter((b) => isTen(a, b))).length;

function row(rng: Rng, kind: 'three' | 'four' | 'two tens'): number[] {
  const first = rng.int(1, 9);
  const others = range(1, 9).filter((value) => value !== first && value !== 10 - first);
  if (kind === 'three') {
    const second = rng.pick(others);
    const [a, b] = rng.shuffle([first, 10 - first]);
    // Mostly the friends stand apart. Those who stand together are easy to find.
    return rng.next() < 0.7 ? [a, second, b] : rng.shuffle([a, b, second]);
  }
  const rests = others.flatMap((one) => others.filter((other) => (kind === 'two tens' ? one + other === 10 : one + other < 10)).map((other) => [one, other]));
  return rng.shuffle([first, 10 - first, ...rng.pick(rests)]);
}

function pairs(rng: Rng, count: number): PairsRound[] {
  const seen = new Set<string>();
  return range(0, count - 1).map((i) => {
    const kind = i < count / 2 ? 'three' : (i - Math.ceil(count / 2)) % 2 === 0 ? 'two tens' : 'four';
    let numbers = row(rng, kind);
    for (let turn = 0; turn < 20 && (seen.has(key(numbers)) || (kind === 'two tens') !== (tensIn(numbers) === 2)); turn++) numbers = row(rng, kind);
    seen.add(key(numbers));
    return { mode: 'ten', way: 'pairs', numbers, answer: numbers.reduce((sum, value) => sum + value) };
  });
}
const key = (numbers: readonly number[]) => [...numbers].sort((a, b) => a - b).join(' ');

function split(rng: Rng, count: number): SplitRound[] {
  const ways = range(6, 9).flatMap((a) => range(11 - a, 9).map((b) => ({ a, b })));
  return deal(rng, ways, count).map(({ a: ones, b }, i) => {
    // The second half goes over a higher ten.
    const a = ones + (i < count / 2 ? 0 : rng.int(1, 8) * 10);
    const fill = 10 - ones;
    return { mode: 'ten', way: 'split', a, b, fill, rest: b - fill, answer: a + b };
  });
}

export function planTen(rng: Rng, way: TenWay, count: number): TenRound[] {
  return way === 'friends' ? friends(rng, count) : way === 'pairs' ? pairs(rng, count) : split(rng, count);
}
