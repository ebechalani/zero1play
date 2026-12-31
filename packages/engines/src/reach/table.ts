// The table with the stones: what lies where, and what happens to it. Without a screen, so tests can play.
import { melt, solve, type Refusal, type Sign, type Step, type Task } from './stones.ts';

export const PAINTS = ['yellow', 'turquoise', 'pink', 'leaf', 'orange'] as const;
export type StonePaint = (typeof PAINTS)[number];

export interface Stone {
  id: string;
  value: number;
  /** Its dent in the tray. */
  home: number;
  paint: StonePaint;
  /** The colour of the other stone that melted into it. */
  mix?: StonePaint;
}

export interface Table {
  stones: Stone[];
  /** What lies in the two bowls of the machine. */
  bowls: readonly [string | null, string | null];
  sign: Sign | null;
  steps: Step[];
  /** The table one step earlier. */
  before: Table | null;
}

/** With a single sign nobody has to choose it. */
const usual = (signs: readonly Sign[]): Sign | null => (signs.length === 1 ? signs[0] : null);

export const begin = (values: readonly number[], signs: readonly Sign[]): Table => ({
  stones: values.map((value, i) => ({ id: `stone-${i}`, value, home: i, paint: PAINTS[i % PAINTS.length] })),
  bowls: [null, null],
  sign: usual(signs),
  steps: [],
  before: null,
});

export const stoneOf = ({ stones }: Table, id: string | null) => stones.find((stone) => stone.id === id);
export const bowlOf = ({ bowls }: Table, id: string) => bowls.indexOf(id);
export const isFull = ({ bowls }: Table) => bowls.every((id) => id !== null);

/** Puts a stone into a bowl. Whatever lay there goes home. */
export function put(table: Table, id: string, bowl: number): Table {
  const [one, two] = table.bowls.map((there, i) => (i === bowl ? id : there === id ? null : there));
  return { ...table, bowls: [one, two] };
}
export function takeOut(table: Table, id: string): Table {
  const [one, two] = table.bowls.map((there) => (there === id ? null : there));
  return { ...table, bowls: [one, two] };
}

/** Melts what lies in the bowls, or says why it does not. */
export function meltBowls(table: Table, signs: readonly Sign[]): Table | Refusal | null {
  const [a, b] = table.bowls.map((id) => stoneOf(table, id));
  const { sign } = table;
  if (!a || !b || !sign) return null;
  const result = melt(a.value, sign, b.value);
  if (typeof result !== 'number') return result;
  const steps = [...table.steps, { a: a.value, sign, b: b.value, result }];
  const made: Stone = { id: `made-${steps.length}`, value: result, home: Math.min(a.home, b.home), paint: a.paint, mix: b.paint };
  return {
    stones: [...table.stones.filter(({ id }) => id !== a.id && id !== b.id), made],
    bowls: [null, null],
    sign: usual(signs),
    steps,
    before: { ...table, bowls: [null, null], sign: usual(signs) },
  };
}

/** One step back: first what lies in the machine, then the last sum. */
export function stepBack(table: Table): Table {
  const [one, two] = table.bowls;
  if (two !== null) return takeOut(table, two);
  if (one !== null) return takeOut(table, one);
  return table.before ?? table;
}
export const canStepBack = ({ bowls, before }: Table) => before !== null || bowls.some((id) => id !== null);

/** The goal is reached: by the stone that was just made, or by the only one that is left. */
export function isReached({ stones, steps }: Table, { goal, all }: Task): boolean {
  return steps.at(-1)?.result === goal && (!all || stones.length === 1);
}

/** How many sums it takes to show everything from here. Starting again counts as one, too. */
export function stepsToShow(table: Table, values: readonly number[], task: Task): number {
  const way = solve(table.stones.map(({ value }) => value), task);
  return way ? way.length : 1 + (solve(values, task)?.length ?? 0);
}

export interface Advice {
  /** The two stones to melt next, and the sign between them. Null when a step back helps. */
  next: { ids: [string, string]; sign: Sign } | null;
}
export function advise(table: Table, task: Task): Advice {
  const way = solve(table.stones.map(({ value }) => value), task);
  if (!way) return { next: null };
  const [{ a, b, sign }] = way;
  // Of two equal stones the one that lies in the machine already.
  const inOrder = [...table.stones].sort((one, two) => bowlOf(table, two.id) - bowlOf(table, one.id));
  const first = inOrder.find(({ value }) => value === a)!;
  const second = inOrder.find(({ value, id }) => value === b && id !== first.id)!;
  const ids: [string, string] = [first.id, second.id];
  const isInTheWay = table.bowls.some((id) => id !== null && !ids.includes(id));
  return { next: isInTheWay ? null : { ids, sign } };
}
