// Chooses the colours to be made, from easy to difficult.
import type { Difficulty, Rng } from '@zero1/core';
import { distance, toLab, type Rgb } from './color.ts';
import { dropsIn, mixPaint, PAINTS, recipesOf, type Paint, type Recipe } from './pigments.ts';
import { addLights, lightsOf, type Lights } from './spots.ts';

export interface PaintRound {
  medium: 'paint';
  /** The tubes on the shelf. */
  tubes: Paint[];
  /** The simplest recipe of the colour on the pot. */
  wanted: Recipe;
  /** So many drops fit on the palette. */
  room: number;
  /** Whatever comes nearer to the pot than this is right. Two colours that far apart can be told apart side by side. */
  tolerance: number;
}

export interface LightRound {
  medium: 'light';
  steps: number;
  wanted: Lights;
  tolerance: number;
}

/** What looks nearly the same counts as the same, for little ones more generously. */
const TOLERANCE: Record<Difficulty, number> = { 1: 6, 2: 5, 3: 4 };
/** Two rounds that follow each other ask for colours that are clearly different. */
const OTHER = 9;

/** Some more drops than needed fit, so that a drop too much can be made good with others. Two colours need no more than two. */
export const roomFor = (drops: number) => (drops === 2 ? 2 : drops + 2);

/** The mixtures that are right, the shortest first. */
export function rightRecipes({ tubes, room, wanted, tolerance }: Omit<PaintRound, 'medium'>): Recipe[] {
  const color = mixPaint(wanted);
  return recipesOf(tubes, room)
    .filter((recipe) => distance(mixPaint(recipe), color) < tolerance)
    .sort((a, b) => dropsIn(a) - dropsIn(b));
}

const isPale = (color: Rgb) => Math.hypot(...toLab(color).slice(1)) < 11;
const usesOf = (amounts: readonly number[]) => amounts.filter((amount) => amount > 0).length;

/** One candidate for every round. `effort` says how difficult one is; it rises from the first round to the last. */
function climb<T extends { color: Rgb; effort: number }>(rng: Rng, candidates: readonly T[], count: number): T[] {
  const sorted = rng.shuffle(candidates).sort((a, b) => a.effort - b.effort);
  const chosen: T[] = [];
  for (let i = 0; i < count; i++) {
    const goal = count === 1 ? 0.5 : i / (count - 1);
    // Everybody comes up once before anybody comes up twice, and never twice in a row.
    const last = chosen.at(-1);
    const times = new Map(sorted.map((one) => [one, chosen.filter((other) => other === one).length]));
    const fewest = Math.min(...times.values());
    const free = sorted.filter((one) => times.get(one) === fewest && (one !== last || sorted.length === 1));
    const pool = free.length > 0 ? free : sorted.filter((one) => one !== last);
    const fresh = pool.filter((one) => chosen.slice(-3).every((other) => distance(other.color, one.color) > OTHER));
    const from = fresh.length > 0 ? fresh : pool;
    // A little chance among those that are about as difficult.
    const reach = Math.max(1, from.length * 0.12);
    const middle = goal * (from.length - 1);
    chosen.push(rng.pick(from.filter((_, at) => Math.abs(at - middle) <= reach)));
  }
  return chosen;
}

export function planPaint(rng: Rng, { drops, white, black }: { drops: number; white: boolean; black: boolean }, count: number, difficulty: Difficulty): PaintRound[] {
  const tubes = PAINTS.filter((paint) => (paint !== 'white' || white) && (paint !== 'black' || black));
  const base = { tubes, room: roomFor(drops), tolerance: TOLERANCE[difficulty] };
  const all = recipesOf(tubes, drops).map((recipe) => ({ recipe, color: mixPaint(recipe), effort: dropsIn(recipe) + usesOf(recipe) / 2 }));
  const fewest = Math.max(2, drops - 2);
  const candidates = all.filter(({ recipe, color, effort }) => {
    // More than three paints only make mud.
    if (usesOf(recipe) < 2 || usesOf(recipe) > 3 || dropsIn(recipe) < fewest) return false;
    // If fewer drops make the same colour, that is the recipe. The same proportions are the same colour, too.
    return all.every((other) => other.effort >= effort || distance(other.color, color) >= base.tolerance);
  });
  return climb(rng, candidates, count).map(({ recipe }) => ({ medium: 'paint', ...base, wanted: recipe }));
}

export function planLight(rng: Rng, steps: number, count: number, difficulty: Difficulty): LightRound[] {
  const tolerance = TOLERANCE[difficulty];
  const all = lightsOf(steps).map((lights) => ({ lights, color: addLights(lights, steps) }));
  const round = (wanted: Lights): LightRound => ({ medium: 'light', steps, wanted, tolerance });
  if (steps === 1) {
    // First one lamp alone, then two of them together, and at the end the great surprise: all three make white.
    const lamps = all.filter(({ lights }) => usesOf(lights) > 0).map((one) => ({ ...one, effort: usesOf(one.lights) }));
    const [white] = lamps.filter(({ effort }) => effort === 3);
    const [singles, pairs] = [1, 2].map((many) => rng.shuffle(lamps.filter(({ effort }) => effort === many)));
    const before = count > 4 ? [singles[0], ...pairs] : pairs;
    const more = climb(rng, [...singles.slice(1), ...pairs], Math.max(0, count - before.length - 1)).sort((a, b) => a.effort - b.effort);
    const chosen = count === 1 ? [pairs[0]] : [...before.slice(0, count - 1), ...more, white];
    return chosen.map(({ lights }) => round(lights));
  }
  const candidates = all
    .filter(({ lights, color }) => usesOf(lights) > 1 && Math.max(...lights) > steps / 2 && all.every((other) => other.lights === lights || distance(other.color, color) >= tolerance))
    // A lamp that is neither off nor fully on has to be found by looking, and pale colours are the hardest to judge.
    .map((one) => ({ ...one, effort: one.lights.filter((step) => step > 0 && step < steps).length * 2 + usesOf(one.lights) + (isPale(one.color) ? 3 : 0) }));
  return climb(rng, candidates, count).map(({ lights }) => round(lights));
}
