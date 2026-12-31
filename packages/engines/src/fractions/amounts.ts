// Parts of a whole, counted in whole numbers. Nothing here ever adds up floating numbers.

export interface Fraction {
  above: number;
  below: number;
}

export const LOOKS = ['cake', 'chocolate', 'window', 'flower'] as const;
/** What is cut into equal parts. */
export type Look = (typeof LOOKS)[number];

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

export const isSame = (one: Fraction, other: Fraction) => one.above * other.below === other.above * one.below;
export const isMore = (one: Fraction, other: Fraction) => one.above * other.below > other.above * one.below;
export const isEqualName = (one: Fraction, other: Fraction) => one.above === other.above && one.below === other.below;
export function simplest({ above, below }: Fraction): Fraction {
  const by = gcd(above, below);
  return { above: above / by, below: below / by };
}

/** Rows and columns of a bar of chocolate or a window with so many parts. */
export const GRIDS: Readonly<Record<number, readonly [cols: number, rows: number]>> = {
  2: [2, 1], 3: [3, 1], 4: [2, 2], 5: [5, 1], 6: [3, 2], 7: [7, 1], 8: [4, 2], 9: [3, 3], 10: [5, 2], 12: [4, 3],
};
/** Seven panes in a row are no window that anybody has seen, and a flower with two petals looks like a bow. */
const CAN_BE: Record<Look, (parts: number) => boolean> = {
  cake: () => true,
  chocolate: (parts) => parts in GRIDS,
  window: (parts) => parts in GRIDS && parts !== 5 && parts !== 7 && parts !== 10,
  flower: (parts) => parts > 2,
};
/** Those of the wanted looks that can have so many parts. A cake can always be cut. */
export function looksFor(looks: readonly Look[], ...parts: number[]): Look[] {
  const fitting = looks.filter((look) => parts.every(CAN_BE[look]));
  return fitting.length > 0 ? fitting : ['cake'];
}

/** How a number of tenths is written: 14 has one whole and four slices. */
export const splitTenths = (tenths: number) => ({ wholes: Math.floor(tenths / 10), slices: tenths % 10 });
