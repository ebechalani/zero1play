import { draw, type Paint } from '@zero1/art';
import type { Side } from './rules.ts';

/** Blue and orange: easy to tell apart for everybody, on wood, on paper and in the dark. */
export const PAINTS: Record<Side, Exclude<Paint, string>> = {
  0: { light: '#A6E9FF', base: '#1F9BF0', deep: '#1660CF', shade: '#1E2F86' },
  1: { light: '#FFD98A', base: '#FF9A1F', deep: '#E8590C', shade: '#A43D12' },
};

/** Side 0 is a ring, side 1 a bar, as in every number a computer knows. */
export const PIECES: Record<Side, string> = {
  0: draw('match-ring', (a) => a.ring(60, 60, 53, 53, 25, PAINTS[0]), 120, 120),
  1: draw('match-bar', (a) => a.pill(32, 5, 56, 110, PAINTS[1], { shade: 0.16 }), 120, 120),
};
