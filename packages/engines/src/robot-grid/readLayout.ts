// Room for a row of orders and the board, both as big as possible. Pure functions.
import { boardCell, COMFORT, MARGIN, PITCH, shares, split, type Box, type StringFit } from './layout.ts';

/** Bigger than this is only good for a room full of children. */
const LARGEST = { cell: 132, bead: 92 } as const;
const GAP = { min: 8, max: 26 } as const;
/** In the smallest of the two parts there is something to touch, or something to read. The bigger one breaks the tie. */
const TIE = 0.3;
/** A row above the board is read before it. That is worth a little. */
const ABOVE = 0.06;
/** Every row more is a little harder to follow, and a row with nothing but the surprise looks forgotten. In very short ones nobody sees a way. */
const ROW = { more: 0.05, lonely: 0.15, short: 0.12 } as const;
const MOST_ROWS = 5;

export interface ReadPlan extends StringFit {
  board: Box;
  cell: number;
  string: Box;
}

export function planRead({ width, height, scale, cols, rows, beads }: { width: number; height: number; scale: number; cols: number; rows: number; beads: number }): ReadPlan {
  const growth = scale * Math.max(1, Math.min(width, height) / 640);
  const gap = Math.round(Math.min(GAP.max, Math.max(GAP.min, Math.min(width, height) * 0.03)));
  const room: Box = { x: 0, y: 0, width, height };
  let best: ReadPlan | null = null;
  let bestScore = -Infinity;
  for (const down of [true, false]) {
    for (const share of shares(0.14, 0.6, 0.02)) {
      const [string, board] = split(room, share, gap, down);
      const cell = Math.min(LARGEST.cell * growth, boardCell(board, cols, rows));
      for (let lines = 1; lines <= Math.min(MOST_ROWS, beads); lines++) {
        const perRow = Math.ceil(beads / lines);
        const bead = Math.floor(Math.min(LARGEST.bead * growth, string.width / ((perRow - 1) * PITCH.x + 1 + MARGIN * 2), string.height / ((Math.ceil(beads / perRow) - 1) * PITCH.y + 1 + MARGIN * 2)));
        const ratios = [cell / COMFORT.cell, (bead / COMFORT.bead) * 0.92].sort((a, b) => a - b);
        const score = ratios[0] + ratios[1] * TIE + (down ? ABOVE : 0) - (lines - 1) * ROW.more - (lines > 1 && beads % perRow === 1 ? ROW.lonely : 0) - (lines > 2 && perRow < 3 ? ROW.short : 0);
        if (score <= bestScore) continue;
        [best, bestScore] = [{ board, cell, string, bead, perRow }, score];
      }
    }
  }
  return best!;
}
