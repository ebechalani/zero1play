// Roman numerals in the standard way of writing.

export const STONES = ['I', 'V', 'X', 'L', 'C', 'D', 'M'] as const;
export type Stone = (typeof STONES)[number];
export const WORTH: Record<Stone, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
export const LARGEST = 3999;

/** What a numeral is made of, from the largest to the smallest. */
const PARTS = [
  ['M', 1000], ['CM', 900], ['D', 500], ['CD', 400], ['C', 100], ['XC', 90], ['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1],
] as const;

export interface Part {
  /** One stone, or a small one before a big one. */
  text: string;
  value: number;
}

/** 47 is XL, V, I and I. */
export function partsOf(value: number): Part[] {
  const parts: Part[] = [];
  let rest = value;
  for (const [text, worth] of PARTS) for (; rest >= worth; rest -= worth) parts.push({ text, value: worth });
  return parts;
}

export const toRoman = (value: number) => partsOf(value).map(({ text }) => text).join('');

/** What a row of stones is worth: a small one before a bigger one is taken away. */
export function worthOf(stones: string): number {
  const worths = [...stones].map((stone) => WORTH[stone as Stone]);
  return worths.reduce((sum, worth, i) => sum + (worth < (worths[i + 1] ?? 0) ? -worth : worth), 0);
}

/** The number, or null when this is not the standard way of writing one. */
export function fromRoman(text: string): number | null {
  if (!/^[IVXLCDM]+$/.test(text)) return null;
  const value = worthOf(text);
  return value >= 1 && value <= LARGEST && toRoman(value) === text ? value : null;
}

/** The stones that lie ready for numbers up to `max`. The next bigger one is needed as soon as something is taken away from it. */
export const stonesUpTo = (max: number) => STONES.filter((stone) => WORTH[stone] <= Math.max(10, max * 1.25));

/** Why a stone does not come next. Always something that helps with the next try. */
export type Reason =
  /** A small stone before a big one: 40 is 50 without 10. */
  | { kind: 'before'; part: string; small: number; big: number; value: number }
  /** A smaller one was taken while bigger ones are still missing. */
  | { kind: 'bigFirst' }
  /** The stone is worth more than what is still missing. */
  | { kind: 'tooMuch'; worth: number };

export function reasonAgainst(value: number, placed: number, stone: Stone): Reason {
  let at = 0;
  for (const { text, value: worth } of partsOf(value)) {
    if (placed < at + text.length) {
      if (text.length === 2) return { kind: 'before', part: text, small: WORTH[text[0] as Stone], big: WORTH[text[1] as Stone], value: worth };
      return WORTH[stone] < worth ? { kind: 'bigFirst' } : { kind: 'tooMuch', worth: WORTH[stone] };
    }
    at += text.length;
  }
  return { kind: 'tooMuch', worth: WORTH[stone] };
}
