import { describe, expect, it } from 'vitest';
import { fitGrid, gridHeight, gridWidth, planStage, type Pieces } from './fitGrid.ts';

/** From a small phone to a whiteboard, upright and lying. */
const ROOMS = [[328, 420], [360, 560], [390, 700], [560, 300], [844, 320], [768, 860], [1024, 620], [1366, 600], [1920, 900]] as const;

describe('fitGrid', () => {
  it('always fits, for any number of pieces of any shape', () => {
    for (const [width, height] of ROOMS) {
      for (const aspect of [0.7, 1, 2.6]) {
        for (let count = 1; count <= 24; count++) {
          const grid = fitGrid({ count, width, height, gap: 12, aspect });
          expect(gridWidth(grid)).toBeLessThanOrEqual(width);
          expect(gridHeight(grid)).toBeLessThanOrEqual(height);
          expect(grid.cols * grid.rows).toBeGreaterThanOrEqual(count);
          expect((grid.rows - 1) * grid.cols).toBeLessThan(count);
          expect(Math.abs(grid.width / grid.height - aspect)).toBeLessThan(0.08);
        }
      }
    }
  });

  it('finds the largest pieces, give or take what a tidy last row is worth', () => {
    for (const [width, height] of ROOMS) {
      for (let count = 1; count <= 24; count++) {
        const grid = fitGrid({ count, width, height, gap: 12 });
        for (let cols = 1; cols <= count; cols++) {
          const other = fitGrid({ count, width, height, gap: 12, cols });
          expect(grid.width).toBeGreaterThanOrEqual(Math.floor(other.width * 0.92) - 1);
        }
      }
    }
  });

  it('puts pieces next to each other in a wide room and below each other in a tall one', () => {
    expect(fitGrid({ count: 3, width: 900, height: 200 })).toMatchObject({ cols: 3, rows: 1, width: 200 });
    expect(fitGrid({ count: 3, width: 200, height: 900 })).toMatchObject({ cols: 1, rows: 3, width: 200 });
  });

  it('avoids a lonely last piece when that costs next to nothing', () => {
    expect(fitGrid({ count: 4, width: 640, height: 430 })).toMatchObject({ cols: 2, rows: 2 });
    expect(fitGrid({ count: 6, width: 900, height: 620, max: 180 })).toMatchObject({ cols: 3, rows: 2, width: 180 });
  });

  it('respects the largest size and a fixed number of columns', () => {
    expect(fitGrid({ count: 2, width: 1920, height: 1080, max: 300, aspect: 1.5 })).toMatchObject({ width: 300, height: 200 });
    expect(fitGrid({ count: 5, width: 1000, height: 600, gap: 10, cols: 1 })).toMatchObject({ cols: 1, rows: 5, height: 112 });
  });

  it('copes with no pieces and with no room', () => {
    expect(fitGrid({ count: 0, width: 500, height: 500 })).toMatchObject({ cols: 0, width: 0 });
    expect(fitGrid({ count: 4, width: 0, height: 0 })).toMatchObject({ cols: 0, width: 0 });
  });
});

describe('planStage', () => {
  const room = (width: number, height: number) => ({ width, height, gap: 14, padding: 14 });
  const square = (count: number, max = 220): Pieces => ({ count, max });

  it('keeps every piece big enough to touch, from a small phone to a whiteboard', () => {
    const games: [Pieces, Pieces][] = [
      [square(3), square(3)],
      [square(5), square(6)],
      [square(4, 420), square(9, 180)],
      [{ count: 4, max: 340, aspect: 2.4 }, square(4)],
      [square(1, 420), { count: 4, max: 320, aspect: 2.4 }],
    ];
    for (const [width, height] of ROOMS) {
      for (const [question, tray] of games) {
        const plan = planStage(room(width, height), question, tray);
        const [q, t] = [plan.question, plan.tray];
        const along = plan.direction === 'column' ? gridHeight(q) + gridHeight(t) : gridWidth(q) + gridWidth(t);
        const across = plan.direction === 'column' ? Math.max(gridWidth(q), gridWidth(t) + 28) : Math.max(gridHeight(q), gridHeight(t) + 28);
        expect(along + 14 + 28).toBeLessThanOrEqual(plan.direction === 'column' ? height : width);
        expect(across).toBeLessThanOrEqual(plan.direction === 'column' ? width : height);
        expect(Math.min(q.width, q.height, t.width, t.height)).toBeGreaterThanOrEqual(64);
      }
    }
  });

  it('lets baskets grow bigger than what goes into them, once everything has a comfortable size', () => {
    const wide = planStage(room(1366, 600), square(4, 420), square(9, 180));
    expect(wide.question.width).toBeGreaterThan(wide.tray.width * 1.4);
    const tiny = planStage(room(328, 420), square(4, 420), square(9, 180));
    expect(Math.abs(tiny.question.width - tiny.tray.width)).toBeLessThan(30);
  });

  it('lets pieces grow with a whiteboard', () => {
    const tablet = planStage(room(1024, 620), square(2), square(3));
    const whiteboard = planStage(room(1560, 960), square(2), square(3));
    expect(tablet.tray.width).toBeLessThanOrEqual(220);
    expect(whiteboard.tray.width).toBe(330);
  });

  it('stacks on an upright phone and goes side by side on a lying one', () => {
    expect(planStage(room(390, 700), square(4), square(4)).direction).toBe('column');
    expect(planStage(room(844, 320), square(4), square(4)).direction).toBe('row');
  });

  it('keeps the tray at the bottom when there is room for everything, and obeys a wish', () => {
    expect(planStage(room(1920, 900), square(4), square(4)).direction).toBe('column');
    expect(planStage(room(1920, 900), square(4), square(4), 'row').direction).toBe('row');
  });
});
