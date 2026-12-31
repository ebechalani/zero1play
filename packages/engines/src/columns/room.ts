// How large everything is: the paper with the sum, and the blocks beside it.
import type { Size } from '@zero1/engine-sdk';

/** All measures of the paper are in cells: one digit in two by two squares. */
export const SIDE = 0.3;
export const SIGN = 0.9;
export const RESULT = 1.04;
export const FOOT = 0.32;
/** Above the first number: with places for small notes, or without. */
export const headOf = (hasNotes: boolean) => (hasNotes ? 0.92 : 0.4);
export const paperSize = (cols: number, rows: number, hasNotes: boolean) => ({ width: SIDE * 2 + SIGN + cols, height: headOf(hasNotes) + rows + RESULT + FOOT });

/** Measures of the blocks are in cubes. A lane has room for towers of ten with a small gap in the middle. */
export const FIVE_GAP = 0.3;
export const LANE_HEIGHT = 10 + FIVE_GAP + 0.7;
export const LANE_PAD = 0.45;
export const GROUP_GAP = 0.7;
export const MAT_EDGE = 0.55;
const LANE_GAP = 0.3;
/** Rods and plates are wider than cubes, unless there are many towers of them. */
export const blockWidth = (place: number, towers: number) => (place === 0 ? 1 : towers > 3 ? 1.7 : 2.5);
const sum = (numbers: number[]) => numbers.reduce((all, one) => all + one, 0);
export const laneWidth = (place: number, groups: number[]) => sum(groups) * (blockWidth(place, sum(groups)) + 0.12) + (groups.length - 1) * GROUP_GAP + LANE_PAD * 2;
const matWidth = (places: number[], towers: number[][]) => sum(places.map((place) => laneWidth(place, towers[place]))) + (places.length - 1) * LANE_GAP + MAT_EDGE * 2;
const MAT_HEIGHT = LANE_HEIGHT + MAT_EDGE * 2;

export interface Room {
  /** Pixels of a cell on the paper, and of a cube. */
  cell: number;
  cube: number;
  /** The lanes that can be seen, the largest place first. Where all of them would be tiny there are two: the active one and the next. */
  places: number[];
  /** The blocks lie below the paper instead of beside it. */
  isStacked: boolean;
}

const GAP = 14;
const LARGEST = 165;

export function planRoom({ width, height }: Size, paper: Size, towers: number[][] | null, active: number): Room {
  const alone = Math.min(width / paper.width, height / paper.height, LARGEST);
  if (!towers) return { cell: alone, cube: 0, places: [], isStacked: false };
  const all = towers.map((_, place) => place).reverse();
  const last = Math.min(active + 1, towers.length - 1);
  const choices = [{ places: all, worth: 1 }, { places: last > 0 ? [last, last - 1] : [0], worth: 0.45 }];
  let best: Room = { cell: 0, cube: 0, places: all, isStacked: false };
  let most = -1;
  for (const { places, worth } of choices) {
    const wide = matWidth(places, towers);
    for (const isStacked of [false, true]) {
      const largest = Math.min(60, isStacked ? width / wide : height / MAT_HEIGHT);
      for (let cube = 7; cube <= largest; cube += 0.5) {
        const cell = isStacked ? Math.min(alone, (height - GAP * 2 - cube * MAT_HEIGHT) / paper.height) : Math.min(alone, (width - GAP - cube * wide) / paper.width);
        // Digits matter more than cubes, and cubes larger than half a cell only take room away.
        const score = cell <= 0 ? -1 : cell * cell * Math.min(cube, cell * 0.45) * worth;
        if (score > most) [best, most] = [{ cell, cube, places, isStacked }, score];
      }
    }
  }
  return best;
}
