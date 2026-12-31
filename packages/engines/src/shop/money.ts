// Toy money. Every amount is a whole number of the smallest unit, cents for euros and dollars, so no
// sum is ever a floating number.
import { formatNumber, type Difficulty, type Lang, type Numerals } from '@zero1/core';

export const MONEY = ['play', 'euro', 'dollar', 'lira'] as const;
export type Money = (typeof MONEY)[number];

interface System {
  /** What "one" of this money is, in its smallest unit. In pounds nothing costs less than a thousand. */
  unit: number;
  /** All pieces that the game uses, from small to large. */
  values: readonly number[];
  /** The smallest one made of paper. */
  notesFrom: number;
  /** With cents, prices are multiples of these at the three levels. Each of them is a coin as well. */
  steps?: Record<Difficulty, number>;
}

export const SYSTEMS: Record<Money, System> = {
  play: { unit: 1, values: [1, 2, 5, 10, 20, 50], notesFrom: Infinity },
  euro: { unit: 100, values: [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000], notesFrom: 500, steps: { 1: 50, 2: 10, 3: 5 } },
  dollar: { unit: 100, values: [5, 10, 25, 100, 500, 1000, 2000, 5000, 10_000], notesFrom: 100, steps: { 1: 25, 2: 25, 3: 5 } },
  lira: { unit: 1000, values: [1000, 5000, 10_000, 20_000, 50_000, 100_000], notesFrom: 0 },
};

export const sumOf = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);
export const hasCents = (money: Money) => SYSTEMS[money].steps !== undefined;
export const isNote = (money: Money, value: number) => value >= SYSTEMS[money].notesFrom;
/** Less than one euro or dollar. */
export const isCent = (money: Money, value: number) => hasCents(money) && value < SYSTEMS[money].unit;

/** The fewest pieces for an amount, when there are plenty of each. Large first is always the best way with these values. */
export function fewestOf(values: readonly number[], amount: number): number[] | null {
  const pieces: number[] = [];
  let rest = amount;
  for (const value of [...values].sort((a, b) => b - a)) {
    while (rest >= value) {
      pieces.push(value);
      rest -= value;
    }
  }
  return rest === 0 ? pieces : null;
}

const THIN = '\u202F';
export const NO_BREAK = '\u00A0';

export interface Digits {
  lang: Lang;
  numerals: Numerals;
}

/** 50000 as 50,000 or 50 000 or ٥٠٬٠٠٠. */
function whole(value: number, { lang, numerals }: Digits): string {
  const isEastern = lang === 'ar' && numerals === 'arabic';
  const between = lang === 'fr' ? THIN : isEastern ? '٬' : ',';
  return formatNumber(value, lang, numerals)
    .replace(/\B(?=(\p{Nd}{3})+$)/gu, between);
}

/** The number alone: 7, 2.50, 50,000. */
export function writeNumber(money: Money, amount: number, digits: Digits): string {
  const { unit } = SYSTEMS[money];
  if (!hasCents(money)) return whole(amount, digits);
  const [units, cents] = [Math.floor(amount / unit), amount % unit];
  if (cents === 0) return whole(units, digits);
  const { lang, numerals } = digits;
  const point = lang === 'en' ? '.' : lang === 'ar' && numerals === 'arabic' ? '٫' : ',';
  const two = [Math.floor(cents / 10), cents % 10].map((digit) => formatNumber(digit, lang, numerals)).join('');
  return `${whole(units, digits)}${point}${two}`;
}

/** As it stands on a price tag: $2.50 in English, 2,50 € in French. Play money has no sign. */
export function writePrice(money: Money, amount: number, digits: Digits): string {
  const number = writeNumber(money, amount, digits);
  if (money === 'play') return number;
  if (money === 'lira') return `${number}${NO_BREAK}${digits.lang === 'ar' ? 'ل.ل.' : 'L.L.'}`;
  const sign = money === 'euro' ? '€' : '$';
  return digits.lang === 'en' ? `${sign}${number}` : `${number}${NO_BREAK}${sign}`;
}

/** What stands on a coin or a note: the number, and below it the sign or the word "cent". */
export function writeValue(money: Money, value: number, digits: Digits): { number: string; sign: string } {
  if (isCent(money, value)) return { number: formatNumber(value, digits.lang, digits.numerals), sign: digits.lang === 'ar' ? 'سنت' : money === 'dollar' ? '¢' : 'cent' };
  const sign = { play: '', euro: '€', dollar: '$', lira: digits.lang === 'ar' ? 'ل.ل.' : 'L.L.' }[money];
  return { number: whole(value / (hasCents(money) ? SYSTEMS[money].unit : 1), digits), sign };
}
