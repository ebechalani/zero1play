// Sums that get harder one after the other, and wrong answers that somebody could really have thought of.
import type { Rng } from '@zero1/core';

export const SIGNS = ['plus', 'minus', 'times', 'divided'] as const;
export type Sign = (typeof SIGNS)[number];
export const SIGN: Record<Sign, string> = { plus: '+', minus: '−', times: '×', divided: '÷' };

export interface Sum {
  a: number;
  sign: Sign;
  b: number;
  answer: number;
}

export interface SumLimits {
  signs: readonly Sign[];
  /** The largest number in plus and minus. */
  upTo: number;
  /** For times and divided by. */
  tables: readonly number[];
}

export const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** How hard it is to put two numbers together. Taking one of them away again is as hard. */
function stepOfPlus(a: number, b: number): number {
  const [small, large] = a < b ? [a, b] : [b, a];
  const ones = (a % 10) + (b % 10);
  if (large < 10) return a + b > 10 ? 4 : a + b === 10 ? 2 : a === b || small === 1 ? 0 : 1;
  if (small < 10) return ones > 10 ? 5 : ones === 10 ? 4 : large % 10 === 0 ? 2 : 3;
  if (a % 10 === 0 && b % 10 === 0) return 2;
  return ones > 10 ? 7 : a % 10 === 0 || b % 10 === 0 ? 4 : 6;
}

const isEasyTable = (n: number) => n <= 2 || n === 5 || n === 10;
function stepOfTimes(a: number, b: number): number {
  if (isEasyTable(a) || isEasyTable(b)) return 0;
  const small = Math.min(a, b);
  return Math.max(a, b) <= 4 ? 1 : small <= 4 ? 2 : 3;
}

interface Candidate extends Sum {
  step: number;
}

/** Every sum with this sign. The large numbers of a level would be boring if they were all as small as at the level before. */
function pool(sign: Sign, { upTo, tables }: SumLimits): Candidate[] {
  if (sign === 'plus' || sign === 'minus') {
    const isLarge = upTo > 10;
    const least = isLarge ? Math.ceil(upTo * 0.3) : 2;
    const one = isLarge ? 2 : 1;
    return range(least, upTo).flatMap((total) =>
      range(one, total - one).map((b): Candidate => {
        const [a, answer] = sign === 'plus' ? [total - b, total] : [total, total - b];
        return { a, sign, b, answer, step: stepOfPlus(total - b, b) };
      }),
    );
  }
  return tables.flatMap((table) =>
    // Times one is only there when one table has to fill a whole flight.
    range(tables.length > 1 ? 2 : 1, 10).flatMap((other): Candidate[] => {
      const step = stepOfTimes(table, other);
      if (sign === 'divided') return table === 1 ? [] : [{ a: table * other, sign, b: table, answer: other, step }];
      return [
        { a: table, sign, b: other, answer: table * other, step },
        { a: other, sign, b: table, answer: table * other, step },
      ];
    }),
  );
}

/** 3 + 4 and 4 + 3 are the same for whoever calculates. */
export const keyOf = ({ a, sign, b }: Sum) => (sign === 'plus' || sign === 'times' ? `${sign} ${Math.min(a, b)} ${Math.max(a, b)}` : `${sign} ${a} ${b}`);

/** So many sums with one sign, from the easiest to the hardest. Nothing comes twice before everything was there. */
function ladder(rng: Rng, sign: Sign, limits: SumLimits, count: number, used: Set<string>): Sum[] {
  const all = pool(sign, limits);
  if (all.length === 0) return [];
  const steps = [...new Set(all.map(({ step }) => step))].sort((a, b) => a - b);
  let before: number | null = null;
  return range(0, count - 1).map((i): Sum => {
    const wanted = Math.min(steps.length - 1, Math.floor((i * steps.length) / count));
    const fresh = () => all.filter((sum) => !used.has(keyOf(sum)));
    let left = fresh();
    if (left.length === 0) {
      for (const sum of all) used.delete(keyOf(sum));
      left = fresh();
    }
    const distance = ({ step }: Candidate) => Math.abs(steps.indexOf(step) - wanted);
    const nearest = Math.min(...left.map(distance));
    const close = left.filter((sum) => distance(sum) === nearest);
    // The same answer twice in a row looks like a mistake of the game.
    const others = close.filter(({ answer }) => answer !== before);
    const { a, b, answer } = rng.pick(others.length > 0 ? others : close);
    used.add(keyOf({ a, sign, b, answer }));
    before = answer;
    return { a, sign, b, answer };
  });
}

/** The sums of a flight or of a sheet of paper. `taken` were there already. */
export function makeSums(rng: Rng, limits: SumLimits, count: number, taken: readonly Sum[] = []): Sum[] {
  const signs = limits.signs.filter((sign) => sign !== 'divided' || limits.tables.some((table) => table > 1));
  const known = signs.length > 0 ? signs : (['times'] as const);
  // Every sign takes its turn, in another order each time.
  const turns: Sign[] = [];
  while (turns.length < count) turns.push(...rng.shuffle(known));
  turns.length = count;
  const used = new Set(taken.map(keyOf));
  const ladders = new Map(known.map((sign) => [sign, ladder(rng, sign, limits, turns.filter((turn) => turn === sign).length, used)]));
  return turns.map((sign) => ladders.get(sign)!.shift()!);
}

/** What comes out when somebody slips by one, forgets a ten, or takes the wrong sign. */
function slips({ a, sign, b, answer }: Sum): number[] {
  const near = [answer - 1, answer + 1, answer - 2, answer + 2];
  if (sign === 'plus') return [...near, ...(answer > 20 ? [answer - 10, answer + 10] : []), Math.abs(a - b)];
  if (sign === 'minus') return [...near, ...(a > 20 ? [answer - 10, answer + 10] : []), a + b];
  if (sign === 'times') return [answer - a, answer + a, answer - b, answer + b, answer - 1, answer + 1, a + b];
  return near;
}

/** The right answer among others that are believable. No two are the same, and none is above the limit of the level. */
export function choicesFor(rng: Rng, sum: Sum, count: number, upTo: number): number[] {
  const { a, sign, b, answer } = sum;
  const most = sign === 'plus' || sign === 'minus' ? upTo : Infinity;
  // Nobody would believe 3 when 48 is right.
  const reach = Math.max(10, a, b);
  const wrong = [...new Set(slips(sum))].filter((value) => value !== answer && value > 0 && value <= most && Math.abs(value - answer) <= reach);
  const picked = rng.sample(wrong, count - 1);
  for (let value = 1; picked.length < count - 1; value++) if (value !== answer && !picked.includes(value)) picked.push(value);
  return rng.shuffle([answer, ...picked]);
}
