// How big everything can be, and where the signs lie: below the board, or beside it.
import { BLOCKS } from './think.ts';

/** Squares of a 9 × 9 board that a finger can still hit, in pixels. */
export const SMALLEST = 34;
/** Measured in squares: the frame around the board, and the air between two blocks. */
export const RIM = 0.3;
export const AIR = 0.14;
/** Between two buttons, measured in buttons. */
const GAP = 0.13;
/** Pixels between the board and the signs, and the lower edge of the board with its shadow. */
const PATH = 14;
const EDGE = 14;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Room {
  /** Side of a square and of a button. */
  cell: number;
  button: number;
  board: Box;
  signs: Box;
  /** Buttons beside each other. */
  across: number;
}

export interface RoomWish {
  width: number;
  height: number;
  size: number;
  hasBlocks: boolean;
  /** Signs and tools. */
  buttons: number;
  scale: number;
  isRtl: boolean;
}

/** Where a row or a column begins, measured in squares. `block` is how many of them make a block. */
export const placeOf = (index: number, block: number | undefined) => RIM + index + (block ? Math.floor(index / block) * AIR : 0);

/** Width and height of the whole board in squares. */
export function extentOf(size: number, hasBlocks: boolean): [number, number] {
  const [w, h] = hasBlocks ? BLOCKS[size] : [size, size];
  return [size + 2 * RIM + (size / w - 1) * AIR, size + 2 * RIM + (size / h - 1) * AIR];
}

/** Squares and buttons that a finger hits easily come first. What is left makes the board bigger, and the buttons a little. */
function worth(cell: number, button: number, size: number): number {
  const [enough, wide] = [cell / (size > 6 ? 44 : 60), button / 54];
  return 2.4 * Math.min(enough, 1) + Math.min(wide, 1) + 0.5 * Math.min(Math.max(enough - 1, 0), 2) + 0.4 * Math.min(Math.max(wide - 1, 0), 0.6);
}

export function planRoom({ width, height, size, hasBlocks, buttons, scale, isRtl }: RoomWish): Room {
  const [w, h] = extentOf(size, hasBlocks);
  const big = Math.min(116, Math.max(76, height * 0.125)) * scale;
  let best: Room | null = null;
  let most = -Infinity;
  for (const isBeside of [false, true]) {
    for (let lines = 1; lines <= 4; lines++) {
      const long = Math.ceil(buttons / lines);
      const [across, down] = isBeside ? [lines, long] : [long, lines];
      for (let button = big; button >= 40; button -= 2) {
        const packed = (count: number) => (count + (count - 1) * GAP) * button;
        const [pw, ph] = [packed(across), packed(down)];
        // Pressed buttons and their shadow need a little more than their size.
        if (pw > width - 4 || ph > height - 8) continue;
        const cell = Math.floor(Math.min((width - 4 - (isBeside ? pw + PATH : 0)) / w, (height - EDGE - (isBeside ? 0 : ph + PATH)) / h, 150 * scale));
        // Buttons much bigger than the squares would steal the show.
        if (button > 64 && button > cell * 1.5) continue;
        // Nine rows only just fit a telephone. Smaller buttons are better than another puzzle.
        const value = worth(cell / scale, button / scale, size) - (size > 6 && cell < SMALLEST ? 2 : 0);
        if (value <= most) continue;
        most = value;
        const [bw, bh] = [cell * w, cell * h];
        const all = isBeside ? { width: bw + PATH + pw, height: Math.max(bh, ph) } : { width: Math.max(bw, pw), height: bh + PATH + ph };
        const left = (width - all.width) / 2;
        const top = Math.max(2, (height - EDGE - all.height) / 2);
        const isSwapped = isBeside && isRtl;
        best = {
          cell,
          button,
          across,
          board: { x: isBeside ? left + (isSwapped ? pw + PATH : 0) : (width - bw) / 2, y: isBeside ? top + (all.height - bh) / 2 : top, width: bw, height: bh },
          signs: { x: isBeside ? left + (isSwapped ? 0 : bw + PATH) : (width - pw) / 2, y: isBeside ? top + (all.height - ph) / 2 : top + bh + PATH, width: pw, height: ph },
        };
      }
    }
  }
  return best ?? { cell: 20, button: 40, across: buttons, board: { x: 0, y: 0, width: 20 * w, height: 20 * h }, signs: { x: 0, y: 20 * h + PATH, width, height: 40 } };
}
