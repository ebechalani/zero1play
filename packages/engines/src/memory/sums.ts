// The sums of the cards. Every one of them has a result that no other one on the table has.
import type { Rng } from '@zero1/core';

export const OPERATIONS = ['plus', 'minus', 'times', 'divide'] as const;
export type Operation = (typeof OPERATIONS)[number];

export interface Sum {
  a: number;
  operation: Operation;
  b: number;
}

/** As it is written, always from left to right. */
export const SIGNS: Record<Operation, string> = { plus: '+', minus: '−', times: '×', divide: '÷' };
export const resultOf = ({ a, operation, b }: Sum): number => ({ plus: a + b, minus: a - b, times: a * b, divide: a / b })[operation];

/** Tables are learned as far as ten times ten. */
const TABLES = 10;
/** From here on, plus one and minus one are too easy. */
const GROWN = 20;

/** All sums of one kind in which no number is bigger than `upTo`, by their result. */
export function sumsUpTo(operation: Operation, upTo: number): Map<number, Sum[]> {
  const sums = new Map<number, Sum[]>();
  const add = (sum: Sum) => sums.set(resultOf(sum), [...(sums.get(resultOf(sum)) ?? []), sum]);
  if (operation === 'plus' || operation === 'minus') {
    const least = upTo >= GROWN ? 2 : 1;
    for (let a = least; a <= upTo - least; a++) {
      for (let b = least; a + b <= upTo; b++) add(operation === 'plus' ? { a, operation, b } : { a: a + b, operation, b });
    }
  } else {
    for (let a = 2; a <= TABLES; a++) {
      for (let b = 2; b <= TABLES && a * b <= upTo; b++) add(operation === 'times' ? { a, operation, b } : { a: a * b, operation, b });
    }
  }
  return sums;
}

interface Wishes {
  operations: readonly Operation[];
  upTo: number;
  pairs: number;
  rounds: number;
}

/** How many different results there are, and with them how many pairs can lie on one table. */
export const resultsIn = ({ operations, upTo }: Pick<Wishes, 'operations' | 'upTo'>): number => new Set(operations.flatMap((one) => [...sumsUpTo(one, upTo).keys()])).size;

/** The sums of every round. The kinds take turns, and a result comes back as late as possible. */
export function dealSums(rng: Rng, { operations, upTo, pairs, rounds }: Wishes): Sum[][] {
  const all = operations.map((one) => sumsUpTo(one, upTo));
  const before = new Set<number>();
  return Array.from({ length: rounds }, () => {
    const kinds = rng.shuffle(all);
    const here = new Set<number>();
    const round: Sum[] = [];
    for (let turn = 0, misses = 0; round.length < pairs && misses < kinds.length; turn++) {
      const kind = kinds[turn % kinds.length]!;
      const free = [...kind.keys()].filter((result) => !here.has(result));
      const fresh = free.filter((result) => !before.has(result));
      misses = free.length === 0 ? misses + 1 : 0;
      if (free.length === 0) continue;
      const result = rng.pick(fresh.length > 0 ? fresh : free);
      here.add(result);
      before.add(result);
      round.push(rng.pick(kind.get(result)!));
    }
    return round;
  });
}
