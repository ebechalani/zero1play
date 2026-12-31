// Two hands at the same moment. Times are milliseconds.
import type { Side } from './plan.ts';

export type Meeting =
  /** Only one hand so far. */
  | { kind: 'waiting' }
  /** Both came. `gap` is the time between them, below zero when the right hand was first. */
  | { kind: 'both' | 'late'; gap: number };

/** What happened since the last throw: when each pad was pressed. */
export type Presses = Partial<Record<Side, number>>;

/** A press of the same pad again counts from the new moment, so a child who drums is never locked out. */
export const press = (before: Presses, side: Side, at: number): Presses => ({ ...before, [side]: at });

export function meet({ left, right }: Presses, within: number): Meeting {
  if (left === undefined || right === undefined) return { kind: 'waiting' };
  const gap = right - left;
  return { kind: Math.abs(gap) <= within ? 'both' : 'late', gap };
}

/** How long a single hand waits for the other one before the pad comes up again. */
export const patienceOf = (within: number) => Math.max(1500, within + 400);

/** After two misses in a row there is more time with every try, so that everybody gets the ball across. */
export const kindTime = (within: number, misses: number) => Math.min(4000, Math.round(within * 1.6 ** Math.max(0, misses - 1)));
