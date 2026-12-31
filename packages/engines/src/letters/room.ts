// How large everything is on every stage. Pure, so that tests can measure.
import { fitGrid, growthOf, type Grid } from '@zero1/engine-sdk/layout/fitGrid.ts';
import type { Size } from '@zero1/engine-sdk/shared/useStageSize.ts';
import { clamp } from '../kit/pictures.ts';

/** The height of a board and its rims at both ends, measured in the size of its letters. Arabic has marks above and below. */
export const TALL = { latin: 1.72, arabic: 2.25 };
export const RIM = 1.5;
/** The place for one missing letter. */
export const WELL = { latin: 0.96, arabic: 1.12 };

export interface BoardPlan {
  /** Beside each other, or one below the other. */
  isBeside: boolean;
  picture: number;
  letter: number;
  tiles: Grid | null;
  gap: number;
}

/** A picture, a board with a word of `ems`, and `tiles` letters to choose from. */
export function planBoard({ width, height }: Size, { ems, tiles, tall, scale = 1 }: { ems: number; tiles: number; tall: number; scale?: number }): BoardPlan {
  const growth = growthOf({ width, height }) * scale;
  const gap = clamp(Math.min(width, height) * 0.035, 8, 30);
  const largest = { letter: 96 * growth, tile: 112 * growth, picture: 340 * growth };
  const planIn = (isBeside: boolean): BoardPlan & { score: number } => {
    const left = Math.min(height - 4, width * 0.42, largest.picture);
    const room = isBeside ? width - left - gap * 1.5 : width;
    const letter = Math.max(14, Math.min((room - 4) / (ems + RIM), (height * (isBeside ? (tiles ? 0.4 : 0.7) : tiles ? 0.24 : 0.32)) / tall, largest.letter));
    const rest = height - letter * tall - gap;
    const grid = tiles > 0 ? fitGrid({ count: tiles, width: room - 8, height: (isBeside ? rest : rest * 0.42) - 6, gap: gap * 0.8, max: largest.tile }) : null;
    const under = grid ? grid.rows * (grid.height + grid.gap) + gap : 0;
    const picture = isBeside ? left : Math.max(0, Math.min(rest - under, width * 0.9, largest.picture));
    const score = Math.min(letter / 56, 1.2) * 2 + (grid ? Math.min(grid.width / 80, 1.2) * 1.6 : 0) + Math.min(picture / 230, 1.2) * 1.4;
    return { isBeside, picture: Math.floor(picture), letter, tiles: grid, gap, score };
  };
  const [below, beside] = [planIn(false), planIn(true)];
  return beside.score > below.score + 0.05 ? beside : below;
}

export interface GardenPlan {
  /** Width of the place of one letter. */
  cell: number;
  letter: number;
  trough: number;
  flower: number;
  clue: number;
  /** The clue stands beside the flowers, or above them. */
  isBeside: boolean;
  cloud: number;
}

/** A long trough with a place for each letter, a flower above each of them, a clue, and clouds in the sky. */
export function planGarden({ width, height }: Size, count: number, clouds: number, tall: number, scale = 1): GardenPlan {
  const largest = 96 * growthOf({ width, height: height * 1.6 }) * scale;
  const planIn = (isBeside: boolean): GardenPlan & { score: number } => {
    const clue = clamp(isBeside ? Math.min(height * 0.72, width * 0.26) : Math.min(height * 0.32, width * 0.34), 44, 230 * scale);
    const room = width - (isBeside ? clue + 14 : 0) - 38;
    const cell = Math.min(room / count, largest, height * 0.3);
    const letter = Math.min(cell * 0.86, 84 * scale * 1.3);
    const trough = letter * tall * 0.82 + 14;
    const cloud = Math.min(((width - (isBeside ? 0 : clue)) / clouds) * 0.94, isBeside ? height * 0.24 : clue * 0.9, 130);
    // The clouds stay above the flowers wherever there is room for both.
    const sky = isBeside ? cloud * 0.72 : clue * 0.92;
    const flower = Math.max(30, Math.min(height - trough - sky, Math.max(cell * 2.5, 96), height * 0.62));
    return { cell, letter, trough, flower, clue, isBeside, cloud, score: Math.min(cell / 56, 1.3) * 2 + Math.min(flower / 130, 1.2) + Math.min(clue / 120, 1.2) };
  };
  const [above, beside] = [planIn(false), planIn(true)];
  return beside.score > above.score ? beside : above;
}

export interface SkyPlan {
  isBeside: boolean;
  /** The letter that is looked for. */
  sign: number;
  /** What is left for the balloons. */
  room: Size;
  gap: number;
  /** Width of a balloon with its word, divided by the height. */
  aspect: number;
  most: number;
}

/** A sign with a letter, and balloons. Where the stage is very low the words hang beside their balloons. */
export function planSky({ width, height }: Size, count: number, scale = 1): SkyPlan {
  const gap = clamp(Math.min(width, height) * 0.03, 6, 26);
  const growth = growthOf({ width, height }) * scale;
  const planIn = (isBeside: boolean, aspect: number): SkyPlan & { score: number } => {
    const sign = clamp(isBeside ? Math.min(width * 0.21, height * 0.5) : Math.min(height * 0.23, width * 0.4), 52, 250 * growth);
    const room = isBeside ? { width: width - sign - gap * 1.5, height: height - 6 } : { width, height: height - sign - gap };
    const most = (aspect > 1 ? 380 : 250) * growth;
    const grid = fitGrid({ count, ...room, gap, aspect, max: most });
    // What counts is how large the pictures and the words are.
    return { isBeside, sign, room, gap, aspect, most, score: Math.min(grid.height * (aspect > 1 ? 1 : 0.6), grid.width * (aspect > 1 ? 0.45 : 0.95)) + sign * 0.12 };
  };
  return [planIn(false, 0.7), planIn(true, 0.7), planIn(false, 2.1), planIn(true, 2.1)].reduce((best, plan) => (plan.score > best.score * 1.06 ? plan : best));
}
