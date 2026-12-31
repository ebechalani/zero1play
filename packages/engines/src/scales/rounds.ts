// Tasks for the scales. Every one of them can be solved with what is offered, and that is proven before it is given out.
import type { Difficulty, PlanContext, Resource, Rng } from '@zero1/core';
import { clamp, targetsFor } from '../kit/pictures.ts';
import { fewestPieces } from './balance.ts';
import type { ScalesConfig } from './logic.ts';
import { mistakesFor, SETS, type Size, type System, type Unit } from './units.ts';

export type Mode = 'things' | 'numbers' | 'weigh';

/** Something that lies on a pan or could be put there. */
export interface Load {
  /** In the smallest unit of the round. */
  value: number;
  /** The picture. Without it: a weight, or the parcel. */
  id?: string;
}
/** One thing weighs as much as so many of another. */
export interface Fact {
  one: string;
  count: number;
  of: string;
}
export interface ScalesRound {
  mode: Mode;
  unit: Unit;
  /** Stands on the left pan from the beginning. */
  left: Load[];
  /** What can be put on. */
  supply: Load[];
  /** The left pan takes something, too. */
  both: boolean;
  /** Shows how much lies on each pan. */
  hasSums: boolean;
  facts: Fact[];
  /** What the label of the parcel could say. Empty when nobody asks for it. */
  labels: number[];
  /** The label says it all in the small unit: 1 kg 250 g on the scales are 1250 g. */
  isMixed: boolean;
}

export type Level = ScalesConfig['levels'][1];

export const sumOf = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);
/** From the first round to the last one, evenly. */
const grow = (i: number, rounds: number, from: number, to: number) => (rounds < 2 ? from : from + ((to - from) * i) / (rounds - 1));
/** With one weight alone nobody has to calculate. Only the first level allows that. */
const leastFor = (difficulty: Difficulty) => (difficulty === 1 ? 1 : 2);

/** The most pieces that ever lie in the supply. Phones have no room for more. */
export const MOST_THINGS = 10;

export function planScales({ mode, units }: ScalesConfig, level: Level, things: Resource[], ctx: PlanContext): ScalesRound[] {
  const count = ctx.rules.rounds ?? level.rounds;
  if (mode === 'things') return planThings(level, count, things, ctx);
  const plan = mode === 'numbers' ? numberRound : parcelRound(units);
  const rounds: ScalesRound[] = [];
  const used = new Set<number>();
  for (let i = 0; i < count; i++) {
    const round = plan(ctx.rng, level, i, count, ctx.difficulty, used);
    used.add(sumOf(round.left.map(({ value }) => value)));
    rounds.push(round);
  }
  return rounds;
}

/* ---------- Things ---------- */

const things = (id: string, count: number, value: number): Load[] => Array.from({ length: count }, () => ({ id, value }));

interface Recipe {
  left: Load[];
  supply: Load[];
  facts: Fact[];
  /** How much there is to count or to calculate. */
  effort: number;
}

/** The pictures are ordered from heavy to light, so an earlier one weighs more than a later one. */
function planThings(level: Level, count: number, items: Resource[], { rng, rules, difficulty }: PlanContext): ScalesRound[] {
  const sorts = Math.min(level.sorts, items.length);
  if (sorts === 0) return [];
  const ids = items.map(({ id }) => id);
  const most = clamp(level.most, 2, MOST_THINGS);
  // A pineapple that weighs two apples now must not weigh three of them in the next round.
  const worths = ids.map(() => rng.int(2, sorts === 2 ? Math.min(4, most) : 3));
  const firsts = targetsFor(rng, ids.slice(0, ids.length - sorts + 1), count, rules.shuffle);
  return firsts.map((first, i) => {
    // Neighbours in the list, because a suitcase and two cherries would make a strange pair.
    const at = ids.indexOf(first);
    const [second = first, third = second] = ids.slice(at + 1);
    const recipes = sorts === 1 ? same(first, most) : sorts === 2 ? two(first, second, most, worths[at]) : three(first, second, third, most, [worths[at], worths[at + 1]]);
    const fair = recipes.filter((recipe) => fewestPieces({ ...recipe, both: false }) >= leastFor(difficulty));
    const goal = grow(i, count, Math.min(...fair.map(({ effort }) => effort)), Math.max(...fair.map(({ effort }) => effort)));
    const nearest = Math.min(...fair.map(({ effort }) => Math.abs(effort - goal)));
    const { left, supply, facts } = rng.pick(fair.filter(({ effort }) => Math.abs(effort - goal) === nearest));
    return { mode: 'things', unit: 'plain', left, supply, facts, both: false, hasSums: false, labels: [], isMixed: false };
  });
}

/** As many of the same. */
const same = (id: string, most: number): Recipe[] =>
  Array.from({ length: most - 1 }, (_, i) => ({ left: things(id, i + 2, 1), supply: things(id, Math.min(MOST_THINGS, i + 4), 1), facts: [], effort: i + 2 }));

/** Heavy things on one side, light ones on the other, and later the other way round. */
function two(heavy: string, light: string, most: number, worth: number): Recipe[] {
  const recipes: Recipe[] = [];
  const facts = [{ one: heavy, count: worth, of: light }];
  for (let many = 1; many * worth <= most; many++) {
    for (let few = 0; few <= 1 && many * worth + few <= most; few++) {
      const need = many * worth + few;
      recipes.push({ left: [...things(heavy, many, worth), ...things(light, few, 1)], supply: things(light, Math.min(MOST_THINGS, need + 2), 1), facts, effort: need });
    }
    if (many > 1 && many + 3 <= MOST_THINGS) recipes.push({ left: things(light, many * worth, 1), supply: [...things(heavy, many, worth), ...things(light, 2, 1)], facts, effort: many * worth });
  }
  return recipes;
}

/** Three sorts: what the heavy one weighs in light ones has to be found out in two steps. */
function three(heavy: string, middle: string, light: string, most: number, [worth, small]: number[]): Recipe[] {
  const recipes: Recipe[] = [];
  const facts = [{ one: heavy, count: worth, of: middle }, { one: middle, count: small, of: light }];
  for (const [many, some, few] of [[1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1], [2, 0, 0], [2, 0, 1]]) {
    const total = many * worth * small + some * small + few;
    // So few middle ones that some of the light ones are needed, too.
    for (let middles = 0; middles * small < total; middles++) {
      const lights = total - middles * small;
      if (middles + lights > most) continue;
      recipes.push({
        left: [...things(heavy, many, worth * small), ...things(middle, some, small), ...things(light, few, 1)],
        supply: [...things(middle, middles, small), ...things(light, Math.min(lights + 1, MOST_THINGS - middles), 1)],
        facts, effort: total,
      });
    }
  }
  // With very few pieces there is no room for two steps.
  return recipes.length > 0 ? recipes : two(heavy, middle, most, worth);
}

/* ---------- Numbers ---------- */

type Plan = (rng: Rng, level: Level, i: number, count: number, difficulty: Difficulty, used: ReadonlySet<number>) => ScalesRound;

const TRIES = 300;

const numberRound: Plan = (rng, { max, pieces, both, hasSums }, i, count, difficulty, used) => {
  const least = leastFor(difficulty);
  const base: Omit<ScalesRound, 'both' | 'left' | 'supply'> = { mode: 'numbers', unit: 'plain', hasSums, facts: [], labels: [], isMixed: false };
  /** The first round shows the usual way before weights change sides. */
  const crosses = both && (i > 0 || count === 1);
  let spare: ScalesRound | null = null;
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const draft = crosses ? crossing(rng, max, i, count) : adding(rng, max, i, count, difficulty);
    if (!draft) continue;
    const { left, answer } = draft;
    const others = rng.shuffle(numbersFor(max)).filter((value) => !left.includes(value) && !answer.includes(value) && (difficulty === 1 || value !== sumOf(left)));
    const values = [...answer, ...others.slice(0, Math.max(0, pieces - answer.length))].sort((a, b) => a - b);
    const round: ScalesRound = { ...base, both, left: left.map((value) => ({ value })), supply: values.map((value) => ({ value })) };
    if (fewestPieces(round) < least) continue;
    // A task for both pans that needs only one of them is a task all the same, but not what was wanted.
    if (crosses && fewestPieces({ ...round, both: false }) < Infinity) {
      spare ??= round;
      continue;
    }
    if (!used.has(sumOf(left)) || attempt > TRIES / 2) return round;
  }
  // Always possible: 3 and 4 make 7.
  return spare ?? { ...base, both, left: [{ value: 7 }], supply: [2, 3, 4].map((value) => ({ value })) };
};

/** Small numbers one by one. Large ones are mostly tens, as on real weights. */
function numbersFor(max: number): number[] {
  const all = Array.from({ length: max }, (_, i) => i + 1);
  return max <= 30 ? all : all.filter((value) => value <= 10 || value % 5 === 0);
}

/** A sum on the left, and other weights that make the same. */
function adding(rng: Rng, max: number, i: number, count: number, difficulty: Difficulty) {
  const goal = Math.round(clamp(grow(i, count, max * 0.45, max * 0.92) + rng.int(-1, 1) * max * 0.06, 4, max));
  const isFirst = difficulty === 1 && i === 0;
  const parts = isFirst ? 1 : difficulty > 1 && i >= count / 3 ? 3 : 2;
  const left = split(rng, goal, isFirst ? 2 : difficulty === 1 ? 1 + (i % 2) : 2);
  const answer = split(rng, goal, parts);
  if (!left || !answer || answer.some((value) => left.includes(value))) return null;
  return { left, answer };
}

/** 47 on the left needs 50 on the right, and 3 more on the left. */
function crossing(rng: Rng, max: number, i: number, count: number) {
  const pool = numbersFor(max);
  const [heavy] = rng.sample(pool.filter((value) => value >= max * 0.3), 1);
  const [second] = i >= count / 2 ? rng.sample(pool.filter((value) => value < heavy && value + heavy <= max), 1) : [];
  const right = second === undefined ? [heavy] : [heavy, second];
  const [added] = rng.sample(pool.filter((value) => value < heavy && value <= Math.max(5, max / 5) && !right.includes(value)), 1);
  const goal = sumOf(right) - added;
  if (goal < 4) return null;
  return { left: [goal], answer: [...right, added] };
}

/** Different numbers that make this sum. */
function split(rng: Rng, goal: number, parts: number): number[] | null {
  if (parts === 1) return [goal];
  const cuts = rng.sample(Array.from({ length: goal - 1 }, (_, i) => i + 1), parts - 1).sort((a, b) => a - b);
  const values = [...cuts, goal].map((cut, i) => cut - (cuts[i - 1] ?? 0));
  return new Set(values).size === parts && values.every((value) => value > 0) ? values : null;
}

/* ---------- Parcels ---------- */

const parcelRound = (system: System): Plan => (rng, { size, hasSums, label }, i, count, difficulty, used) => {
  const { weights } = SETS[system][size];
  const supply = weights.map((value) => ({ value }));
  const parcels = parcelsFor(system, size).filter(({ pieces }) => pieces >= leastFor(difficulty));
  const most = Math.max(...parcels.map(({ pieces }) => pieces));
  const goal = Math.round(grow(i, count, Math.min(...parcels.map(({ pieces }) => pieces)), most));
  const fresh = parcels.filter(({ weight }) => !used.has(weight));
  const fitting = (fresh.length > 0 ? fresh : parcels).filter(({ pieces }, _, all) => pieces === nearestTo(goal, all.map((parcel) => parcel.pieces)));
  const { weight } = rng.pick(fitting);
  const wrong = mistakesFor(weight, system, size);
  return {
    mode: 'weigh', unit: system, left: [{ value: weight }], supply, both: false, hasSums, facts: [], isMixed: size === 'mixed',
    // One of the likely mistakes, and another one.
    labels: label ? labelsFor(rng, weight, wrong, size) : [],
  };
};

function labelsFor(rng: Rng, weight: number, wrong: readonly number[], size: Size): number[] {
  const [first, ...rest] = wrong;
  // Every mistake with a pound or a kilogram tells something, and among whole numbers the neighbours are enough.
  const others = size === 'whole' ? rng.sample(wrong, 2) : [first, ...rng.sample(rest, 1)];
  return rng.shuffle([weight, ...others]);
}

const nearestTo = (goal: number, values: readonly number[]) => values.reduce((best, value) => (Math.abs(value - goal) < Math.abs(best - goal) ? value : best));

/** Every parcel that the box of weights can weigh, and how many weights that takes. */
export function parcelsFor(system: System, size: Size): { weight: number; pieces: number }[] {
  const { weights, from, to, step } = SETS[system][size];
  let fewest = new Map<number, number>([[0, 0]]);
  for (const value of weights) {
    const next = new Map(fewest);
    for (const [sum, pieces] of fewest) next.set(sum + value, Math.min(pieces + 1, next.get(sum + value) ?? Infinity));
    fewest = next;
  }
  const row = Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);
  return row.flatMap((weight) => (fewest.has(weight) ? { weight, pieces: fewest.get(weight)! } : []));
}
