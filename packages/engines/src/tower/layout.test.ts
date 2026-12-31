import { expect, it } from 'vitest';
import { halfHeight, planTable, shareOf } from './layout.ts';

const STAGES = [[340, 380], [360, 420], [390, 600], [560, 250], [620, 300], [790, 620], [1010, 640], [1500, 900], [900, 900], [500, 1100]] as const;

it.each(STAGES)('everything fits a stage of %i × %i, and can be touched', (width, height) => {
  for (const hasModel of [true, false]) {
    for (const count of [2, 3, 5, 7]) {
      for (const scale of [1, 1.4]) {
        const plan = planTable({ width, height }, count, hasModel, scale);
        const about = JSON.stringify({ count, hasModel, scale, plan });
        const { xs, hover, floor, top, ring, board, col, model, tools } = plan;
        // A floating ring, the sticks and the board.
        expect(hover - halfHeight(ring), about).toBeGreaterThanOrEqual(0);
        expect(hover + halfHeight(ring), about).toBeLessThan(top);
        expect(floor + board.depth / 2 + board.thick, about).toBeLessThanOrEqual(tools.isRow ? tools.top : height);
        expect(floor - ring.step * count, about).toBeGreaterThan(top);
        expect(xs[0] - col / 2, about).toBeGreaterThanOrEqual(tools.isRow ? 0 : tools.width);
        expect(xs[2] + col / 2, about).toBeLessThanOrEqual(width + 0.5);
        expect(col, about).toBeGreaterThanOrEqual(64);
        expect(ring.width, about).toBeLessThan(col);
        expect(ring.step, about).toBeGreaterThanOrEqual(11);
        if (!model) continue;
        const { left, top: high, width: wide, height: tall } = model.box;
        expect(left, about).toBeGreaterThanOrEqual(0);
        expect(left + wide, about).toBeLessThanOrEqual(width + 0.5);
        expect(high, about).toBeGreaterThanOrEqual(-0.5);
        expect(high + tall, about).toBeLessThanOrEqual(height + 0.5);
        // Beside the sticks or above a floating ring.
        expect(left >= xs[2] + col / 2 || high + tall <= hover - halfHeight(ring) + 1, about).toBe(true);
      }
    }
  }
});

it('rings of a moving tower become smaller by steps that everybody sees', () => {
  for (const count of [2, 3, 5, 7]) {
    const shares = Array.from({ length: count }, (_, place) => shareOf(place, count, true));
    expect(shares[0]).toBe(1);
    expect(shares.at(-1)).toBeGreaterThan(0.42);
    shares.slice(1).forEach((share, i) => expect(shares[i] - share).toBeGreaterThan(0.09));
  }
});
