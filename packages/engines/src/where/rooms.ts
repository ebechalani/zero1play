// How the parts of a stage share the room. Pure numbers, so that a test can try every screen.
import type { Size } from '@zero1/engine-sdk';
import { clamp } from '../kit/pictures.ts';

export interface NameRoom {
  /** Answers beside the picture instead of below it. */
  isWide: boolean;
  gap: number;
  /** Height of the question. */
  ask: number;
  /** Width of the white frame. */
  frame: number;
  /** Without its frame. */
  scene: Size;
  cols: number;
  tile: Size;
  /** The small picture on an answer. */
  mini: Size;
  /** The small picture stands above the words. */
  isStacked: boolean;
}

/** Around the stage, for the rings and signs of the pieces. */
export const EDGE = 8;
const ASK = (height: number, scale: number) => Math.round(clamp(height * 0.115, 46, 78) * Math.min(scale, 1.25));

/** `isLong` is for answers with two conditions: "in the basket, on the robot’s left". */
export function planName({ width: fullWidth, height: fullHeight }: Size, count: number, hasPictures: boolean, scale = 1, isLong = false): NameRoom {
  const width = Math.max(1, fullWidth - 2 * EDGE);
  const height = Math.max(1, fullHeight - 2 * EDGE);
  const gap = Math.round(clamp(Math.min(width, height) * 0.028, 8, 22));
  const frame = Math.round(clamp(Math.min(width, height) * 0.014, 5, 10));
  const ask = ASK(height, scale);
  const isWide = width > height * 1.12;
  const sceneOf = (sideWidth: number, sideHeight: number): Size => ({ width: Math.max(1, Math.round(sideWidth - 2 * frame)), height: Math.max(1, Math.round(sideHeight - ask - gap - 2 * frame)) });

  if (isWide) {
    const column = Math.round(clamp(width * 0.31 * Math.min(scale, 1.2), 190, 420));
    const tile = { width: column, height: Math.floor(Math.min((height - gap * (count - 1)) / count, column * 0.72)) };
    // Tall tiles have the picture above the words.
    const isStacked = hasPictures && tile.height > 132 && tile.width < tile.height * 1.75;
    return { isWide, gap, ask, frame, scene: sceneOf(width - column - gap, height), cols: 1, tile, isStacked, mini: miniIn(tile, isStacked) };
  }
  // Below the picture: three small tiles in a row, or two rows of two. On a tall phone each answer has a line of its own.
  const line = clamp(height * (count > 3 ? 0.105 : 0.135), 60, 110);
  const inLines = count * (line + gap) < height * 0.5 && height - ask - count * (line + gap) - gap > width * 0.62;
  const cols = inLines ? 1 : count === 3 && hasPictures ? 3 : 2;
  const rows = Math.ceil(count / cols);
  const tileWidth = Math.floor((width - gap * (cols - 1)) / cols);
  // Long words need the whole width of a small tile, so the picture goes above them.
  const isStacked = hasPictures && (cols === 3 || (cols === 2 && isLong));
  const tileHeight = Math.floor(cols === 1 ? line : cols === 3 ? clamp(height * 0.27, 96, tileWidth * 1.12) : isStacked ? clamp(height * 0.2, 79, 160) : clamp(height * 0.17, 64, 150));
  const tile = { width: tileWidth, height: tileHeight };
  return { isWide, gap, ask, frame, scene: sceneOf(width, height - rows * (tileHeight + gap)), cols, tile, isStacked, mini: miniIn(tile, isStacked) };
}

/** Room for the words: beside the picture more than half, below it two lines at least. */
function miniIn({ width, height }: Size, isStacked: boolean): Size {
  if (isStacked) return { width: Math.floor(width * 0.88), height: Math.floor(Math.min(height * 0.6, height - (height < 96 ? 44 : 54))) };
  const side = Math.floor(Math.min(height * 0.84, width * 0.42));
  return { width: Math.floor(Math.min(side * 1.2, width * 0.42)), height: side };
}

export interface PutRoom {
  isWide: boolean;
  gap: number;
  ask: number;
  frame: number;
  scene: Size;
  /** The table from which things are taken. */
  tray: Size;
  piece: number;
}

export function planPut({ width: fullWidth, height: fullHeight }: Size, scale = 1): PutRoom {
  const width = Math.max(1, fullWidth - 2 * EDGE);
  const height = Math.max(1, fullHeight - 2 * EDGE);
  const gap = Math.round(clamp(Math.min(width, height) * 0.028, 8, 22));
  const frame = Math.round(clamp(Math.min(width, height) * 0.014, 5, 10));
  const ask = Math.round(ASK(height, scale) * 1.08);
  const isWide = width > height * 1.12;
  const big = Math.min(scale, 1.25);
  const tray = isWide
    ? { width: Math.round(clamp(width * 0.2 * big, 104, 250)), height: height - ask - gap }
    : { width, height: Math.round(clamp(height * 0.21 * big, 84, 190)) };
  const scene = isWide
    ? { width: width - tray.width - gap - 2 * frame, height: height - ask - gap - 2 * frame }
    : { width: width - 2 * frame, height: height - ask - tray.height - 2 * gap - 2 * frame };
  return { isWide, gap, ask, frame, tray, scene, piece: Math.round(isWide ? Math.min(tray.width * 0.84, tray.height * 0.5) : tray.height * 0.86) };
}

export interface HandsRoom {
  isWide: boolean;
  gap: number;
  /** The square in which the hand turns. */
  hand: number;
  answer: Size;
}

/** The hand is in the middle, left at the left and right at the right. Upright, both answers lie below. */
export function planHands({ width: fullWidth, height: fullHeight }: Size, scale = 1): HandsRoom {
  const width = Math.max(1, fullWidth - 2 * EDGE);
  const height = Math.max(1, fullHeight - 2 * EDGE);
  const gap = Math.round(clamp(Math.min(width, height) * 0.035, 10, 32));
  const isWide = width > height * 1.12;
  if (isWide) {
    const answer = Math.round(clamp(width * 0.23 * Math.min(scale, 1.2), 120, 300));
    return { isWide, gap, hand: Math.floor(Math.min(height, width - 2 * (answer + gap))), answer: { width: answer, height: Math.floor(Math.min(height * 0.86, answer * 1.22)) } };
  }
  const answer = { width: Math.floor((width - gap) / 2), height: Math.floor(clamp(height * 0.3, 104, 240)) };
  return { isWide, gap, hand: Math.floor(Math.min(width, height - answer.height - gap)), answer };
}
