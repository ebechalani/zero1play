// Where the board and the tray lie on the stage, and how big everything can be. Pixels, from the upper
// left corner of the stage.
import type { Box, Kind, Point } from './geometry.ts';

export interface Plan {
  /** Pixels for one side of the small square. */
  unit: number;
  board: Box;
  tray: Box;
  /** Where the middle of all measures lies: 0, 0 of the figure. */
  origin: Point;
  /** The middle of each piece in the tray, and how much smaller it is there. */
  homes: Point[];
  shrink: number;
}
export interface Room {
  width: number;
  height: number;
  /** Bigger on whiteboards. */
  scale: number;
  figure: Box;
  /** What each piece needs in the tray, in the order in which they lie there. */
  sizes: readonly Pick<Box, 'width' | 'height'>[];
}

/** Room around the figure and between the pieces of the tray, in the measure of the pieces. */
const AIR = { figure: 0.45, tray: 0.34 } as const;
/** Pieces in the tray may be a little smaller than on the board, but not much. */
const SMALLER = 1.55;

/** Rows of pieces in a box, as big as possible. */
export function rowsIn(sizes: Room['sizes'], width: number, height: number, air: number): { unit: number; spots: Point[] } {
  const rowsAt = (unit: number) => {
    const rows: { items: number[]; width: number; height: number }[] = [];
    sizes.forEach((size, i) => {
      const row = rows.at(-1);
      if (row && (row.width + size.width + air) * unit <= width) {
        row.items.push(i);
        row.width += size.width + air;
        row.height = Math.max(row.height, size.height);
      } else rows.push({ items: [i], width: size.width + 2 * air, height: size.height });
    });
    return rows;
  };
  const highOf = (rows: ReturnType<typeof rowsAt>) => rows.reduce((sum, row) => sum + row.height + air, air);
  const widest = Math.max(...sizes.map((size) => size.width)) + 2 * air;
  let [low, high] = [0, width / widest];
  for (let i = 0; i < 24; i++) {
    const unit = (low + high) / 2;
    if (highOf(rowsAt(unit)) * unit <= height) low = unit;
    else high = unit;
  }
  const rows = rowsAt(low);
  const spots: Point[] = [];
  // What is left over goes evenly between the rows, and between the pieces of a row.
  const between = (height - rows.reduce((sum, row) => sum + row.height, 0) * low) / (rows.length + 1);
  let y = between;
  for (const row of rows) {
    const free = (width - row.items.reduce((sum, i) => sum + sizes[i].width, 0) * low) / (row.items.length + 1);
    let x = free;
    for (const i of row.items) {
      spots[i] = { x: x + (sizes[i].width * low) / 2, y: y + (row.height * low) / 2 };
      x += sizes[i].width * low + free;
    }
    y += row.height * low + between;
  }
  return { unit: low, spots };
}

/** Pieces that will be turned need room for that in the tray. Neighbours may come close, but not on top of each other. */
const TURNING: Record<Kind, number> = { big: 2.45, medium: 1.75, small: 1.25, square: 1.3, slant: 1.85 };
/** To the left of the slanted piece stands the button that flips it, and no other piece may lie below that. */
const FLIP_ROOM = 1.5;

/** What a piece needs in the tray when it can be turned there. */
export const roomToTurn = (kind: Kind) => ({ width: TURNING[kind] + (kind === 'slant' ? FLIP_ROOM : 0), height: TURNING[kind] });
/** How far beside the middle of that room the piece itself lies. */
export const besideMiddle = (kind: Kind) => (kind === 'slant' ? FLIP_ROOM / 2 : 0);

/** Beside each other or one above the other, whatever makes the pieces bigger. */
export function planStage({ width, height, scale, figure, sizes }: Room): Plan {
  const rim = Math.round(Math.min(14, Math.max(7, Math.min(width, height) * 0.02)));
  let best: (Plan & { score: number }) | null = null;
  for (const isWide of [true, false]) {
    for (let share = 0.24; share <= 0.56; share += 0.02) {
      const long = (isWide ? width : height) - 3 * rim;
      const [forTray, forBoard] = [long * share, long * (1 - share)];
      const across = (isWide ? height : width) - 2 * rim;
      const board: Box = isWide ? { left: rim, top: rim, width: forBoard, height: across } : { left: rim, top: rim, width: across, height: forBoard };
      const tray: Box = isWide ? { left: 2 * rim + forBoard, top: rim, width: forTray, height: across } : { left: rim, top: 2 * rim + forBoard, width: across, height: forTray };
      const unit = Math.min(board.width / (figure.width + 2 * AIR.figure), board.height / (figure.height + 2 * AIR.figure), 190 * scale);
      const rows = rowsIn(sizes, tray.width, tray.height, AIR.tray);
      const score = Math.min(unit, rows.unit * SMALLER) + unit * 0.05;
      if (best && best.score >= score) continue;
      const origin = { x: board.left + board.width / 2 - (figure.left + figure.width / 2) * unit, y: board.top + board.height / 2 - (figure.top + figure.height / 2) * unit };
      const homes = rows.spots.map(({ x, y }) => ({ x: x + tray.left, y: y + tray.top }));
      best = { unit, board, tray, origin, homes, shrink: Math.min(1, rows.unit / unit), score };
    }
  }
  return best!;
}
