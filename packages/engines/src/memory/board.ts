// How the cards lie on the table. All numbers are pixels.
import type { Grid, Size } from '@zero1/engine-sdk';
import { arrangeTable } from '../kit/match/layout.ts';

/** Room for rings and signs around the cards. */
export const EDGE = 12;

/** Width of a card divided by its height. Within these limits cards fill the room they get. */
const SLIMMEST = 0.8;
const WIDEST = 1.25;
/** Words need more width than pictures. */
const WIDEST_WITH_WORDS = 1.9;
/** Cards may be this much smaller when that avoids gaps in the last row. */
const TIDINESS = 0.2;
/** The widest card on a tablet. On a whiteboard it grows with the stage. */
const USUAL_MAX = 270;
const USUAL_STAGE = 640;

interface BoardWishes {
  count: number;
  room: Size;
  /** Bigger pieces for whiteboards, from `env.scale`. */
  scale: number;
  /** Width that the longest word needs to be read with ease. 0 without words. */
  wordWidth: number;
}

/** The arrangement with the biggest pictures, or, with words, the one in which both can be recognised best. */
export function arrange({ count, room, scale, wordWidth }: BoardWishes): Grid {
  const gap = Math.round(Math.min(28, Math.max(6, Math.sqrt((room.width * room.height) / count) * 0.085)));
  const max = USUAL_MAX * scale * Math.max(1, Math.min(room.width, room.height) / USUAL_STAGE);
  const widest = wordWidth > 0 ? WIDEST_WITH_WORDS : WIDEST;
  let best: Grid = { cols: 0, rows: 0, width: 0, height: 0, gap };
  let bestScore = 0;
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const cell = { width: (room.width - gap * (cols - 1)) / cols, height: (room.height - gap * (rows - 1)) / rows };
    const width = Math.floor(Math.min(cell.width, cell.height * widest, max * Math.sqrt(widest)));
    const height = Math.floor(Math.min(cell.height, cell.width / SLIMMEST, max));
    const empty = (cols * rows - count) / cols;
    const legible = wordWidth > 0 ? Math.min(1, width / wordWidth) : 1;
    const score = Math.min(width, height) * legible * (1 - TIDINESS * empty) + Math.max(width, height) * 0.01;
    if (score > bestScore) {
      best = { cols, rows, width, height, gap };
      bestScore = score;
    }
  }
  return best;
}

/** The shape of a board between two players on which the cards are biggest: its width divided by its height. */
export function tableAspect(stage: Size, count: number): number {
  let [best, biggest] = [1, 0];
  for (let aspect = 0.5; aspect <= 2.6; aspect += 0.1) {
    const { board } = arrangeTable(stage, aspect);
    const { width, height } = arrange({ count, room: { width: board.width - 2 * EDGE, height: board.height - 2 * EDGE }, scale: 1, wordWidth: 0 });
    const size = Math.min(width, height) + Math.max(width, height) * 0.01;
    if (size > biggest) [best, biggest] = [aspect, size];
  }
  return best;
}

/** Vowel marks need no width. */
const lettersOf = (text: string) => text.replace(/\p{M}/gu, '').length;

/** Letters of the longest word in these names. */
export const longestOf = (names: readonly string[]): number => Math.max(0, ...names.flatMap((name) => name.split(/\s+/)).map(lettersOf));

/** Pixels that a word needs on a card, in letters of a comfortable size. */
export const widthOf = (letters: number): number => (letters > 0 ? letters * 14 + 24 : 0);

/** Several words that would be too small in one line on a card that is so wide. */
export const needsTwoLines = (name: string, width: number): boolean => /\s/.test(name) && lettersOf(name) * 11 > width * 0.8;

/** Pixels, from the middle of the board. */
export interface Point {
  x: number;
  y: number;
}
export interface Spot extends Point {
  col: number;
  row: number;
}

/** Where every card lies. The last row is centred. */
export function spotsIn({ cols, rows, width, height, gap }: Grid, count: number, isMirrored: boolean): Spot[] {
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? count - row * cols : cols;
    const col = (i % cols) + (cols - inRow) / 2;
    const x = (col - (cols - 1) / 2) * (width + gap);
    return { col, row, x: isMirrored ? -x : x, y: (row - (rows - 1) / 2) * (height + gap) };
  });
}

/** Which card comes at this step, when somebody walks through the rows like a snake and never has to jump back. */
export function snake(step: number, cols: number, count: number): number {
  const row = Math.floor(step / cols);
  return row % 2 === 0 ? step : Math.min(count, (row + 1) * cols) - 1 - (step % cols);
}

/** A picture that is smaller than this is hard to recognise. */
const CLEAR = 96;
/** Letters of 18 pixels need this share of the comfortable width. */
const READABLE = 0.9;
/** A card that comes closer than this would hide half of the board. */
const CLOSEST = 2.2;

/** On a small board a card comes this much closer when it is turned over, and never less than `least`. There must be room for two of them. */
export function closenessOf({ width, height, gap }: Grid, room: Size, words: Size, least = 1): number {
  const wished = Math.max(least, CLEAR / width, (CLEAR + words.height) / height, (words.width * READABLE) / width);
  const one = Math.min(room.width / width, room.height / height);
  const two = Math.max((room.width - gap) / 2 / width, (room.height - gap) / 2 / height);
  return Math.max(1, Math.min(CLOSEST, wished, one, two));
}

/** Width of a lens in front of a card of this size. Its ring goes around the picture, or around the longest word. */
export function lensOver({ width, height }: Size, letters: number): number {
  // As big as in memory.css.
  const letter = Math.min(height * 0.4, width * 0.26);
  return Math.max(Math.min(width, height) * 1.15, Math.min(width, letters * letter * 0.75));
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/** Where one or two cards of this size can be seen completely: inside the room, and beside each other. */
export function sideBySide(spots: readonly Point[], size: Size, room: Size, gap: number): Point[] {
  const limit = { x: Math.max(0, (room.width - size.width) / 2), y: Math.max(0, (room.height - size.height) / 2) };
  const places = spots.map(({ x, y }) => ({ x: clamp(x, limit.x), y: clamp(y, limit.y) }));
  if (places.length < 2) return places;
  const [a, b] = places;
  const half = { x: (size.width + gap) / 2, y: (size.height + gap) / 2 };
  const missing = { x: 2 * half.x - Math.abs(a.x - b.x), y: 2 * half.y - Math.abs(a.y - b.y) };
  if (missing.x <= 0 || missing.y <= 0) return places;
  // Both step aside, the shorter way, if there is room for both.
  const fits = { x: limit.x >= half.x, y: limit.y >= half.y };
  const axis = fits.x && (missing.x <= missing.y || !fits.y) ? 'x' : 'y';
  const middle = clamp((a[axis] + b[axis]) / 2, Math.max(0, limit[axis] - half[axis]));
  const side = a[axis] <= b[axis] ? -1 : 1;
  return [
    { ...a, [axis]: middle + side * half[axis] },
    { ...b, [axis]: middle - side * half[axis] },
  ];
}
