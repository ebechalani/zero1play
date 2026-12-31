// Where the board and the pots lie on a stage of any shape.
import { HEIGHT, WIDTH, type Point } from './geometry.ts';
import type { Frame } from './board.ts';

export interface Room {
  /** The sea or the evening sky. It fills everything that the pots leave. */
  panel: { x: number; y: number; width: number; height: number };
  /** The island or the net in it. */
  frame: Frame;
  pots: { x: number; y: number; cols: number; size: number; gap: number };
}

interface Wish {
  width: number;
  height: number;
  /** Pots, and the sponge. */
  buttons: number;
  scale: number;
  isRtl: boolean;
}
/** A board may be pulled a little in one direction, to use the room there is. */
const STRETCH = 1.3;
const EDGE = 4;
/** The shelf of the pots reaches so far around them. */
export const SHELF = 5;

export function planRoom({ width, height, buttons, scale, isRtl }: Wish): Room {
  const ideal = Math.max(66, Math.min(112, Math.min(width, height) * 0.145)) * scale;
  let best: (Room & { worth: number }) | null = null;
  for (const isBeside of [true, false]) {
    for (const lines of [1, 2]) {
      const inLine = Math.ceil(buttons / lines);
      const long = (isBeside ? height : width) - 2 * (EDGE + SHELF);
      const gap = Math.min(16, Math.max(4, (long - inLine * ideal) / (inLine + 1)));
      const size = Math.floor(Math.min(ideal, (long - (inLine - 1) * gap) / inLine));
      const thick = lines * size + (lines - 1) * gap + EDGE + 2 * SHELF + Math.max(6, gap * 0.6);
      const panel = isBeside
        ? { x: isRtl ? thick : EDGE, y: EDGE, width: width - thick - EDGE, height: height - 2 * EDGE }
        : { x: EDGE, y: EDGE, width: width - 2 * EDGE, height: height - thick - EDGE };
      const pad = Math.max(14, Math.min(panel.width, panel.height) * 0.062);
      for (const isTurned of [false, true]) {
        const [wide, high] = isTurned ? [HEIGHT, WIDTH] : [WIDTH, HEIGHT];
        const [sx, sy] = [(panel.width - 2 * pad) / wide, (panel.height - 2 * pad) / high];
        const least = Math.min(sx, sy);
        const [w, h] = [Math.min(sx, least * STRETCH) * wide, Math.min(sy, least * STRETCH) * high];
        // Small pots are no fun, and a small island neither.
        const worth = Math.sqrt(Math.max(1, w * h)) * Math.min(1, size / Math.min(64 * scale, ideal)) ** 2;
        if (best && worth <= best.worth) continue;
        const cols = isBeside ? lines : inLine;
        const rows = isBeside ? inLine : lines;
        const block: Point = [cols * size + (cols - 1) * gap, rows * size + (rows - 1) * gap];
        best = {
          worth,
          panel,
          frame: { x: panel.x + (panel.width - w) / 2, y: panel.y + (panel.height - h) / 2, width: w, height: h, isTurned },
          pots: { x: isBeside ? (isRtl ? EDGE + SHELF : width - EDGE - SHELF - block[0]) : (width - block[0]) / 2, y: isBeside ? (height - block[1]) / 2 : height - EDGE - SHELF - 2 - block[1], cols, size, gap },
        };
      }
    }
  }
  return best!;
}

/** From one place to the next with an arrow key: near, and rather straight ahead. */
export function neighbourTowards(places: readonly { at: Point }[], from: number, [dx, dy]: Point): number {
  const [x, y] = places[from]!.at;
  let [best, least] = [from, Infinity];
  places.forEach(({ at }, i) => {
    const ahead = (at[0] - x) * dx + (at[1] - y) * dy;
    // The smallest circle that begins here in this direction and reaches the other place.
    const circle = ((at[0] - x) ** 2 + (at[1] - y) ** 2) / ahead;
    if (i !== from && ahead > 0 && circle < least) [best, least] = [i, circle];
  });
  return best;
}
