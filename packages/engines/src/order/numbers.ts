// Numbers for one train. Everything is counted in small whole steps, so that 0.1 + 0.2 never becomes 0.30000000000000004.
import type { Rng } from '@zero1/core';

export type NumberKind = 'whole' | 'negative' | 'decimal';

export interface NumberWish {
  count: number;
  /** The largest number. Decimal numbers go up to a tenth of it. */
  max: number;
  kind: NumberKind;
  /** How hard it may be, from 0 for the first round to 1 for the last one. */
  effort: number;
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** One number from each of `count` equal parts, so that they are far apart. */
function spread(rng: Rng, from: number, to: number, count: number): number[] {
  const part = (to - from + 1) / count;
  return Array.from({ length: count }, (_, i) => rng.int(Math.ceil(from + i * part), Math.max(Math.ceil(from + i * part), Math.ceil(from + (i + 1) * part) - 1)));
}

/** Numbers that are easily mixed up, because they are written with the same digits: 34, 43, 37, 73. */
function lookalikes(rng: Rng, max: number): number[] {
  const digits = rng.sample(range(1, 9), 3);
  const pairs = digits.flatMap((a) => digits.filter((b) => b !== a).map((b) => [a, b, digits.find((c) => c !== a && c !== b)!]));
  return max < 1000 ? pairs.map(([a, b]) => a * 10 + b) : pairs.flatMap(([a, b, c]) => [a * 100 + b * 10 + c, a * 100 + b * 10, a * 100 + b]);
}

/** 3.4, 3.04, 3.14, 3.41 … or, with one place, the neighbours of a whole number: 2.9, 3, 3.1. */
function closeDecimals(rng: Rng, max: number, scale: number): number[] {
  const whole = rng.int(1, Math.max(1, Math.min(9, max / scale - 2)));
  if (scale === 10) return range(whole * 10 - 5, whole * 10 + 5).filter((value) => value >= 0 && value <= max);
  const [a, b] = rng.sample(range(1, 9), 2);
  return [a * 10, a, a * 10 + b, b * 10 + a, b * 10, b, a * 11, b * 11, 0].map((part) => whole * 100 + part);
}

/** Different numbers, from small to large. */
export function drawNumbers(rng: Rng, { count, max: largest, kind, effort }: NumberWish): number[] {
  const scale = kind === 'decimal' ? (largest >= 1000 ? 100 : 10) : 1;
  const max = Math.max(count, kind === 'decimal' ? Math.round((largest / 10) * scale) : largest);
  const min = kind === 'negative' ? -max : kind === 'decimal' ? 0 : 1;
  const isHard = effort > 0.5;

  let pool: number[] = [];
  if (kind === 'negative' && isHard) {
    // The larger the digits, the smaller the number: that is what has to be understood.
    const sizes = rng.sample(range(1, Math.min(max, 30)), Math.ceil(count / 2));
    pool = [0, ...sizes.flatMap((size) => [size, -size])];
    // Some of them are below zero in any case.
    const below = rng.sample(sizes, Math.floor(count / 2)).map((size) => -size);
    pool = [...below, ...rng.sample(pool.filter((value) => !below.includes(value)), count - below.length)];
  } else if (kind === 'decimal' && isHard) pool = closeDecimals(rng, max, scale);
  else if (kind === 'whole' && isHard && max >= 100) pool = lookalikes(rng, max);
  else if (kind === 'whole' && max <= 20) {
    if (effort === 0) pool = range(1, count);
    else if (!isHard) {
      const first = rng.int(1, max - count + 1);
      pool = range(first, first + count - 1);
    } else pool = range(min, max);
  } else pool = spread(rng, min, max, count);

  const chosen = new Set(rng.sample(pool, count));
  // A pool can be too small for a very long train.
  while (chosen.size < count) chosen.add(rng.int(min, max));
  return [...chosen].sort((a, b) => a - b).map((value) => value / scale);
}
