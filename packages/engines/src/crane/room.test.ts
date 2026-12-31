import { describe, expect, it } from 'vitest';
import { arrange, type Box } from './room.ts';

const STAGES = [[340, 380], [360, 560], [560, 250], [740, 260], [700, 560], [560, 700], [960, 590], [1500, 900]] as const;
const YARDS = [[3, 2], [4, 3], [5, 4], [6, 4], [6, 2]] as const;
const overlap = (a: Box, b: Box) => a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;

describe.each(STAGES)('a stage of %i x %i', (width, height) => {
  it.each(YARDS)('has room for a yard of %i x %i, its plan and the joystick', (cols, rows) => {
    for (const scale of [1, 1.6]) {
      const { yard, plan, pad, cell, small } = arrange({ width, height }, cols, rows, scale);
      for (const { x, y, ...box } of [yard, plan, pad]) {
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(-1);
        expect(x + box.width).toBeLessThanOrEqual(width + 1);
        expect(y + box.height).toBeLessThanOrEqual(height + 1);
      }
      expect(overlap(yard, plan) || overlap(yard, pad) || overlap(plan, pad)).toBe(false);
      // Each of the four buttons is a quarter of the joystick.
      expect(pad.width / 2).toBeGreaterThanOrEqual(56);
      expect(cell).toBeGreaterThanOrEqual(cols > 5 ? 34 : 36);
      expect(small).toBeGreaterThanOrEqual(cols > 5 ? 18 : 20);
    }
  });
});
