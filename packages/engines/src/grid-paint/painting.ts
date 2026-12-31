// What a painted sheet means. No screen, so that tests can paint too.
import type { Design } from './design.ts';

/** Row by row: 0 for an empty square, otherwise the number of a kind. */
export type Cells = readonly number[];

/** So many squares glow at once at most. More would be a wall of light. */
const GLOWING = 6;

export const startingCells = ({ target, given }: Design): number[] => target.map((kind, i) => (given[i] ? kind : 0));

export const differences = ({ target }: Pick<Design, 'target'>, cells: Cells): number[] => target.flatMap((kind, i) => (cells[i] === kind ? [] : [i]));

/** Where a hint points: first at squares that have something else in them, then at empty ones. */
export function placesToShow(design: Pick<Design, 'target'>, cells: Cells): number[] {
  const all = differences(design, cells);
  return [...all.filter((i) => cells[i] !== 0), ...all.filter((i) => cells[i] === 0)].slice(0, GLOWING).sort((a, b) => a - b);
}

/** One question for each row in which there is something to paint. */
export function questionsOf({ target, given, cols, rows }: Design): number[] {
  return Array.from({ length: rows }, (_, row) => row).filter((row) => target.some((kind, i) => kind !== 0 && !given[i] && Math.floor(i / cols) === row));
}

export const isRowRight = ({ target, cols }: Design, cells: Cells, row: number) => target.slice(row * cols, (row + 1) * cols).every((kind, x) => cells[row * cols + x] === kind);

/** Something lies there that belongs somewhere else. Empty squares are only not finished. */
export const isRowMistaken = ({ target, cols }: Design, cells: Cells, row: number) => target.slice(row * cols, (row + 1) * cols).some((kind, x) => cells[row * cols + x] !== 0 && cells[row * cols + x] !== kind);

/** As much is painted as there is to paint, so somebody may think that it is done. */
export const looksFinished = ({ target }: Pick<Design, 'target'>, cells: Cells) => cells.filter(Boolean).length >= target.filter(Boolean).length;

/** All squares that a quick finger has passed on its way from one to another, without the first. */
export function between(from: number, to: number, cols: number): number[] {
  const [x0, y0, x1, y1] = [from % cols, Math.floor(from / cols), to % cols, Math.floor(to / cols)];
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  return Array.from({ length: steps }, (_, i) => Math.round(y0 + ((y1 - y0) * (i + 1)) / steps) * cols + Math.round(x0 + ((x1 - x0) * (i + 1)) / steps));
}

/** Where the painting of several mirrors appears: this square, and its images. */
export function imagesOf(index: number, cols: number, rows: number, mirrors: 0 | 1 | 2): number[] {
  const [x, y] = [index % cols, Math.floor(index / cols)];
  const across = mirrors > 0 ? [x, cols - 1 - x] : [x];
  const down = mirrors > 1 ? [y, rows - 1 - y] : [y];
  return [...new Set(down.flatMap((row) => across.map((col) => row * cols + col)))];
}
