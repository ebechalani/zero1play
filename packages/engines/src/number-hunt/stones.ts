// What stands on the stones, which of them fit a rule, and why the others do not.

export const RULES = ['equal', 'not-equal', 'multiples', 'factors', 'primes'] as const;
export type Rule = (typeof RULES)[number];
export const SIGNS = ['plus', 'minus', 'times', 'divided'] as const;
export type Sign = (typeof SIGNS)[number];
export const SIGN: Record<Sign, string> = { plus: '+', minus: '−', times: '×', divided: '÷' };

/** A number, or a small sum when there is a sign. */
export interface Stone {
  a: number;
  sign?: Sign;
  b?: number;
}

/** The rule above the garden. `number` is 0 for prime numbers. */
export interface Quest {
  rule: Rule;
  number: number;
}

export const numberStone = (a: number): Stone => ({ a });

export function valueOf({ a, sign, b = 0 }: Stone): number {
  if (sign === 'plus') return a + b;
  if (sign === 'minus') return a - b;
  if (sign === 'times') return a * b;
  if (sign === 'divided') return a / b;
  return a;
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** The smallest number above 1 that divides it: the number itself when it is prime. */
export function firstFactor(value: number): number {
  for (let factor = 2; factor * factor <= value; factor++) if (value % factor === 0) return factor;
  return value;
}
export const isPrime = (value: number) => value > 1 && firstFactor(value) === value;
export const factorsOf = (value: number) => range(1, value).filter((factor) => value % factor === 0);

export function fits({ rule, number }: Quest, stone: Stone): boolean {
  const value = valueOf(stone);
  if (rule === 'equal') return value === number;
  if (rule === 'not-equal') return value !== number;
  if (rule === 'multiples') return value % number === 0;
  if (rule === 'factors') return number % value === 0;
  return isPrime(value);
}

/** Three digits would make the letters of all stones small. */
const WIDEST = 99;
/** Nobody has to work out 97 − 83 forty times. */
const FARTHEST = 40;

/** All sums with one sign and this result. No number in them is above the limit, and none is 0. */
export function sumsMaking(value: number, sign: Sign, upTo: number): Stone[] {
  if (value < 1 || value > upTo) return [];
  const most = Math.min(upTo, WIDEST);
  // Times one and divided by one belong to small numbers.
  const least = upTo <= 20 ? 1 : 2;
  if (sign === 'plus') return range(1, value - 1).map((a) => ({ a, sign, b: value - a }));
  if (sign === 'minus') return range(value + 1, Math.min(most, value + FARTHEST)).map((a) => ({ a, sign, b: a - value }));
  if (sign === 'times') return range(least, 12).filter((a) => value % a === 0 && value / a >= least && value / a <= 12).map((a) => ({ a, sign, b: value / a }));
  return range(least, 10).filter((b) => value * b <= most).map((b) => ({ a: value * b, sign, b }));
}

/** An equation as numbers and signs. It is written from left to right in every language. */
export type Equation = (number | string)[];

export const equationOf = ({ a, sign, b }: Stone): Equation => (sign ? [a, SIGN[sign], b!] : [a]);

export type Reason =
  /** The equation says it all. */
  | { type: 'equation'; equation: Equation }
  | { type: 'between'; value: number; low: number; high: number }
  | { type: 'left'; equation: Equation; rest: number }
  | { type: 'bigger'; value: number; number: number }
  | { type: 'one' };

/** Why a stone fits, or why it does not. */
export function reasonOf({ rule, number }: Quest, stone: Stone): Reason {
  const value = valueOf(stone);
  const says = (...equation: Equation): Reason => ({ type: 'equation', equation });
  if (stone.sign) return says(...equationOf(stone), '=', value);
  if (rule === 'multiples') {
    const times = Math.floor(value / number);
    return value % number === 0 ? says(value, '=', times, '×', number) : { type: 'between', value, low: times * number, high: (times + 1) * number };
  }
  if (rule === 'factors') {
    if (value > number) return { type: 'bigger', value, number };
    const rest = number % value;
    return rest === 0 ? says(number, '=', value, '×', number / value) : { type: 'left', equation: [number, '÷', value], rest };
  }
  if (rule === 'primes') {
    if (value === 1) return { type: 'one' };
    const factor = firstFactor(value);
    return factor === value ? says(value, '=', 1, '×', value) : says(value, '=', factor, '×', value / factor);
  }
  return says(value);
}

/** How a tip goes on: a few sums or numbers that show the idea, without looking at the garden. */
export function exampleFor({ rule, number }: Quest, sign: Sign | undefined): Equation[] {
  if (rule === 'multiples') return range(1, 4).map((times) => [times * number]);
  if (rule === 'factors') {
    const factor = firstFactor(number);
    return [[factor, '×', number / factor, '=', number]];
  }
  if (rule === 'primes') return [];
  if (sign === 'minus') return [2, 3, 4].map((b) => [number + b, '−', b]);
  if (sign === 'divided') return [2, 3].map((b) => [number * b, '÷', b]);
  if (sign === 'times') return sumsMaking(number, 'times', 100).slice(0, 2).map(equationOf);
  return [1, 2, 3].filter((a) => a < number).map((a) => [a, '+', number - a]);
}
