// Going a move square by square, by tapping or by pulling. Pure, so that a test can walk every way.
import type { DraughtsMove } from './rules.ts';

const startsWith = (path: readonly number[], steps: readonly number[]) => steps.every((at, i) => path[i] === at);
/** The moves of a piece that go on like this. */
export const fitting = (moves: readonly DraughtsMove[], from: number, steps: readonly number[]) => moves.filter((move) => move.from === from && startsWith(move.path, steps));
/** The move that ends here, if one does. */
export const finished = (moves: readonly DraughtsMove[], from: number, steps: readonly number[]) => fitting(moves, from, steps).find(({ path }) => path.length === steps.length);

/** Everywhere the piece can come down next. */
export const nextFrom = (moves: readonly DraughtsMove[], from: number, steps: readonly number[]) => new Set(fitting(moves, from, steps).flatMap(({ path }) => path.slice(steps.length, steps.length + 1)));

/** Whether all of `few` come up in `many`, in the same order. */
function isWithin(few: readonly number[], many: readonly number[]): boolean {
  let i = 0;
  for (const at of many) if (at === few[i]) i++;
  return i >= few.length;
}

/**
 * The steps that lead to a square, together with those already made. `trail` are the squares a finger came
 * across. A square further away counts when there is only one way to it. Null: not clear, or not possible.
 */
export function wayTo(moves: readonly DraughtsMove[], from: number, steps: readonly number[], to: number, trail: readonly number[] = []): number[] | null {
  const ways = new Map<string, number[]>();
  for (const { path } of fitting(moves, from, steps)) {
    for (let end = steps.length; end < path.length; end++) if (path[end] === to) ways.set(path.slice(0, end + 1).join(), path.slice(0, end + 1));
  }
  const all = [...ways.values()];
  const walked = all.filter((way) => isWithin(way.slice(steps.length, -1), trail)).sort((one, two) => two.length - one.length);
  if (walked[0]) return walked[0];
  // Back where it began means "no, not this one", unless somebody really went all around.
  return all.length === 1 && to !== from ? all[0]! : null;
}

/** The next step that takes this piece: children often tap what they want to take. */
export function wayOver(moves: readonly DraughtsMove[], from: number, steps: readonly number[], victim: number): number[] | null {
  const ends = new Set(fitting(moves, from, steps).flatMap(({ path, took }) => (took[steps.length] === victim ? [path[steps.length]!] : [])));
  return ends.size === 1 ? [...steps, ...ends] : null;
}
