// Shapes, each one in as few strokes as possible. The first stroke is the edge that gets filled.
import type { Shape } from '../signs.ts';

export const SHAPES: Record<Shape, readonly string[]> = {
  circle: ['M50 2A48 48 0 0 50 98A48 48 0 0 50 2'],
  square: ['M6 6L6 94L94 94L94 6L6 6'],
  triangle: ['M56 4L4 94L108 94L56 4'],
  rectangle: ['M4 14L4 86L128 86L128 14L4 14'],
  heart: ['M54 24C44 0 4 -2 4 34C4 62 34 78 54 98C74 78 104 62 104 34C104 -2 64 0 54 24'],
  star: ['M55 0L40 34L4 38L31 62L23 98L55 79L87 98L79 62L106 38L70 34L55 0'],
  house: ['M18 46L18 100L98 100L98 46', 'M4 52L58 2L112 52', 'M46 100L46 68L70 68L70 100'],
  spiral: ['M50 50A10 10 0 1 70 50A21 21 0 1 28 50A32 32 0 1 92 50A43 43 0 1 6 50'],
};
