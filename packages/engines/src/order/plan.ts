// How big the cards can be, so that the row and the table below it fit on every screen.
import type { Size } from '@zero1/engine-sdk';

/** Everything is measured in heights of a card. */
export interface RowWish {
  count: number;
  /** Width of a card. */
  width: number;
  /** Room between the places of a row, and between the cards on the table. */
  gap: number;
  /** What a place needs above and below its card: wheels, feet, the edges of a film. */
  extra: number;
  /** Something that stands before the first place, such as a locomotive. */
  head: number;
  /** The highest card, in pixels. */
  max: number;
  /** Pixels between the row and the table, for example for a text. */
  between: number;
}

export interface RowPlan {
  /** Height and width of a card. */
  height: number;
  width: number;
  /** So many places are in each row, and so many cards in each line on the table. */
  rows: number[];
  table: number[];
}

/** Shares places out over rows. The first one has less room when something stands before it. */
function shareOut(count: number, rows: number, head: number, pitch: number): number[] {
  const before = Math.round(head / pitch);
  const total = count + before;
  const shares = Array.from({ length: rows }, (_, i) => Math.floor(total / rows) + (i < total % rows ? 1 : 0));
  shares[0] -= before;
  return shares;
}

/** The space around the cards on the table, which cast shadows. */
const TABLE_GAP = 0.16;

export function planRow(room: Size, { count, width, gap, extra, head, max, between }: RowWish): RowPlan {
  const pitch = width + gap;
  let best: RowPlan = { height: 0, width: 0, rows: [count], table: [count] };
  let bestLines = Infinity;
  for (let lines = 1; lines <= Math.min(3, count); lines++) {
    const rows = shareOut(count, lines, head, pitch);
    if (rows.some((share) => share < 1)) continue;
    const across = Math.max(head + rows[0] * pitch, ...rows.slice(1).map((share) => share * pitch));
    for (let deep = 1; deep <= Math.min(4, count); deep++) {
      const table = shareOut(count, deep, 0, 1);
      const height = Math.min(max, room.width / across, room.width / (table[0] * (width + TABLE_GAP)), (room.height - between) / (lines * (1 + extra) + deep * (1 + TABLE_GAP)));
      // One row reads better than two, so more rows have to be worth it.
      if (height > best.height * (lines + deep > bestLines ? 1.06 : 1)) {
        best = { height, width: height * width, rows, table };
        bestLines = lines + deep;
      }
    }
  }
  return best;
}

/** Cuts a list into rows of these lengths. */
export function intoRows<T>(items: readonly T[], rows: readonly number[]): T[][] {
  let at = 0;
  return rows.map((share) => items.slice(at, (at += share)));
}

/* ---------- Words of a sentence ---------- */

/** Measured in letters: the space beside a word on its card, the height of a card, and the space between two cards. */
export const WORD = { ends: 1.5, high: 2.1, narrowest: 2, gap: 0.42, joint: 0.12, edge: 0.7 };

/** How many lines cards need, one after the other. */
export function linesOf(widths: readonly number[], room: number, gap: number): number {
  let [lines, x] = [1, 0];
  for (const width of widths) {
    if (x > 0 && x + width > room) {
      lines++;
      x = 0;
    }
    x += width + gap;
  }
  return lines;
}

/** The biggest letters with which the line and the table fit. `widthOf` is the width of every word in letters. */
export function planWords(room: Size, widthsInLetters: readonly number[], { min, max }: { min: number; max: number }) {
  for (let letters = max; ; letters--) {
    const widths = widthsInLetters.map((width) => Math.max(WORD.narrowest, width + WORD.ends) * letters);
    const onLine = linesOf(widths, room.width - 2 * WORD.edge * letters, WORD.joint * letters);
    const onTable = linesOf(widths, room.width, WORD.gap * letters);
    const line = WORD.high * letters;
    // Between the lines of the board there is the paper with its rule.
    const height = onLine * line * 1.22 + WORD.edge * 2 * letters + letters * 1.2 + onTable * (line + WORD.gap * letters);
    if ((height <= room.height && Math.max(...widths) <= room.width - 2 * WORD.edge * letters) || letters <= min) return { letters, onLine };
  }
}
