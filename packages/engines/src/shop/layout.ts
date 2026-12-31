// Where the stall, the tray and the purse stand, and how large a coin can be. Pure sums, so a test can try every screen.
import { clamp } from '../kit/pictures.ts';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Packing {
  /** Height of a piece, in pixels. */
  size: number;
  /** The upper left corner of each. */
  spots: { x: number; y: number }[];
}

interface PackOptions {
  /** How wide each piece is, compared with its height. */
  widths: readonly number[];
  width: number;
  height: number;
  /** The largest size that makes sense. */
  max: number;
  /** Rows begin at the edge, so that nothing moves when another one comes. Otherwise they stand in the middle. */
  align?: 'start' | 'middle';
  isRtl?: boolean;
  /** Room between two pieces, compared with their height. */
  gap?: number;
}

/** Puts pieces of different widths into rows, all as large as possible. */
export function pack({ widths, width, height, max, align = 'middle', isRtl = false, gap = 0.1 }: PackOptions): Packing {
  const rowsAt = (size: number, room = width) => {
    const rows: { pieces: number[]; width: number }[] = [];
    widths.forEach((each, i) => {
      const row = rows.at(-1);
      if (row && row.width + (gap + each) * size <= room) {
        row.pieces.push(i);
        row.width += (gap + each) * size;
      } else rows.push({ pieces: [i], width: each * size });
    });
    return rows;
  };
  const fits = (size: number) => {
    const rows = rowsAt(size);
    return rows.every((row) => row.width <= width) && rows.length * size + (rows.length - 1) * gap * size <= height;
  };
  let size = Math.max(8, Math.floor(max));
  while (size > 8 && !fits(size)) size--;
  let rows = rowsAt(size);
  // Four and three look better than six and one: the rows get as short as they can be without another one.
  if (align === 'middle' && rows.length > 1) {
    for (let room = width - size * 0.25; room > 0; room -= size * 0.25) {
      const next = rowsAt(size, room);
      if (next.length > rows.length || next.some((row) => row.width > room)) break;
      rows = next;
    }
  }
  const high = rows.length * size + (rows.length - 1) * gap * size;
  const spots: Packing['spots'] = [];
  rows.forEach((row, k) => {
    let x = align === 'middle' ? (width - row.width) / 2 : 0;
    const y = (align === 'middle' ? (height - high) / 2 : Math.min(gap * size, (height - high) / 2)) + k * size * (1 + gap);
    for (const i of row.pieces) {
      const own = widths[i] * size;
      spots[i] = { x: isRtl ? width - x - own : x, y };
      x += own + gap * size;
    }
  });
  return { size, spots };
}

export interface Plan {
  /** Where the friend stands with the goods. */
  stall: Box;
  /** The sum so far, and the bell. */
  bar: Box;
  tray: Box;
  /** The purse, the till or the shelf. */
  supply: Box;
  /** The edge around pieces inside the tray and the supply. */
  rim: number;
  /** Pieces in the supply. */
  packing: Packing;
  gap: number;
}

export interface PlanOptions {
  width: number;
  height: number;
  scale: number;
  widths: readonly number[];
  hasBell: boolean;
  isRtl: boolean;
  /** Pictures with a price need more room than a coin. */
  areGoods?: boolean;
}

/** What lies inside a tray. */
export const inner = ({ width, height }: Box, rim: number) => ({ width: Math.max(1, width - 2 * rim), height: Math.max(1, height - 2 * rim) });

type Areas = Pick<Plan, 'stall' | 'bar' | 'tray' | 'supply'>;

/** How good a stall looks: a narrow tower has a lot of empty wall. */
const lookOf = ({ stall }: Areas) => clamp(stall.width / stall.height + 0.1, 0.6, 1);

/**
 * Several ways to use a stage: everything below each other, the stall beside the tray, or three columns.
 * The one with the largest coins wins, but the stall has a say as well.
 */
export function planCounter({ width, height, scale, widths, hasBell, isRtl, areGoods = false }: PlanOptions): Plan {
  const small = Math.min(width, height);
  const gap = Math.round(clamp(small * 0.025, 8, 18));
  const rim = Math.round(clamp(small * 0.028, 9, 22));
  const barHigh = Math.round(clamp(height * 0.115, hasBell ? 64 : 44, 84));
  // A till with three drawers has room for large ones.
  const max = clamp(small * (areGoods ? 0.4 : widths.length < 5 ? 0.28 : 0.22), 64, areGoods ? 260 : 200) * Math.min(1.25, scale);
  /** Measured from the side where reading begins. */
  const box = (from: number, y: number, wide: number, high: number): Box => ({
    x: Math.round(isRtl ? width - from - wide : from), y: Math.round(y), width: Math.round(wide), height: Math.round(high),
  });

  const stacked = (stallHigh: number, trayShare: number): Areas => {
    const rest = height - stallHigh - barHigh - 3 * gap;
    const trayHigh = rest * trayShare;
    return { stall: box(0, 0, width, stallHigh), bar: box(0, stallHigh + gap, width, barHigh), tray: box(0, stallHigh + barHigh + 2 * gap, width, trayHigh), supply: box(0, height - rest + trayHigh, width, rest - trayHigh) };
  };
  /** The purse lies in front of everything. */
  const inFront = (topShare: number, stallShare: number): Areas => {
    const [high, stallWide] = [(height - gap) * topShare, width * stallShare];
    const wide = width - stallWide - gap;
    return { stall: box(0, 0, stallWide, high), bar: box(stallWide + gap, 0, wide, barHigh), tray: box(stallWide + gap, barHigh + gap, wide, high - barHigh - gap), supply: box(0, high + gap, width, height - high - gap) };
  };
  const columns = (stallShare: number): Areas => {
    const stallWide = width * stallShare;
    const each = (width - stallWide - 2 * gap) / 2;
    return { stall: box(0, 0, stallWide, height), bar: box(stallWide + gap, 0, each, barHigh), tray: box(stallWide + gap, barHigh + gap, each, height - barHigh - gap), supply: box(width - each, 0, each, height) };
  };

  const ways: Areas[] =
    height > width
      ? [0.27, 0.23, 0.2].flatMap((share) => [0.44, 0.38, 0.32].map((trayShare) => stacked(clamp(height * share, 100, 420), trayShare)))
      : [...[0.56, 0.52, 0.48].map((share) => inFront(share, 0.42)), columns(0.29)];
  return ways
    .map((areas): Plan => ({ ...areas, gap, rim, packing: pack({ widths, ...inner(areas.supply, rim), max, isRtl }) }))
    // The first ones look better, so a little less is fine.
    .reduce((best, plan) => (plan.packing.size * lookOf(plan) > best.packing.size * lookOf(best) * 1.06 ? plan : best));
}
