// Lays out gardens: enough stones that fit, and others that somebody could really take for them.
import type { Rng } from '@zero1/core';
import { factorsOf, fits, isPrime, numberStone, sumsMaking, type Quest, type Rule, type Sign, type Stone } from './stones.ts';

export interface GardenRound extends Quest {
  /** Lying. An upright screen turns the garden around. */
  cols: number;
  rows: number;
  stones: Stone[];
  /** Where the friend stands at the beginning: on a stone that does not fit. */
  start: number;
  /** A sleepy snail strolls around. */
  hasSnail: boolean;
  /** For everything else that is up to chance: the way of the snail, the flowers. */
  seed: number;
}

export interface GardenWish {
  rule: Rule;
  cols: number;
  rows: number;
  signs: readonly Sign[];
  /** The largest number in a sum. */
  upTo: number;
  /** The result to look for, or 0 for a new one in every garden. */
  target: number;
  tables: readonly number[];
  wholes: readonly number[];
  primesUpTo: number;
  hasSnail: boolean;
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
const between = (from: number, to: number, share: number) => Math.round(from + (to - from) * share);

/** Tables from the easiest to the hardest. */
const EASE = [10, 5, 2, 3, 4, 6, 11, 9, 8, 7, 12];

/** One from every pool, again and again. */
function takeTurns<T>(pools: readonly (readonly T[])[]): T[] {
  const longest = Math.max(0, ...pools.map(({ length }) => length));
  return range(0, longest - 1).flatMap((i) => pools.flatMap((pool) => (i < pool.length ? [pool[i]] : [])));
}

/** So many of them. Nothing comes twice before everything was there. */
function fill<T>(rng: Rng, items: readonly T[], count: number): T[] {
  const taken = items.slice(0, count);
  while (taken.length < count && items.length > 0) taken.push(...rng.shuffle(items).slice(0, count - taken.length));
  return taken;
}

/** False for 13 when there is nothing but times. */
export const canMake = ({ signs, upTo, target }: Pick<GardenWish, 'signs' | 'upTo' | 'target'>) => target === 0 || signs.some((sign) => sumsMaking(target, sign, Math.max(upTo, target)).length > 0);

const sumsOf = (value: number, { signs, upTo }: GardenWish) => signs.map((sign) => sumsMaking(value, sign, upTo));

/** Sums that make this number, all kinds of them in turn. */
const making = (rng: Rng, value: number, wish: GardenWish) => takeTurns(rng.shuffle(sumsOf(value, wish)).map((pool) => rng.shuffle(pool)));

/** Sums that nearly make this number. */
function nearly(rng: Rng, value: number, wish: GardenWish, reach: number, count: number): Stone[] {
  const share = Math.ceil(count / wish.signs.length);
  const pools = wish.signs.map((sign) => {
    let pool: Stone[] = [];
    for (let far = reach; far <= 100 && pool.length < share; far += 2) {
      const others = range(value - far, value + far).filter((other) => other !== value);
      pool = takeTurns(rng.shuffle(others).map((other) => rng.shuffle(sumsMaking(other, sign, wish.upTo))));
    }
    return pool;
  });
  return takeTurns(rng.shuffle(pools));
}

/** Results that can be made in many ways, with every kind of sum. */
function targetsOf(wish: GardenWish, count: number): number[] {
  const { upTo, signs } = wish;
  const all = range(upTo <= 10 ? 5 : upTo <= 20 ? 8 : 10, Math.min(upTo, 40)).map((value) => ({ value, pools: sumsOf(value, wish) }));
  const ways = (pools: Stone[][]) => pools.reduce((sum, { length }) => sum + length, 0);
  const rich = all.filter(({ pools }) => ways(pools) >= count && pools.every(({ length }) => length >= (signs.length > 1 ? 3 : 2)));
  if (rich.length > 0) return rich.map(({ value }) => value);
  // Only times and small numbers: better the same sum twice than nothing.
  const most = Math.max(...all.map(({ pools }) => ways(pools)));
  return all.filter(({ pools }) => ways(pools) === most).map(({ value }) => value);
}

/** The numbers above the gardens, one after the other, from the easiest to the hardest. */
function numbersFor(rng: Rng, wish: GardenWish, count: number, rounds: number, shuffle: boolean): number[] {
  const { rule, target, tables, wholes } = wish;
  if (rule === 'primes') return Array<number>(rounds).fill(0);
  const isSum = rule === 'equal' || rule === 'not-equal';
  if (isSum && target > 0) return Array<number>(rounds).fill(target);
  const all = isSum ? targetsOf(wish, count) : rule === 'multiples' ? tables : wholes;
  const rank = rule === 'multiples' ? (value: number) => EASE.indexOf(value) : (value: number) => value;
  const numbers: number[] = [];
  while (numbers.length < rounds) numbers.push(...(shuffle ? rng.sample(all, rounds - numbers.length) : all.slice(0, rounds - numbers.length)));
  return shuffle ? numbers.sort((a, b) => rank(a) - rank(b)) : numbers;
}

/** Numbers that do not fit, from as small a range as possible. */
function others(quest: Quest, from: number, to: number, count: number): number[] {
  const found: number[] = [];
  for (let value = from; value <= 100 && (value <= to || found.length < count); value++) if (!fits(quest, numberStone(value))) found.push(value);
  return found;
}

function stonesFor(rng: Rng, quest: Quest, wish: GardenWish, count: number, share: number): { right: Stone[]; wrong: Stone[] } {
  const { rule, number } = quest;
  const rest = wish.cols * wish.rows - count;
  if (rule === 'equal' || rule === 'not-equal') {
    const reach = between(6, 3, share);
    if (rule === 'equal') return { right: fill(rng, making(rng, number, wish), count), wrong: fill(rng, nearly(rng, number, wish, reach, rest), rest) };
    return { right: fill(rng, nearly(rng, number, wish, reach, count), count), wrong: fill(rng, making(rng, number, wish), rest) };
  }
  const pick = (right: number[], wrong: number[], traps: number[]) => {
    const chosen = rng.sample(right, count);
    const missing = rest + count - chosen.length;
    const first = rng.sample(traps, Math.min(traps.length, Math.ceil(missing * 0.4)));
    const more = rng.shuffle(wrong.filter((value) => !first.includes(value)));
    return { right: chosen.map(numberStone), wrong: fill(rng, [...first, ...more], missing).map(numberStone) };
  };
  if (rule === 'multiples') {
    const right = range(1, share < 0.5 ? 10 : 12).map((times) => times * number).filter((value) => value <= 100);
    const wrong = others(quest, 1, Math.max(24, right.at(-1)! + 3), Math.ceil(rest * 1.2));
    // Neighbours, and numbers with the same digit at the end: 13 looks like 3.
    return pick(right, wrong, wrong.filter((value) => [1, number - 1].includes(value % number) || value % 10 === number % 10));
  }
  if (rule === 'factors') {
    const wrong = others(quest, 2, number, Math.ceil(rest * 1.1));
    // What shares a factor with it looks right, and so does twice the number.
    return pick(factorsOf(number), wrong, wrong.filter((value) => value === number * 2 || (value < number && factorsOf(value).some((factor) => factor > 1 && number % factor === 0))));
  }
  const limit = between(Math.min(wish.primesUpTo, 30 + wish.primesUpTo * 0.3), wish.primesUpTo, share);
  const wrong = others(quest, 1, limit, rest);
  const { right, wrong: composite } = pick(range(2, limit).filter(isPrime), wrong.filter((value) => value > 1), wrong.filter((value) => value % 2 === 1 && value > 1));
  // Whether 1 is a prime number is a question for everybody.
  return { right, wrong: [numberStone(1), ...composite.slice(1)] };
}

/** How many stones fit: 5 or 6 in a small garden, up to 9 in the largest. */
function countsFor(stones: number): [number, number] {
  if (stones <= 20) return [5, 6];
  return stones <= 30 ? [6, 8] : [7, 9];
}

export function planGardens(rng: Rng, wish: GardenWish, rounds: number, shuffle: boolean): GardenRound[] {
  const { rule, cols, rows, hasSnail } = wish;
  const [least, most] = countsFor(cols * rows);
  // Whoever asks for a number gets it, also when it is above the limit, or when its sums need another sign.
  const wished = { ...wish, upTo: Math.max(wish.upTo, wish.target), signs: canMake(wish) ? wish.signs : [...wish.signs, 'plus' as const] };
  // Where nearly everything makes the number, the same few sums again and again would give it away.
  const ways = rule === 'not-equal' ? Math.floor((cols * rows - least) / 2) : least;
  return numbersFor(rng, wished, ways, rounds, shuffle).map((number, i): GardenRound => {
    const share = rounds > 1 ? i / (rounds - 1) : 0;
    const quest: Quest = { rule, number };
    const { right, wrong } = stonesFor(rng, quest, wished, between(least, most, share), share);
    const stones = rng.shuffle([...right, ...wrong]);
    const resting = range(0, stones.length - 1).filter((stone) => !fits(quest, stones[stone]));
    return { ...quest, cols, rows, stones, start: rng.pick(resting), hasSnail, seed: rng.int(1, 2 ** 31 - 1) };
  });
}
