// What stands on both sides of the sign: numbers, sums or decimal numbers.
import type { Rng } from '@zero1/core';
import { deal } from './groups.ts';

export const SUM_SIGNS = ['plus', 'minus', 'times'] as const;
export type SumSign = (typeof SUM_SIGNS)[number];
export const KINDS = ['numbers', 'sums', 'decimals'] as const;
export type Kind = (typeof KINDS)[number];
/** Read from left to right: 3 is `less` than 5. */
export const RELATIONS = ['less', 'equal', 'greater'] as const;
export type Relation = (typeof RELATIONS)[number];
/** A number to compare can be this high. */
export const HEIGHTS = [10, 20, 100, 1000] as const;
export type Height = (typeof HEIGHTS)[number];

export interface Sum {
  a: number;
  sign: SumSign;
  b: number;
}
export interface Value {
  /** Whole, tenths or hundredths, as `per` says: 35 with 100 is 0.35. */
  value: number;
  per: 1 | 10 | 100;
  /** The number is not written, only a sum that makes it. */
  sum: Sum | null;
}

export interface SignRound {
  mode: 'sign';
  left: Value;
  right: Value;
  answer: Relation;
  /** Every number has its dots below it. */
  hasDots: boolean;
}

export interface SignLevel {
  max: Height;
  dots: boolean;
  kinds: readonly Kind[];
}

/** In hundredths, so that everything can be compared without fractions. */
export const hundredths = ({ value, per }: Pick<Value, 'value' | 'per'>) => value * (100 / per);
export const relationOf = (left: Value, right: Value): Relation => {
  const difference = hundredths(left) - hundredths(right);
  return difference < 0 ? 'less' : difference > 0 ? 'greater' : 'equal';
};
export const resultOf = ({ a, sign, b }: Sum) => (sign === 'plus' ? a + b : sign === 'minus' ? a - b : a * b);

type Pair = [smaller: Value, bigger: Value];
const whole = (value: number): Value => ({ value, per: 1, sum: null });

/** The smaller number comes first. Towards the end they look more and more alike. */
function twoNumbers(rng: Rng, max: Height, progress: number): [number, number] {
  if (max <= 20) {
    const widest = Math.max(1, Math.round((max - 1) * 0.7 * (1 - progress)));
    const gap = rng.int(Math.max(1, Math.ceil(widest / 2)), widest);
    const small = rng.int(1, max - gap);
    return [small, small + gap];
  }
  const trick = progress < 0.3 ? 'far' : rng.pick(max === 1000 ? (['near', 'swapped', 'longer'] as const) : (['near', 'swapped'] as const));
  if (trick === 'longer') return [rng.int(76, 99), rng.int(100, 131)];
  const front = max === 1000 ? rng.int(1, 9) * 100 : 0;
  if (trick === 'near') {
    const tens = rng.int(1, 9) * 10;
    const [a, b] = rng.sample([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 2).sort((x, y) => x - y);
    return [front + tens + a, front + tens + b];
  }
  if (trick === 'swapped') {
    const [a, b] = rng.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 2).sort((x, y) => x - y);
    return [front + a * 10 + b, front + b * 10 + a];
  }
  const step = max / 10;
  const low = rng.int(1, 6);
  const high = rng.int(low + 2, 9);
  return [low * step + rng.int(0, step - 1), high * step + rng.int(0, step - 1)];
}

/** Sums with every result up to the limit. In a table the factors are 2 to 10. */
function sumFor(rng: Rng, value: number, signs: readonly SumSign[], limit: number, not?: Sum): Sum | null {
  const ways = signs.flatMap((sign): Sum[] => {
    if (sign === 'times') return Array.from({ length: 9 }, (_, i) => i + 2).filter((a) => value % a === 0 && value / a >= 2 && value / a <= 10).map((a) => ({ a, sign, b: value / a }));
    if (sign === 'plus') {
      if (value < 2) return [];
      const a = rng.int(1, value - 1);
      return [{ a, sign, b: value - a }];
    }
    if (value >= limit) return [];
    const b = rng.int(1, limit - value);
    return [{ a: value + b, sign, b }];
  });
  // 4 + 5 and 5 + 4 would be too easy to see through.
  const isTwin = (sum: Sum) => not !== undefined && sum.sign === not.sign && [sum.a, sum.b].sort().join() === [not.a, not.b].sort().join();
  const free = ways.filter((sum) => !isTwin(sum));
  return free.length === 0 ? null : rng.pick(free);
}

/** Two numbers, of which one or both hide in a sum. */
function twoSums(rng: Rng, signs: readonly SumSign[], isDraw: boolean, progress: number): Pair {
  const limit = progress < 0.6 ? 20 : 50;
  const hasTwo = progress >= 0.5;
  const least = progress < 0.6 ? 4 : 12;
  for (;;) {
    const small = rng.int(least, limit - 1);
    const big = isDraw ? small : Math.min(limit, small + rng.int(1, progress < 0.3 ? 5 : 3));
    const values: Value[] = [whole(small), whole(big)];
    const first = hasTwo ? 0 : rng.int(0, 1);
    const one = sumFor(rng, values[first].value, signs, limit);
    if (!one) continue;
    values[first].sum = one;
    if (hasTwo) {
      const other = sumFor(rng, big, signs, limit, one);
      if (!other) continue;
      values[1].sum = other;
    }
    return [values[0], values[1]];
  }
}

/** 0.5 and 0.35: the longer number is not always the bigger one. */
function twoDecimals(rng: Rng, isDraw: boolean, progress: number): Pair {
  const ones = progress < 0.3 ? 0 : rng.int(0, 9);
  const tenths = rng.int(2, 9);
  const short: Value = { value: ones * 10 + tenths, per: 10, sum: null };
  const long = (value: number): Value => ({ value, per: 100, sum: null });
  if (isDraw) return rng.shuffle([short, long(short.value * 10)]) as Pair;
  if (progress < 0.3) return [{ ...short, value: ones * 10 + rng.int(1, tenths - 1) }, short];
  const cut = rng.int(1, 9);
  return rng.next() < 0.6 ? [long((short.value - rng.int(1, 2)) * 10 + cut), short] : [short, long(short.value * 10 + cut)];
}

export function planSigns(rng: Rng, { max, dots, kinds }: SignLevel, signs: readonly SumSign[], count: number): SignRound[] {
  const answers = deal(rng, RELATIONS, count);
  // The first round shows the mouth wide open.
  if (answers[0] === 'equal') {
    const open = answers.findIndex((answer) => answer !== 'equal');
    if (open > 0) [answers[0], answers[open]] = [answers[open], answers[0]];
  }
  let before = '';
  return answers.map((answer, i): SignRound => {
    // First all numbers, then all sums, and each kind gets harder on its own.
    const at = Math.floor((i * kinds.length) / count);
    const from = Math.ceil((at * count) / kinds.length);
    const own = Math.ceil(((at + 1) * count) / kinds.length) - from;
    const progress = own > 1 ? (i - from) / (own - 1) : 0;
    const make = (): Pair => {
      if (kinds[at] === 'sums') return twoSums(rng, signs, answer === 'equal', progress);
      if (kinds[at] === 'decimals') return twoDecimals(rng, answer === 'equal', progress);
      const [small, big] = twoNumbers(rng, max, progress);
      const equal = rng.pick([small, big]);
      return answer === 'equal' ? [whole(equal), whole(equal)] : [whole(small), whole(big)];
    };
    let pair = make();
    for (let tries = 0; tries < 8 && JSON.stringify(pair) === before; tries++) pair = make();
    before = JSON.stringify(pair);
    const [left, right] = answer === 'greater' || (answer === 'equal' && rng.next() < 0.5) ? [pair[1], pair[0]] : pair;
    return { mode: 'sign', left, right, answer, hasDots: dots && max <= 20 && kinds[at] === 'numbers' };
  });
}
