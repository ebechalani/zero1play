// Where the board, the two players and the tools go. A number game without a screen, so that a test can try every stage.
import type { Size } from '@zero1/engine-sdk';

export interface Table {
  /** `sides`: the players sit left and right of the board. `stacked`: above and below it. */
  mode: 'sides' | 'stacked';
  board: Size;
  /** Pixels: how wide a column at the side is, or how high a row above and below. */
  seat: number;
  gap: number;
}

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const inside = (width: number, height: number, aspect: number): Size => (width / height > aspect ? { width: height * aspect, height } : { width, height: width / aspect });

/** Chooses the arrangement in which the board is bigger. `aspect` is its width divided by its height. */
export function arrangeTable({ width, height }: Size, aspect: number): Table {
  const gap = between(Math.min(width, height) * 0.025, 6, 20);
  const column = between(width * 0.17, 104, 200);
  const row = between(height * 0.14, 54, 104);
  const beside = inside(Math.max(1, width - 2 * (column + gap)), height, aspect);
  const below = inside(width, Math.max(1, height - 2 * (row + gap)), aspect);
  if (beside.width < below.width) return { mode: 'stacked', board: below, seat: row, gap };
  // Whatever the board leaves free makes the players bigger.
  return { mode: 'sides', board: beside, seat: between((width - beside.width) / 2 - gap, column, 240), gap };
}
