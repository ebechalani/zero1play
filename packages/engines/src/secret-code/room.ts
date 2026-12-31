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

/** Large signs in the tray matter as well, but less than large places, as long as a finger can hit them. */
const worth = (spot: number, peg: number) => spot + peg * 0.3 - Math.max(0, 44 - peg) * 3;

/** The arrangement with the largest places. Below 44 pixels nobody could hit them, so the notes are the first to become smaller. */
export function lockRoom({ width, height }: Size, places: number, signs: number, scale = 1): LockRoom {
  const gap = clamp(Math.min(width, height) * 0.025, 6, 18);
  const isWide = width > height * 1.12;
  const notes = isWide ? { width: clamp(width * 0.27, 132, 400), height } : { width, height: clamp(height * 0.24, 70, 250) };
  const main = isWide ? { width: width - notes.width - gap, height } : { width, height: height - notes.height - gap };
  let best: LockRoom | null = null;
  for (const isLow of [false, true]) {
    for (const shelves of [1, 2]) {
      const perShelf = Math.ceil(signs / shelves);
      const shape = doorFor(places, isLow);
      for (let spot = Math.round(150 * scale); spot >= 20; spot--) {
        const peg = Math.min(Math.max(spot * 0.94, 44), (main.width - 12) / (perShelf * 1.14 + 0.3));
        const door = { width: spot * shape.width, height: spot * shape.height };
        const tray = { width: peg * (perShelf * 1.14 + 0.36), height: peg * (shelves * 1.14 + 0.3) };
        if (door.width > main.width || door.height + tray.height + gap > main.height) continue;
        if (!best || worth(spot, peg) > worth(best.spot, best.peg)) best = { isWide, isLow, spot, peg, perShelf, gap, door, tray, notes };
        break;
      }
    }
  }
  if (!best) return { isWide, isLow: true, spot: 20, peg: 30, perShelf: signs, gap, door: { width: main.width, height: 60 }, tray: { width: main.width, height: 40 }, notes };
  // What is left over belongs to the notes.
  const spare = isWide ? Math.max(0, main.width - Math.max(best.door.width, best.tray.width) - gap * 2) * 0.5 : Math.max(0, main.height - best.door.height - best.tray.height - gap * 2) * 0.7;
  return { ...best, notes: isWide ? { width: Math.min(notes.width + spare, 520), height } : { width, height: notes.height + spare } };
}

/** The oldest tries go when there are more than anybody can read. */
export const MOST_NOTES = 24;

export interface NotesPlan {
  cols: number;
  rows: number;
  /** Width of a small peg. */
  mini: number;
}
/** Room of one try, in small pegs. */
export const noteFor = (places: number, isCount: boolean) => ({ width: places * 1.14 + (isCount ? 3.5 : 0) + 0.7, height: isCount ? 1.5 : 1.72 });

/** As few columns as possible, as large as possible. There is always a line that waits for the next try. */
export function notesPlan({ width, height }: Size, tries: number, places: number, isCount: boolean, largest = 64): NotesPlan {
  const note = noteFor(places, isCount);
  const count = Math.min(MOST_NOTES, Math.max(tries + 1, height > width ? 5 : 4));
  let best: NotesPlan = { cols: 1, rows: count, mini: 0 };
  for (let cols = 1; cols <= 5; cols++) {
    const rows = Math.ceil(count / cols);
    const mini = Math.min(width / cols / note.width, height / rows / note.height, largest);
    if (mini > best.mini * 1.02) best = { cols, rows, mini };
  }
  return best;
}
