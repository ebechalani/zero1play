// Room for the beach or the map, and for the panel that tells about it.
import type { Size } from '@zero1/engine-sdk';
import { clamp } from '../kit/pictures.ts';
import { longestWalk, roomOf, type Beach } from './hex.ts';
import type { MapRound } from './plan.ts';

export interface Room {
  /** Pixels of one stone or one square. */
  unit: number;
  /** The panel stands beside the board, and not above it. */
  isWide: boolean;
  /** Width of the panel beside the board, or its height above it. */
  panel: number;
}

const GAP = 12;
/** Sand around the stones, in stones. Where the stones would be too small for a finger there is less of it. */
export const SHORE = 0.26;
const NARROW_SHORE = 0.1;
const SMALL_STONE = 48;

/** The beach lies or stands, whatever makes the stones bigger. */
export function beachRoom({ width, height }: Size, beach: Beach, scale: number): Room & { turned: boolean; shore: number } {
  const largest = 132 * scale;
  const choices = [true, false].flatMap((isWide) => {
    const panel = isWide ? clamp(width * 0.15, 60, 168) : clamp(height * 0.13, 58, 104);
    const [w, h] = isWide ? [width - panel - GAP, height] : [width, height - panel - GAP];
    return [false, true].map((turned) => {
      const room = roomOf(beach, turned);
      const unitWith = (shore: number) => Math.floor(Math.min(largest, w / (room.width + 2 * shore), h / (room.height + 2 * shore)) * 2) / 2;
      const shore = unitWith(SHORE) < SMALL_STONE ? NARROW_SHORE : SHORE;
      return { unit: unitWith(shore), isWide, panel, turned, shore };
    });
  });
  // The first of equals: beside the board, and lying.
  return choices.reduce((best, next) => (next.unit > best.unit * 1.03 ? next : best));
}

/** Paper around the squares, and the signs at its edges, in squares. */
export const PAPER_EDGE = 0.26;
export const SIGN = 0.66;

export function mapRoom({ width, height }: Size, round: MapRound, scale: number): Room & { size: number; card: number; perRow: number; isTwoRows: boolean } {
  const { cols, rows, guide, finds } = round;
  const signs = guide === 'symbols' || guide === 'letters' ? SIGN : 0;
  const [across, down] = [cols + signs + 2 * PAPER_EDGE, rows + signs + 2 * PAPER_EDGE];
  /** The rolls lie at those ends of the paper where there is more room. */
  const unitIn = (w: number, h: number, isWide: boolean) => Math.min((w - (isWide ? ROLLS : OVERHANG)) / across, (h - (isWide ? OVERHANG : ROLLS)) / down, 140 * scale);
  const beside = clamp(width * 0.27, 128, 300);
  const above = clamp(height * 0.24, 104, 190);
  const [wide, tall] = [unitIn(width - beside - GAP, height, true), unitIn(width, height - above - GAP, false)];
  const isWide = wide >= tall;
  const unit = Math.floor(Math.max(wide, tall) * 2) / 2;
  // What the map does not need goes to the panel.
  const panel = isWide ? clamp(width - across * unit - ROLLS - GAP, beside, 330) : clamp(height - down * unit - ROLLS - GAP, above, 210);

  // Beside the map everything stands below each other. Counted in the size of the panel's things.
  const cards = Math.max(...finds.map(({ legs }) => legs.length)) + (guide === 'compass' ? 1 : 0);
  const order = guide === 'symbols' ? 1.7 : guide === 'letters' ? 1.05 : cards * 0.53 + 0.25;
  const size = Math.min(176 * scale, isWide ? Math.min(panel * 0.74, height / (order + (guide === 'compass' ? 1.1 : 0.55))) : panel);
  // Above the map the cards share the width with the compass. Many of them lie in two rows.
  const line = width - (guide === 'compass' ? size * (ROSE + 0.22) + 18 : size * 0.16);
  const perRow = guide === 'compass' && cards > 3 ? Math.ceil(cards / 2) : Math.max(1, cards);
  const card = isWide ? size * 1.14 : Math.min(size * 0.76, line / perRow - size * 0.05);
  return { unit, isWide, panel, size, card, perRow, isTwoRows: !isWide && perRow < cards };
}
/** The compass above the map, as a part of the panel's things. The same number stands in treasure.css. */
const ROSE = 0.6;
/** Both rolls of the map together, and how far they stand out at their tips. */
const ROLLS = 36;
const OVERHANG = 10;

/* ---------- Warmth ---------- */

/** From this distance on it is as cold as it can be. The very longest walk hardly ever comes up. */
export const coldest = (beach: Beach) => Math.max(4, Math.ceil(longestWalk(beach) * 0.8));
