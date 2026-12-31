// The simple pictures for the youngest: Zeros, Ones and a few friends of theirs. What stands first lies
// at the bottom. Sizes are those of the box around a piece, after it was turned.
import type { Face } from './figures.ts';
import type { Block, Colour, Shape } from './forms.ts';
import type { PictureId } from './gallery.ts';

const block = (shape: Shape, paint: Colour, x: number, y: number, width: number, height = width, turn = 0): Block => ({ shape, x, y, width, height, turn, paint });
const [UP, RIGHT, DOWN, LEFT] = [0, 1, 2, 3];

interface Picture {
  blocks: Block[];
  face: Face;
}

export const PICTURE: Record<PictureId, Picture> = {
  lollipop: { blocks: [block('bar', 'white', 0, 1.5, 0.9, 3), block('circle', 'pink', 0, -1.6, 3.3)], face: { on: 1, size: 1.7 } },
  mushroom: { blocks: [block('bar', 'white', 0, 1, 1.8, 2.4), block('half', 'coral', 0, -1.2, 4.6, 2.3, UP)], face: { on: 0, y: 0.1, size: 1.2 } },
  'apple-tree': { blocks: [block('bar', 'wood', 0, 1.4, 1.2, 2.8), block('circle', 'leaf', 0, -1.4, 3.5)], face: { on: 1, size: 1.7 } },
  kitten: { blocks: [block('triangle', 'orange', -1.1, -1.75, 1.5, 1.5, UP), block('triangle', 'orange', 1.1, -1.75, 1.5, 1.5, UP), block('circle', 'yellow', 0, 0, 3.6)], face: { on: 2, y: 0.2, size: 2 } },
  goldfish: { blocks: [block('triangle', 'coral', 1.85, 0, 1.9, 2.8, LEFT), block('half', 'coral', -0.6, -1.75, 2, 1, UP), block('circle', 'orange', -0.6, 0, 3.4)], face: { on: 2, x: -0.7, size: 1.8, side: true } },
  snail: { blocks: [block('bar', 'yellow', 0, 1, 5.2, 1.3), block('circle', 'purple', 0.7, -1, 3), block('circle', 'yellow', -2.1, 0.1, 1.6)], face: { on: 2, size: 1.2 } },
  'ice-cream': { blocks: [block('circle', 'coral', 0, -2.1, 1.1), block('triangle', 'wood', 0, 1.6, 3, 3.3, DOWN), block('half', 'pink', 0, -0.85, 3.4, 1.7, UP)], face: { on: 2, y: 0.1, size: 1.4 } },
  'sailing-boat': { blocks: [block('bar', 'wood', -0.3, -1.5, 0.7, 3.4), block('triangle', 'yellow', 1.2, -1.75, 2.3, 2.8, RIGHT), block('half', 'coral', 0, 1.3, 5.2, 2.6, DOWN)], face: { on: 2, y: -0.2, size: 1.6 } },
  balloon: { blocks: [block('bar', 'white', 0, 1.9, 0.5, 2.6), block('triangle', 'purple', 0, 0.35, 1.2, 1, UP), block('circle', 'purple', 0, -1.6, 3.4)], face: { on: 2, size: 1.7 } },
  duckling: { blocks: [block('triangle', 'orange', -2.55, -0.95, 1.2, 1.2, LEFT), block('half', 'yellow', 0.5, 1, 4.6, 2.3, DOWN), block('circle', 'yellow', -1.1, -1, 2.2), block('half', 'orange', 1.1, 0.75, 2, 1, DOWN)], face: { on: 2, x: -0.2, size: 1.4, side: true } },
  bear: { blocks: [block('circle', 'wood', -1.4, -1.35, 1.5), block('circle', 'wood', 1.4, -1.35, 1.5), block('circle', 'wood', 0, 0, 3.7), block('half', 'white', 0, 0.75, 2, 1, UP)], face: { on: 2, y: -0.1, size: 1.8 } },
  snowman: { blocks: [block('circle', 'white', 0, 1.5, 3.1), block('circle', 'white', 0, -0.9, 2.2), block('square', 'blue', 0, -2.85, 1.4), block('bar', 'blue', 0, -2, 2.8, 0.6)], face: { on: 1, y: 0.1, size: 1.4 } },
  'little-house': { blocks: [block('square', 'yellow', 0, 0.9, 3.4), block('triangle', 'coral', 0, -1.75, 4.8, 2, UP), block('bar', 'wood', -0.75, 1.6, 1.1, 2), block('circle', 'turquoise', 0.8, 0.6, 1.2)], face: { on: 1, y: 0.35, size: 1.3 } },
  car: { blocks: [block('half', 'turquoise', -0.2, -1.2, 3.4, 1.7, UP), block('bar', 'coral', 0, 0.4, 5.6, 1.8), block('circle', 'blue', -1.6, 1.35, 1.6), block('circle', 'blue', 1.6, 1.35, 1.6)], face: { on: 1, y: -0.1, size: 1.4 } },
  tortoise: { blocks: [block('triangle', 'yellow', -2.35, 0.25, 1, 0.9, LEFT), block('half', 'yellow', -1.1, 0.95, 1.4, 0.7, DOWN), block('half', 'yellow', 1.1, 0.95, 1.4, 0.7, DOWN), block('circle', 'yellow', 2.4, -0.2, 1.6), block('half', 'leaf', 0, -0.5, 4.4, 2.2, UP)], face: { on: 3, x: 0.1, size: 1.1 } },
  moth: {
    blocks: [block('half', 'pink', -1.1, -1, 1.5, 3, LEFT), block('half', 'pink', 1.1, -1, 1.5, 3, RIGHT), block('half', 'purple', -0.95, 1.4, 1.1, 2.2, LEFT), block('half', 'purple', 0.95, 1.4, 1.1, 2.2, RIGHT), block('bar', 'yellow', 0, 0, 1, 4.4)],
    face: { on: 4, y: -1.3, size: 0.9 },
  },
  'space-rocket': {
    blocks: [block('triangle', 'coral', -1.4, 0.5, 1.6, 1.8, UP), block('triangle', 'coral', 1.4, 0.5, 1.6, 1.8, UP), block('half', 'orange', 0, 1.8, 1.8, 0.9, DOWN), block('square', 'white', 0, 0, 2.6), block('triangle', 'coral', 0, -2.2, 2.8, 1.8, UP), block('circle', 'turquoise', 0, 0, 1.6)],
    face: { on: 5, size: 1.1 },
  },
  flower: {
    blocks: [block('bar', 'leaf', 0, 2, 0.8, 3), block('circle', 'pink', 0, -2.45, 1.9), block('circle', 'pink', 1.4, -1.05, 1.9), block('circle', 'pink', 0, 0.35, 1.9), block('circle', 'pink', -1.4, -1.05, 1.9), block('circle', 'yellow', 0, -1.05, 1.8)],
    face: { on: 5, size: 1.3 },
  },
  train: {
    blocks: [block('bar', 'purple', -1.5, -1.1, 0.9, 1.8), block('bar', 'coral', -0.7, 0.2, 3.8, 1.8), block('square', 'yellow', 1.7, -0.2, 2.6), block('circle', 'blue', -1.8, 1.35, 1.4), block('circle', 'blue', 0, 1.35, 1.4), block('circle', 'blue', 1.8, 1.35, 1.4)],
    face: { on: 1, x: -0.6, size: 1.3 },
  },
  robot: {
    blocks: [block('bar', 'blue', -0.6, 2, 0.8, 1.7), block('bar', 'blue', 0.6, 2, 0.8, 1.7), block('bar', 'yellow', -1.7, 0.2, 0.8, 2.2), block('bar', 'yellow', 1.7, 0.2, 0.8, 2.2), block('square', 'turquoise', 0, 0, 2.5), block('circle', 'yellow', 0, -2.2, 2.3)],
    face: { on: 5, size: 1.5 },
  },
};
