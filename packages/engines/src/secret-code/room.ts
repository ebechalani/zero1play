// How large everything is. Pure, so that a test can look at every screen.
import type { Size } from '@zero1/engine-sdk';

export interface LockRoom {
  /** The notes stand beside the door, not above it. */
  isWide: boolean;
  /** The key is beside the row, not below it. */
  isLow: boolean;
  /** A place in the door, and a sign in the tray. */
  spot: number;
  peg: number;
  perShelf: number;
  gap: number;
  door: Size;
  tray: Size;
  notes: Size;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Everything in places: how much door there is around them. */
const doorFor = (places: number, isLow: boolean) => (isLow ? { width: places * 1.16 + 3, height: 2.62 } : { width: Math.max(places * 1.16 + 1.3, 4.3), height: 4.05 });

/** Large signs in the tray matter as well, but less than large places, as long as a finger can hit them. And everybody has to read the notes. */
const worth = (spot: number, peg: number, mini: number) => spot + peg * 0.3 - Math.max(0, 44 - peg) * 8 + Math.min(mini, 32);
/** So much of the stage may belong to the notes. */
const SHARES = [0.24, 0.27, 0.3, 0.34, 0.38, 0.42];
/** Room for the edge of the notes, and for their clip. */
export const EDGE = 12;
export const CLIP = 14;

/** The arrangement with the largest places and notes that can be read. Below 44 pixels nobody could hit a sign, so the notes are the first to become smaller. */
export function lockRoom({ width, height }: Size, places: number, signs: number, isCount: boolean, scale = 1): LockRoom {
  const gap = clamp(Math.min(width, height) * 0.025, 6, 18);
  const isWide = width > height * 1.12;
  let best: LockRoom | null = null;
  let most = -Infinity;
  for (const share of SHARES) {
    const notes = isWide ? { width: clamp(width * share, 132, 440), height } : { width, height: clamp(height * share, 70, 320) };
    const main = isWide ? { width: width - notes.width - gap, height } : { width, height: height - notes.height - gap };
    for (const isLow of [false, true]) {
      for (const shelves of [1, 2]) {
        const perShelf = Math.ceil(signs / shelves);
        const shape = doorFor(places, isLow);
        for (let spot = Math.round(150 * scale); spot >= 20; spot--) {
          const peg = Math.min(Math.max(spot * 0.94, 44), (main.width - 12) / (perShelf * 1.14 + 0.3));
          const door = { width: spot * shape.width, height: spot * shape.height };
          const tray = { width: peg * (perShelf * 1.14 + 0.36), height: peg * (shelves * 1.14 + 0.3) };
          if (door.width > main.width || door.height + tray.height + gap > main.height) continue;
          // What is left over belongs to the notes.
          const spare = isWide ? Math.max(0, main.width - Math.max(door.width, tray.width) - gap * 2) * 0.5 : Math.max(0, main.height - door.height - tray.height - gap * 2) * 0.95;
          const board = isWide ? { width: Math.min(notes.width + spare, 520), height } : { width, height: notes.height + spare };
          const value = worth(spot, peg, notesPlan(board, FEW, places, isCount, spot).mini);
          if (value > most) [best, most] = [{ isWide, isLow, spot, peg, perShelf, gap, door, tray, notes: board }, value];
          break;
        }
      }
    }
  }
  return best ?? { isWide, isLow: true, spot: 20, peg: 30, perShelf: signs, gap, door: { width, height: 60 }, tray: { width, height: 40 }, notes: { width, height: 70 } };
}

/** Most locks are open after so many tries, so these are the ones that should be large. */
const FEW = 5;
/** Smaller pegs cannot be read. Rather the oldest tries go, but so many always stay. */
const READABLE = 13;
export const LEAST_NOTES = 8;

export interface NotesPlan {
  cols: number;
  rows: number;
  /** Width of a small peg. */
  mini: number;
  /** The numbers stand below the pegs, not beside them. */
  isStacked: boolean;
  /** Room of one try, in small pegs. */
  note: Size;
  /** The whole board, with its edge. */
  board: Size;
}
/** How much room one try needs, in small pegs. */
const noteFor = (places: number, isCount: boolean, isStacked: boolean) =>
  !isCount ? { width: places * 1.14 + 0.7, height: 1.72 } : isStacked ? { width: places * 1.14 + 0.7, height: 2.5 } : { width: places * 1.14 + 4.2, height: 1.5 };

/** As few columns as possible, as large as possible. There is always a line that waits for the next try. */
export function notesPlan(size: Size, tries: number, places: number, isCount: boolean, spot: number): NotesPlan {
  let count = Math.max(tries + 1, size.height > size.width ? 5 : 4);
  for (;;) {
    const plan = planFor(size, count, places, isCount, spot);
    if (plan.mini >= READABLE || count <= LEAST_NOTES) return plan;
    count = Math.max(LEAST_NOTES, count - 1);
  }
}

function planFor({ width, height }: Size, count: number, places: number, isCount: boolean, spot: number): NotesPlan {
  const inner = { width: width - EDGE * 2, height: height - EDGE * 2 - CLIP };
  let best: Omit<NotesPlan, 'board'> = { cols: 1, rows: count, mini: 0, isStacked: false, note: noteFor(places, isCount, false) };
  for (const isStacked of isCount ? [false, true] : [false]) {
    const note = noteFor(places, isCount, isStacked);
    for (let cols = 1; cols <= 5; cols++) {
      const rows = Math.ceil(count / cols);
      const mini = Math.min(inner.width / cols / note.width, inner.height / rows / note.height, spot * 0.62);
      if (mini > best.mini * 1.02) best = { cols, rows, mini, isStacked, note };
    }
  }
  const { cols, rows, mini, note } = best;
  return { ...best, board: { width: Math.min(width, Math.max(cols * note.width * mini + EDGE * 3, 120)), height: Math.min(height, rows * note.height * mini + EDGE * 3 + CLIP) } };
}
