// Where the calendar and the card beside it find room, on every screen.
import type { Size } from '@zero1/engine-sdk';

/** What stands beside the calendar or above it, with its size as it is drawn. */
export interface Panel {
  direction: 'row' | 'column';
  width: number;
  height: number;
}
export interface Room {
  panel: Panel;
  /** Pixels for one unit of the drawing of the panel. */
  unit: number;
  /** The name of the month stands above the days, or beside them on a low stage. */
  band: 'top' | 'side';
  /** One day on the page. */
  cell: Size;
  /** Width of the name beside the days. */
  side: number;
}

export const GAP = 14;
/** What the page needs around its days, in heights of a day: rings, name, days of the week and the edges. */
export const FRAME = { rings: 0.3, band: 1.1, heads: 0.6, edge: 0.2 } as const;
const COLUMNS = 7;
/** Days are never narrower than this, nor wider, measured by their height. */
const NARROW = 0.82;
const WIDE = 1.5;
/** Pixels that small fingers hit with ease. */
const COMFORTABLE = 48;
const LARGEST_UNIT = 1.7;

/** The largest days that fit into a box. */
function pageIn({ width, height }: Size, rows: number, band: Room['band']): Pick<Room, 'cell' | 'band' | 'side'> {
  const { rings, band: name, heads, edge } = FRAME;
  const high = rows + rings + heads + 2 * edge + (band === 'top' ? name : 0);
  // The name needs room for two buttons to turn the pages, side by side.
  const sideOf = (ch: number) => (band === 'side' ? Math.max(108, ch * 2.3) : 0);
  let ch = height / high;
  const wide = (ch: number) => (width - sideOf(ch) - 2 * edge * ch) / COLUMNS;
  while (ch > 10 && wide(ch) < ch * NARROW) ch -= 0.5;
  return { band, side: sideOf(ch), cell: { width: Math.floor(Math.min(wide(ch), ch * WIDE)), height: Math.floor(ch) } };
}

const touch = ({ width, height }: Size) => Math.min(width, height * 1.05);

/** Tries every panel at every size. Large days count most, and a card that can be read. */
export function planRoom({ width, height }: Size, panels: readonly Panel[], rows: number, scale: number): Room {
  const most = LARGEST_UNIT * scale * Math.max(1, Math.min(width, height) / 640);
  let best: Room | null = null;
  let bestScore = -Infinity;
  for (const panel of panels) {
    for (let unit = 0.55; unit <= most; unit += 0.03) {
      const isRow = panel.direction === 'row';
      if (panel.width * unit > width || panel.height * unit > height) break;
      const rest = isRow ? { width: width - panel.width * unit - GAP, height } : { width, height: height - panel.height * unit - GAP };
      if (rest.width < 150 || rest.height < 120) break;
      for (const band of ['top', 'side'] as const) {
        const page = pageIn(rest, rows, band);
        const size = touch(page.cell);
        const score = Math.log(size) * (size < COMFORTABLE ? 2.2 : 1.2) + Math.log(unit) * 0.62 - (band === 'side' ? 0.06 : 0) + (size < COMFORTABLE ? -Math.log(COMFORTABLE) : 0);
        if (score > bestScore) [best, bestScore] = [{ panel, unit, ...page }, score];
      }
    }
  }
  return best ?? { panel: panels[0], unit: 0.5, ...pageIn({ width, height: height / 2 }, rows, 'top') };
}
