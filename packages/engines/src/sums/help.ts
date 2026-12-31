// The picture of a sum that helps to find its answer: dots, rows of dots, or jumps from ten to ten.
import type { Sum } from './sums.ts';

export type SumHelp =
  /** Two frames with ten places each: so many dots, and so many more, or so many that leave. */
  | { kind: 'frames'; first: number; second: number }
  | { kind: 'rows'; rows: number; cols: number }
  /** Numbers on a line where somebody lands who stops at full tens. */
  | { kind: 'jumps'; stops: number[] };

/** The way from one number to another over the next full ten. */
function jumps({ a, b, sign }: Sum): number[] {
  const way = sign === 'minus' ? -1 : 1;
  const stops = [a];
  const tens = Math.floor(b / 10) * 10;
  const ones = b % 10;
  if (tens > 0) stops.push(a + way * tens);
  const here = stops.at(-1)!;
  // So far it is to the next full ten in this direction.
  const gap = way > 0 ? (10 - (here % 10)) % 10 : here % 10;
  if (gap > 0 && gap < ones) stops.push(here + way * gap);
  if (ones > 0) stops.push(here + way * ones);
  return stops;
}

export function helpFor(sum: Sum): SumHelp {
  const { a, b, sign, answer } = sum;
  if (sign === 'times') return { kind: 'rows', rows: a, cols: b };
  // As many rows as the answer: whoever counts them has it.
  if (sign === 'divided') return { kind: 'rows', rows: answer, cols: b };
  if (Math.max(a, answer) <= 20) return { kind: 'frames', first: a, second: b };
  return { kind: 'jumps', stops: jumps(sum) };
}
