// Room for the garden, and for the sign and the watering can beside it or above it.
import type { Size } from '@zero1/engine-sdk';
import { clamp } from '../kit/pictures.ts';
import type { GardenRound } from './plan.ts';
import { equationOf, type Equation, type Stone } from './stones.ts';

export interface Spot {
  x: number;
  y: number;
}

export interface Plot {
  /** As they are seen: an upright garden has its rows as columns. */
  cols: number;
  rows: number;
  isTurned: boolean;
  /** Pixels of one place. */
  width: number;
  height: number;
  /** Size of the letters on all stones. */
  letters: number;
  /** Long sums stand in two lines where they would be tiny in one. */
  isStacked: boolean;
  /** Size of the letters on the plate of the friend, always in one line. */
  plate: number;
  isWide: boolean;
  /** Width of the panel beside the garden, or its height above it. */
  panel: number;
  /** Wood around the lawn, and lawn around the stones, in pixels. */
  frame: number;
  edge: { side: number; top: number; bottom: number };
}

const GAP = 12;
/** Share of a place that a stone may fill with letters. */
const LETTERS = { across: 0.7, down: 0.42 };
/** The same with two lines, and from which size on one line can be read well. */
const STACKED = { across: 0.66, down: 0.31 };
const READABLE = 15;
const EDGE = { side: 0.1, top: 0.24, bottom: 0.12 };

/** Width of what is written, in sizes of a letter. */
export const widthOf = (equation: Equation) => equation.reduce<number>((sum, part) => sum + (typeof part === 'number' ? 0.61 * String(part).length : 0.94), 0);
/** The same in two lines: the sign stands before the second number. */
export const stackedWidthOf = ([a, sign, b]: Equation) => (sign === undefined ? widthOf([a]) : 0.72 + 0.61 * Math.max(String(a).length, String(b).length));
/** Width of the longest of them. */
export const widest = (stones: readonly Stone[]) => Math.max(1.2, ...stones.map((stone) => widthOf(equationOf(stone))));

export function plotOf({ width, height }: Size, round: Pick<GardenRound, 'cols' | 'rows' | 'stones'>, scale: number): Plot {
  const text = widest(round.stones);
  const stackedText = Math.max(1.2, ...round.stones.map((stone) => stackedWidthOf(equationOf(stone))));
  const isSum = round.stones.some(({ sign }) => sign);
  const frame = clamp(Math.min(width, height) * 0.022, 6, 16);
  const plots = [true, false].flatMap((isWide) => {
    const panel = isWide ? clamp(width * 0.21, 116, 280) : clamp(height * 0.18, 72, 150);
    const [w, h] = isWide ? [width - panel - GAP, height] : [width, height - panel - GAP];
    return [false, true].map((isTurned): Plot => {
      const [cols, rows] = isTurned ? [round.rows, round.cols] : [round.cols, round.rows];
      const across = (w - 2 * frame) / (cols + 2 * EDGE.side);
      const down = (h - 2 * frame) / (rows + EDGE.top + EDGE.bottom);
      const placeWidth = Math.floor(Math.min(across, down * 1.32, 190 * scale));
      const placeHeight = Math.floor(Math.min(down, placeWidth * 1.02));
      const inOne = Math.min((placeWidth * LETTERS.across) / text, placeHeight * LETTERS.down);
      const inTwo = Math.min((placeWidth * STACKED.across) / stackedText, placeHeight * STACKED.down);
      const isStacked = isSum && inOne < READABLE && inTwo > inOne * 1.15;
      const letters = isStacked ? inTwo : inOne;
      return {
        cols, rows, isTurned, isWide, panel, frame,
        width: placeWidth,
        height: placeHeight,
        letters,
        isStacked,
        plate: isStacked ? Math.min(letters * 1.1, (placeWidth * 1.3) / (text + 0.7)) : letters * 1.1,
        edge: { side: EDGE.side * placeWidth, top: EDGE.top * placeHeight, bottom: EDGE.bottom * placeHeight },
      };
    });
  });
  // What can be read best, and then what can be touched best. The first of equals: a sign beside a lying garden.
  const worth = ({ letters, width, height }: Plot) => letters * Math.min(width, height, 80) ** 0.5;
  return plots.reduce((best, next) => (worth(next) > worth(best) * 1.02 ? next : best));
}
