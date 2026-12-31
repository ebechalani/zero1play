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

const GOLD: Paint = { light: '#FFF3B0', base: '#FFD23F', deep: '#F2960F', shade: '#B4540B' };
export const CROWN = draw(
  'draughts-crown',
  (a) => {
    // A soft shadow on the disc below, then three points with a Zero on each.
    a.dot(63, 74, 37, 15, '#1E2A5A', 0.3);
    a.solid(polygon([[21, 32], [42, 47], [60, 20], [78, 47], [99, 32], [90, 76], [30, 76]], 0.12), GOLD, { shade: 0.06 });
    a.pill(28, 65, 64, 16, GOLD, { shade: 0.14 });
    for (const [x, y, r] of [[21, 29, 7.5], [60, 17, 8.5], [99, 29, 7.5]] as const) a.ball(x, y, r, r, 'coral', { shade: 0.12 });
    a.shine(46, 56, 4, 9, 28, 0.7);
  },
  120,
  120,
);
