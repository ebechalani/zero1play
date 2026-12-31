// A number line: which marks it has, and which of them have a number. Everything is whole numbers;
// a line of tenths counts its tenths, and `per` tells how many of them make one.
import type { Rng } from '@zero1/core';

export interface Line {
  from: number;
  to: number;
  /** From one mark to the next. */
  step: number;
  /** From one written number to the next. */
  written: number;
  per: 1 | 10;
}

export type Writing = 'all' | 'some' | 'steps';

export interface LineWish {
  /** The largest number. */
  max: number;
  writing: Writing;
  tenths: boolean;
}

export const lengthOf = ({ from, to }: Line) => to - from;
export const marksOf = ({ from, to, step }: Line) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
export const isWritten = ({ from, written }: Line, value: number) => (value - from) % written === 0;
/**
 * Whether a mark shows its number. On a line where all are written the wanted one can be hidden. Whoever looks
 * for its place would only have to find the empty mark, so then every second number is missing.
 */
export function showsNumber({ line, value, isHidden, mode }: { line: Line; value: number; isHidden: boolean; mode: 'read' | 'place' }, mark: number): boolean {
  if (!isWritten(line, mark)) return false;
  if (!isHidden || mark === line.from || mark === line.to) return true;
  return mode === 'read' ? mark !== value : ((mark - value) / line.step) % 2 !== 0;
}
/** The marks beside a number, for the first hint. */
export function around({ from, to, step }: Line, value: number): number[] {
  const at = (value - from) / step;
  return [from + (Math.ceil(at) - 1) * step, from + (Math.floor(at) + 1) * step].filter((mark) => mark >= from && mark <= to);
}

/** How a number is typed: with a comma for tenths. */
export const typedAs = (value: number, per: Line['per']) => (per === 1 || value % per === 0 ? String(value / per) : `${Math.floor(value / per)},${value % per}`);

/** What somebody typed, in the units of the line. Null when it is no such number. */
export function readTyped(typed: string, per: Line['per']): number | null {
  if (!/^\d+(,\d?)?$/.test(typed)) return null;
  const [whole, part = ''] = typed.split(',');
  return per === 1 ? (part === '' ? Number(whole) : null) : Number(whole) * per + Number(part || 0);
}

type Scale = [length: number, step: number, written: number];
/** From easy to hard. A phone has room for twenty steps. */
const SCALES: Record<Writing, Scale[]> = {
  all: [[10, 1, 1], [100, 10, 10], [1000, 100, 100]],
  some: [[10, 1, 5], [20, 1, 5], [20, 1, 10], [100, 10, 50], [200, 10, 50], [1000, 100, 500]],
  steps: [[10, 2, 10], [20, 2, 10], [40, 2, 20], [50, 5, 25], [100, 5, 50], [200, 25, 100], [500, 25, 100], [1000, 50, 200], [1000, 50, 500]],
};
const TENTHS: Record<Writing, Scale[]> = {
  all: [[10, 1, 1]],
  some: [[10, 1, 5], [20, 1, 5], [20, 1, 10]],
  steps: [[20, 1, 10], [20, 2, 10], [50, 5, 10], [100, 5, 50]],
};

/** The scale for this round: the easy ones first, the hard ones last. */
function scaleFor(rng: Rng, { max, writing, tenths }: LineWish, progress: number): { scale: Scale; top: number } {
  const top = tenths ? Math.min(max, 10) * 10 : max;
  const fitting = (tenths ? TENTHS : SCALES)[writing].filter(([length]) => length <= top);
  // Where numbers go up to 1000 nobody needs a line up to 10.
  const worthy = fitting.filter(([length]) => length * 50 >= top);
  const at = progress * (worthy.length - 1) + rng.next() * 0.6 - 0.3;
  return { scale: worthy[Math.min(worthy.length - 1, Math.max(0, Math.round(at)))], top };
}

/** `progress` goes from 0 in the first round to 1 in the last one. The first line begins at zero. */
export function makeLine(rng: Rng, wish: LineWish, progress: number): Line {
  const { scale: [length, step, written], top } = scaleFor(rng, wish, progress);
  // Lines begin at a number that is easy to go on from: 40, not 45.
  const grid = Math.max(written, 10);
  const last = Math.floor((top - length) / grid);
  const first = progress === 0 || last === 0 ? 0 : wish.writing === 'steps' ? rng.int(1, last) : rng.int(0, last);
  return { from: first * grid, to: first * grid + length, step, written, per: wish.tenths ? 10 : 1 };
}

export interface OpenLine {
  line: Line;
  value: number;
  /** How far beside the place is still right. */
  within: number;
}

/** A line with nothing on it but its ends, and at the beginning its middle. */
export function makeOpen(rng: Rng, { max, tenths }: LineWish, progress: number): OpenLine {
  const top = tenths ? Math.min(max, 10) * 10 : max;
  // Up to 1000 the way there leads over lines up to 100.
  const lengths = [10, 20, 50, 100, 200, 500, 1000].filter((length) => length <= top && length * 10 >= top);
  const length = lengths[Math.min(lengths.length - 1, Math.round(progress * (lengths.length - 1)))];
  const last = Math.floor((top - length) / length);
  const from = progress < 0.5 ? 0 : rng.int(0, last) * length;
  const hasMiddle = progress < 0.4;
  const line: Line = { from, to: from + length, step: length / 10, written: hasMiddle ? length / 2 : length, per: tenths ? 10 : 1 };
  const within = length * (hasMiddle ? 0.1 : 0.075);
  const grain = Math.max(1, length / (progress < 0.6 ? 10 : 20));
  const values = Array.from({ length: Math.floor(length / grain) + 1 }, (_, i) => from + i * grain)
    .filter((value) => Number.isInteger(value) && marksOf({ ...line, step: line.written }).every((mark) => Math.abs(mark - value) > within));
  return { line, value: rng.pick(values), within };
}
