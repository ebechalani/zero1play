// Shares out the stage, for every shape of screen. All numbers are pixels.
import type { CSSProperties } from 'react';

export interface Box { x: number; y: number; width: number; height: number }

export const placed = ({ x, y, width, height }: Box): CSSProperties => ({ left: x, top: y, width, height });

const clamp = (value: number, least: number, most: number) => Math.max(least, Math.min(most, value));
/** Width of the chameleon on its pot divided by its height. */
const FRIEND = 0.8;
const GAP = 8;

const middle = (box: Box, width: number, height: number): Box => ({ x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height });

export interface PaintPlan {
  friend: Box;
  bubble: Box;
  /** The tubes with the drops that were taken from them. */
  shelf: Box;
  /** The height of the places where drops are counted, above the tubes. */
  tally: number;
  palette: Box;
  sponge: Box;
}

export function planPaintStage({ width, height, scale, tubes }: { width: number; height: number; scale: number; tubes: number }): PaintPlan {
  const isWide = width > height * 1.05;
  const bigger = Math.sqrt(scale);
  let friend: Box;
  let bubble: Box;
  let right: Box;
  let shelfHeight: number;
  if (isWide) {
    const words = clamp(height * 0.17, 50, 120);
    const side = Math.min(width * 0.33, (height - words - GAP) * FRIEND);
    const tall = Math.min(height - words - GAP, side / FRIEND);
    const top = Math.max(0, (height - words - GAP - tall) / 2);
    bubble = { x: 0, y: top, width: side, height: words };
    friend = { x: (side - tall * FRIEND) / 2, y: top + words + GAP, width: tall * FRIEND, height: tall };
    right = { x: side + 2 * GAP, y: 0, width: width - side - 2 * GAP, height };
    shelfHeight = clamp(height * 0.47 * bigger, 118, 380);
  } else {
    const tall = clamp(height * 0.3, 100, 360);
    friend = { x: 0, y: 0, width: tall * FRIEND, height: tall };
    const words = clamp(tall * 0.55, 56, 130);
    bubble = { x: friend.width + GAP, y: (tall - words) / 2, width: Math.min(width - friend.width - GAP, words * 3.4), height: words };
    right = { x: 0, y: tall + GAP, width, height: height - tall - GAP };
    shelfHeight = Math.max(118, Math.min(height * 0.34 * bigger, height * 0.39, 340));
  }
  const shelfWidth = Math.min(right.width, tubes * shelfHeight * 0.56);
  const shelf: Box = { x: right.x + (right.width - shelfWidth) / 2, y: right.y, width: shelfWidth, height: shelfHeight };
  const below: Box = { x: right.x, y: right.y + shelfHeight + GAP, width: right.width, height: right.height - shelfHeight - GAP };
  const sponge = clamp(below.height * 0.34, 60, 110);
  const paletteWidth = Math.min(below.width - sponge * 0.55, below.height * 1.8);
  const paletteHeight = Math.min(below.height, paletteWidth / 1.3);
  const palette = middle({ ...below, width: below.width - sponge * 0.55 }, paletteWidth, paletteHeight);
  return {
    friend, bubble, shelf, palette,
    tally: Math.max(44, shelfHeight * 0.27),
    sponge: { x: palette.x + paletteWidth - sponge * 0.45, y: palette.y + paletteHeight - sponge, width: sponge, height: sponge },
  };
}

export interface LightPlan {
  /** The white cloth on which the lamps shine. */
  wall: Box;
  floor: number;
  friend: Box;
  bubble: Box;
  lamps: Box[];
  lamp: number;
  /** The buttons for brighter and dimmer; 0 without them. */
  button: number;
  isBeside: boolean;
}

export function planLightStage({ width, height, scale, hasButtons }: { width: number; height: number; scale: number; hasButtons: boolean }): LightPlan {
  const bigger = Math.sqrt(scale);
  const column = Math.min(width / 3, Math.max(340, width * 0.27));
  const button = hasButtons ? Math.min(clamp(height * 0.11 * bigger, 48, 76), Math.max(44, (column - 14) / 2)) : 0;
  const least = 74;
  const isBeside = hasButtons && column >= least + 2 * button + 12;
  const wished = clamp(height * 0.27 * bigger, least, 190);
  const lamp = Math.min(wished, isBeside ? column - 2 * button - 12 : column - 8);
  const row = lamp + (hasButtons && !isBeside ? button + 4 : 0);
  const front = row + GAP;
  const wallHeight = height - front;
  const curtain = Math.min(width * 0.1, 110);
  const tall = Math.min(wallHeight * 0.8, (width * 0.68) / FRIEND);
  const words = clamp(wallHeight * 0.14, 34, 104);
  const lamps = [0, 1, 2].map((i): Box => ({ x: width / 2 + (i - 1.5) * column, y: height - row, width: column, height: row }));
  return {
    wall: { x: curtain * 0.6, y: 0, width: width - curtain * 1.2, height: wallHeight },
    floor: wallHeight * 0.86,
    friend: { x: (width - tall * FRIEND) / 2, y: wallHeight - tall + 4, width: tall * FRIEND, height: tall },
    bubble: { x: width * 0.16, y: Math.max(8, wallHeight * 0.055), width: width * 0.68, height: words },
    lamps, lamp, button, isBeside,
  };
}
