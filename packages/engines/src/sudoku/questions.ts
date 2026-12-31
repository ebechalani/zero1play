// What a puzzle asks: every gap when there are few of them, otherwise every row. At most eight.
import type { Puzzle } from './think.ts';

const MOST = 8;

export interface Question {
  id: string;
  cells: number[];
}

export function questionsOf({ size, given, cages }: Puzzle): Question[] {
  const gaps = given.flatMap((sign, cell) => (sign ? [] : [cell]));
  if (gaps.length <= MOST && cages.length === 0) return gaps.map((cell) => ({ id: `gap-${cell + 1}`, cells: [cell] }));
  // Nine rows are eight questions: the last two belong together.
  const rows = Array.from({ length: Math.min(size, MOST) }, (_, row): Question => ({ id: `row-${row + 1}`, cells: gaps.filter((cell) => Math.min(Math.floor(cell / size), MOST - 1) === row) }));
  return rows.filter(({ cells }) => cells.length > 0);
}
