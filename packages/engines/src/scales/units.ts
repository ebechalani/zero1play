// Grams and kilograms, ounces and pounds. Everything is counted in the small unit.
export type System = 'metric' | 'imperial';
export type Size = 'whole' | 'small' | 'mixed';
/** What the numbers of a round mean. Plain numbers have no unit, and things are counted in the lightest of them. */
export type Unit = 'plain' | System;

/** How many small units make a large one. */
export const LARGE: Record<System, number> = { metric: 1000, imperial: 16 };
const [KG, LB] = [LARGE.metric, LARGE.imperial];

interface WeightSet {
  weights: readonly number[];
  /** The lightest and the heaviest parcel, and the step between two of them. */
  from: number;
  to: number;
  step: number;
}

/** The weights in the box, as in a real one: with them every parcel of the row can be weighed. */
export const SETS: Record<System, Record<Size, WeightSet>> = {
  metric: {
    whole: { weights: [5 * KG, 2 * KG, 2 * KG, KG], from: 2 * KG, to: 10 * KG, step: KG },
    small: { weights: [500, 200, 200, 100, 50, 20, 20, 10], from: 30, to: 990, step: 10 },
    mixed: { weights: [2 * KG, KG, 500, 200, 200, 100, 50], from: KG + 50, to: 3 * KG + 950, step: 50 },
  },
  imperial: {
    whole: { weights: [5 * LB, 2 * LB, 2 * LB, LB], from: 2 * LB, to: 10 * LB, step: LB },
    small: { weights: [8, 4, 2, 1], from: 3, to: 15, step: 1 },
    mixed: { weights: [2 * LB, LB, 8, 4, 2, 1], from: LB + 1, to: 3 * LB + 15, step: 1 },
  },
};

/** 1250 grams are 1 kilogram and 250 grams. */
export function partsOf(amount: number, system: System): { large: number; small: number } {
  return { large: Math.floor(amount / LARGE[system]), small: amount % LARGE[system] };
}

/** What somebody would answer who mixed something up, the most likely mistakes first. */
export function mistakesFor(weight: number, system: System, size: Size): number[] {
  const { large, small } = partsOf(weight, system);
  const wrong = {
    whole: [1, -1, 2, -2].map((more) => weight + more * LARGE[system]),
    small: system === 'metric' ? [turned(weight), weight + 100, weight - 100, weight + 10, weight - 10, weight - 200] : [weight + 1, weight - 1, weight + 2, weight - 2, weight + 4],
    // 1 kg 50 g is neither 150 g nor 1500 g, and a pound is not ten ounces.
    mixed: system === 'metric' ? [large * 100 + small, large * KG + small * 10, large * KG + small / 10, weight + 100, weight - 100] : [large * 10 + small, large * 12 + small, weight + 4, weight - 4, large + small],
  }[size];
  return [...new Set(wrong)].filter((value) => value > 0 && value !== weight && Number.isInteger(value) && value < LARGE[system] * (size === 'small' ? 1 : 11));
}

/** 380 and 830 are easily mixed up. */
function turned(weight: number): number {
  const [hundreds, tens] = [Math.floor(weight / 100), Math.floor((weight % 100) / 10)];
  return tens * 100 + hundreds * 10;
}
