// Paint does not add up like light: every pigment swallows a part of the light and scatters the rest. Each
// paint has a small spectrum here, and mixtures follow from the rule of Kubelka and Munk that real paint
// makers use. That is why yellow and blue give a real green, and black makes yellow olive.
import type { Rgb } from './color.ts';

export const PAINTS = ['red', 'yellow', 'blue', 'white', 'black'] as const;
export type Paint = (typeof PAINTS)[number];
/** Drops of every paint, in the order of `PAINTS`. */
export type Recipe = readonly number[];

/** The share of light that a paint sends back, from violet to deep red. */
const SPECTRA: Record<Paint, readonly number[]> = {
  red: [0.0474, 0.0761, 0.0526, 0.0043, 0.0042, 0.0042, 0.0212, 0.0299, 0.5581, 0.9204, 0.4194, 0.9792],
  yellow: [0.0542, 0.0605, 0.0664, 0.1004, 0.5601, 0.8247, 0.5718, 0.6335, 0.9855, 0.94, 0.9817, 0.0122],
  blue: [0.9111, 0.862, 0.8698, 0.4077, 0.1601, 0.4232, 0.1, 0.0614, 0.0585, 0.053, 0.1674, 0.9732],
  white: [0.9842, 0.5395, 0.989, 0.9897, 0.9729, 0.5173, 0.969, 0.9882, 0.9902, 0.9746, 0.2632, 0.9502],
  black: [0.2442, 0.0136, 0.0044, 0.0047, 0.1433, 0.0044, 0.0042, 0.0044, 0.1295, 0.0043, 0.0041, 0.0042],
};
/** How much a drop of it changes a mixture. A little black goes a long way in real life, so these are tamed. */
const STRENGTH: Record<Paint, number> = { red: 0.1437, yellow: 3.187, blue: 1.3172, white: 6.4906, black: 0.1532 };
/** One drop more of the same is shown a little stronger than in real life, so that children can see it. Above 1 is stronger. */
const EAGER = 1.5;

/** What every part of the spectrum adds to red, green and blue. */
const EYE = [
  [0.0135, 0.0187, -0.034, -0.0869, -0.1563, -0.1709, -0.0203, 0.2311, 0.438, 0.4328, 0.2404, 0.0939],
  [-0.02, -0.0405, -0.0064, 0.0639, 0.1767, 0.2966, 0.2937, 0.1988, 0.0704, -0.0108, -0.0183, -0.0041],
  [0.1783, 0.4082, 0.3596, 0.1432, 0.0258, -0.0223, -0.0343, -0.0294, -0.0177, -0.0074, -0.0026, -0.0014],
];

const BANDS = PAINTS.map((paint) => SPECTRA[paint].map((back) => (STRENGTH[paint] * (1 - back) ** 2) / (2 * back)));
const SCATTERING = PAINTS.map((paint) => STRENGTH[paint]);

/** The colour of a mixture. Only the proportions count: 2 and 2 drops give the same as 1 and 1. */
export function mixPaint(recipe: Recipe): Rgb {
  const amounts = recipe.map((drops) => drops ** EAGER);
  const scattered = amounts.reduce((sum, amount, paint) => sum + amount * SCATTERING[paint], 0);
  if (scattered === 0) return mixPaint([0, 0, 0, 1, 0]);
  const back = EYE[0].map((_, band) => {
    const ratio = amounts.reduce((sum, amount, paint) => sum + amount * BANDS[paint][band], 0) / scattered;
    return 1 + ratio - Math.sqrt(ratio * ratio + 2 * ratio);
  });
  return EYE.map((weights) => Math.min(1, Math.max(0, weights.reduce((sum, weight, band) => sum + weight * back[band], 0)))) as unknown as Rgb;
}

export const dropsIn = (recipe: Recipe) => recipe.reduce((sum, drops) => sum + drops, 0);
export const only = (paint: Paint): Recipe => PAINTS.map((other) => (other === paint ? 1 : 0));

/** Every mixture of these paints with one drop up to `most` drops. */
export function recipesOf(paints: readonly Paint[], most: number): Recipe[] {
  let recipes: number[][] = [[]];
  for (const paint of PAINTS) {
    recipes = recipes.flatMap((recipe) => Array.from({ length: paints.includes(paint) ? most - dropsIn(recipe) + 1 : 1 }, (_, drops) => [...recipe, drops]));
  }
  return recipes.filter((recipe) => dropsIn(recipe) > 0);
}
