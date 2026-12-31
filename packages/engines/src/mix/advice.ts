// What helps next: which drop is missing, which one is too much, or which lamp has to change.
import { dropsIn, type Recipe } from './pigments.ts';
import type { Lights } from './spots.ts';

export interface Advice {
  /** The tube or lamp, as a place in `PAINTS` or `LAMPS`. */
  index: number;
  /** More of it, or less. */
  way: 'more' | 'less';
}

/** Taking something away again is more trouble than one drop more. */
const effort = (from: Recipe, to: Recipe) => to.reduce((sum, drops, i) => sum + (drops > from[i] ? drops - from[i] : 2 * (from[i] - drops)), 0);

/** The right recipe that is the shortest way from what lies on the palette. `rights` begins with the shortest one. */
export const nearestRecipe = (rights: readonly Recipe[], now: Recipe): Recipe => rights.reduce((best, recipe) => (effort(now, recipe) < effort(now, best) ? recipe : best));

/** Nothing has to be taken away to get there. */
export const canBecomeRight = (rights: readonly Recipe[], now: Recipe): boolean => rights.some((recipe) => recipe.every((drops, i) => drops >= now[i]));

export function adviseDrop(rights: readonly Recipe[], now: Recipe): Advice | null {
  const goal = nearestRecipe(rights, now);
  if (dropsIn(now) > 0) {
    const less = goal.findIndex((drops, i) => drops < now[i]);
    if (less >= 0) return { index: less, way: 'less' };
  }
  const missing = goal.map((drops, i) => drops - now[i]);
  const most = Math.max(...missing);
  return most > 0 ? { index: missing.indexOf(most), way: 'more' } : null;
}

/** The lamp that is farthest from what it should be. */
export function adviseLamp(wanted: Lights, now: Lights): Advice | null {
  const missing = wanted.map((step, lamp) => step - now[lamp]);
  const index = missing.reduce((best, gap, lamp) => (Math.abs(gap) > Math.abs(missing[best]) ? lamp : best), 0);
  return missing[index] === 0 ? null : { index, way: missing[index] > 0 ? 'more' : 'less' };
}
