// The pieces: thick round discs of vinyl. Zero's carry a ring and One's a bar, so nobody has to tell the
// colours apart. A crown is a drawing of its own that is put on top. Each fills a square of 120.
import { draw, ellipse, polygon, type Paint } from '@zero1/art';
import { PAINTS } from '../kit/match/drawings.ts';
import type { Side } from '../kit/match/rules.ts';

const [MIDDLE, TOP, RADIUS] = [60, 54, 50];
/** The sign on top is light, so it can be seen on a phone. */
const SIGNS: Record<Side, Exclude<Paint, string>> = {
  0: { light: '#FFFFFF', base: '#D6F4FF', deep: '#7CC8F5', shade: '#1660CF' },
  1: { light: '#FFFFFF', base: '#FFF0C4', deep: '#FFC25C', shade: '#A43D12' },
};
const DIMPLES: Record<Side, string> = { 0: '#1660CF', 1: '#D9480F' };

const disc = (side: Side) =>
  draw(
    `draughts-disc-${side}`,
    (a) => {
      const paint = PAINTS[side];
      // The side of the disc, the top, and a hollow for the sign.
      a.solid(`${ellipse(MIDDLE, TOP + 11, RADIUS, RADIUS)}`, { light: paint.deep, base: paint.deep, deep: paint.shade, shade: paint.shade }, { shade: 0.05 });
      a.solid(ellipse(MIDDLE, TOP, RADIUS, RADIUS), paint, { shade: 0.05 });
      a.dot(MIDDLE, TOP, 38.5, 38.5, DIMPLES[side], 0.55);
      a.solid(ellipse(MIDDLE + 0.8, TOP + 1.6, 37, 37), paint, { shade: 0.02 });
      if (side === 0) a.ring(MIDDLE, TOP, 23, 23, 11, SIGNS[0]);
      else a.pill(MIDDLE - 6.5, TOP - 24, 13, 48, SIGNS[1], { shade: 0.14, gloss: false });
      a.shine(31, 21, 13, 4.6, -40, 0.85);
    },
    120,
    120,
  );
export const DISCS: Record<Side, string> = { 0: disc(0), 1: disc(1) };

/** Two discs, one on top of the other, with a dark hollow in which the crown shines. */
const tower = (side: Side) =>
  draw(
    `draughts-tower-${side}`,
    (a) => {
      const paint = PAINTS[side];
      const wall = { light: paint.deep, base: paint.deep, deep: paint.shade, shade: paint.shade };
      a.solid(ellipse(MIDDLE, TOP + 15, RADIUS, RADIUS), wall, { shade: 0.05 });
      a.solid(ellipse(MIDDLE, TOP + 5, RADIUS, RADIUS), paint, { shade: 0.09 });
      a.solid(ellipse(MIDDLE, TOP + 3, RADIUS - 1, RADIUS - 1), wall, { shade: 0.05 });
      a.solid(ellipse(MIDDLE, TOP - 4, RADIUS, RADIUS), paint, { shade: 0.05 });
      a.dot(MIDDLE, TOP - 4, 40, 40, paint.shade, 0.92);
      a.dot(MIDDLE + 1.6, TOP - 1.8, 37.6, 37.6, DIMPLES[side], 0.95);
      a.shine(27, 19, 10, 3.6, -42, 0.85);
    },
    120,
    120,
  );
export const TOWERS: Record<Side, string> = { 0: tower(0), 1: tower(1) };

const GOLD: Paint = { light: '#FFF9D6', base: '#FFDF5E', deep: '#F5A313', shade: '#B4540B' };
/** The crown of Zero's kings has a ring in front, and that of One's a bar. */
const crown = (side: Side) =>
  draw(
    `draughts-crown-${side}`,
    (a) => {
      a.dot(63, 86, 38, 13, '#1E1657', 0.4);
      a.solid(polygon([[18, 34], [41, 50], [60, 19], [79, 50], [102, 34], [92, 82], [28, 82]], 0.1), GOLD, { shade: 0.06 });
      a.pill(25, 69, 70, 20, GOLD, { shade: 0.14, gloss: false });
      for (const [x, y, r] of [[18, 31, 8.5], [60, 16, 9.5], [102, 31, 8.5]] as const) a.ball(x, y, r, r, 'coral', { shade: 0.12 });
      if (side === 0) a.ring(60, 65, 12.5, 12.5, 7, PAINTS[0]);
      else a.pill(54, 51, 12, 29, { ...PAINTS[1], light: '#FFB067', base: '#F0641A', deep: '#C93D0A' }, { shade: 0.12 });
      a.shine(40, 60, 3.4, 8, 24, 0.8);
    },
    120,
    120,
  );
export const CROWNS: Record<Side, string> = { 0: crown(0), 1: crown(1) };
