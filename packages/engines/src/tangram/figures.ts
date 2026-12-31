// The figures of the seven pieces. Every piece is written down with the place of its first corner, that
// of the right angle, and the way it is turned. All corners lie on a lattice whose steps are 1 and the
// square root of 2, so a place is two pairs of numbers: [turn, x, x·√2, y, y·√2]. Turns are eighths of a
// circle; from 8 on, the slanted piece lies on its back.
import type { Colour } from './forms.ts';
import type { FigureId } from './gallery.ts';
import { hang, SET, type Placed } from './geometry.ts';

type Corner = readonly [turn: number, x: number, xRoot: number, y: number, yRoot: number];
/** In the order of `SET`: two big triangles, the middle one, two small ones, the square, the slanted piece. */
type Arrangement = readonly Corner[];

const FIGURE: Record<FigureId, Arrangement> = {
  cat: [[3, 0, 1, 0, 2], [1, 0, 1, 0, 2], [2, 0, 2, 0, 2], [3, 0, 0.5, 0, 0.5], [7, 0, 0.5, 0, 0.5], [1, 0, 0.5, 0, 0.5], [11, 0, 2, 0, 3]],
  dog: [[0, 0, 0, 0, 0], [2, 4, 0, 0, 0], [1, 2, 0, 0, 0], [4, 0, 0, 0, 0], [4, 1, 0, -1, 0], [0, 0, 0, -1, 0], [2, 5, 0, -1, 0]],
  rabbit: [[1, 0, 1, 0, -1], [3, 0, 1, 0, -1], [2, 0, 2, 0, -1], [3, 0, 2.5, 0, -0.5], [4, 0, 0, 0, 0], [0, -1, 0, 0, -2], [8, 1, 0, -1, -2]],
  duck: [[5, 0, 1, 0, 1], [1, 0, 0, 0, 0], [0, 0, -1, 0, 0], [4, -1, 0, -1, 0], [4, 0, 2, 0, 0], [0, -1, 0, -2, 0], [0, -1, 0, -1, 0]],
  swan: [[1, 0, 1, 0, -1], [7, 0, 1, 0, -1], [4, 0, 0, 0, 0], [1, 0, -0.5, 0, -1.5], [3, 0, 2.5, 0, -0.5], [1, 0, 0, 0, -2], [11, 0, 0, 0, 0]],
  horse: [[0, 0, 0, 0, 0], [2, 4, 0, 0, 0], [1, 2, 0, 0, 0], [4, -1, 0, -1, 0], [6, 4, 0, 1, 0], [0, -1, 0, -2, 0], [0, -1, 0, -1, 0]],
  giraffe: [[0, 0, 0, 0, 0], [2, 4, 0, 0, 0], [1, 2, 0, 0, 0], [4, -1, 0, -2, 0], [6, -1, 0, -2, 0], [0, 0, 0, -1, 0], [0, -1, 0, -2, 0]],
  camel: [[0, 0, 0, 0, 0], [2, 4, 0, 0, 0], [1, 2, 0, 0, 0], [1, 4, -1.5, 0, -0.5], [1, 4, -0.5, 0, -0.5], [0, -1, 0, -2, 0], [0, -1, 0, -1, 0]],
  goat: [[0, 0, 0, 0, 0], [2, 4, 0, 0, 0], [1, 2, 0, 0, 0], [2, 0, 0, -1, 0], [4, 4, 0, 0, 0], [0, 0, 0, -1, 0], [8, 2, 0, -2, 0]],
  elephant: [[0, 0, 0, 0, 0], [4, 2, 0, 2, 0], [3, 3, 0, 1, 0], [0, 0, 0, 2, 0], [2, 2, 0, 2, 0], [0, -1, 0, 0, 0], [2, -1, 0, 0, 0]],
  turtle: [[4, 0, 0, 0, 0], [6, 0, 0, 0, 0], [5, 2, 0, 0, 0], [0, -1.5, 0, 0, 0], [2, 1.5, 0, 0, 0], [0, 2, 0, -2, 0], [8, -1, 0, -1, 0]],
  cow: [[1, 1, 0, 0, 0], [5, 1, 1, 0, 1], [5, 0, 0, 1, 0], [6, -1, 0, 0, 0], [4, 1, 0, 0, 0], [0, 1, -1, 0, 1], [11, 1, 1.5, 0, 1.5]],
  butterfly: [[6, -2, 0, 0, 0], [4, 2, 0, 0, 0], [5, -1, 0, 1, 0], [2, 1, 0, 0, 0], [0, 1, 0, 0, 0], [1, 0, 0, 0, -1], [1, 0, 0, 0, 0]],
  whale: [[6, 2, 0, 0, 0], [5, 4, 0, 0, 0], [5, 1, 0, -1, 0], [6, 0, 0, -1, 0], [4, 2, 0, 0, 0], [6, 0, 0, 0, 0], [2, 2, 0, -2, 0]],
  fish: [[5, 0, 1, 0, 0], [1, 0, 1, 0, 0], [4, 0, 0, 0, 0], [5, 0, -0.5, 0, 0.5], [3, 0, 1, 0, 0], [5, 0, 0, 0, 1], [1, 0, 0, 0, -1]],
  fox: [[6, -2, 0, 0, 0], [4, 2, 0, 0, 0], [5, 0, 0, 2, 0], [2, -1, 0, 0, 0], [0, 0, 0, 0, 0], [2, 0, 0, 0, 0], [8, 2, 0, 0, 0]],
  runner: [[0, 0, 0, 0, 0], [4, 0, 0, 2, 0], [1, 1, 0, 1, 0], [2, 2, 0, 2, 0], [0, -2, 0, 2, 0], [0, 1, 0, -1, 0], [8, 3, 0, 0, 0]],
  rocket: [[2, 1, 0, 0, 0], [6, -1, 0, 2, 0], [1, 0, 0, -1, 0], [4, -1, 0, 2, 0], [6, 1, 0, 2, 0], [0, -0.5, 0, 2, 0], [0, -0.5, 0, 3, 0]],
  boat: [[4, 2.5, 0, 0, 0], [6, 2.5, 0, 0, 0], [5, 2, 0, 1, 0], [4, 3, 0, 1, 0], [0, 4, 0, 0, 0], [0, 3, 0, 0, 0], [0, 0, 0, 0, 0]],
  candle: [[0, 0, 0, 0, 0], [4, 2, 0, 2, 0], [5, 1.5, 0, 3, 0], [4, 1.5, 0, -1, 0], [4, 0, 0, 2, 0], [0, 0.5, 0, -1, 0], [0, -0.5, 0, 2, 0]],
  tulip: [[3, 0, 0, 0, -1], [7, 0, 0, 0, -1], [1, 0, 0, 0, -1], [0, -0.5, 0, 2, -1], [4, 0.5, 0, 3, -1], [0, -0.5, 0, 1, -1], [2, 1.5, 0, 1.5, -1]],
  plane: [[4, 3, 0, 0, 0], [2, 3, 0, 1, 0], [1, 3, 0, 0, 0], [4, 0, 0, 1, 0], [0, 1, 0, 0, 0], [0, 0, 0, 0, 0], [8, 3, 0, 0, 0]],
  teapot: [[0, 0, 0, 0, 0], [4, 2, 0, 2, 0], [3, 3, 0, 1, 0], [0, 0, 0, 2, 0], [2, 2, 0, 2, 0], [0, 0.5, 0, -1, 0], [10, 0, 0, 1, 0]],
  house: [[1, 0, 1, 0, -1], [5, 0, 1, 0, 1], [6, 0, 0, 0, 1], [7, 0, 1.5, 0, 0.5], [1, 0, 1.5, 0, 0.5], [0, 0, 2, -1, 1], [1, 0, 1.5, 0, -1.5]],
  crown: [[6, -2, 0, 0, 0], [4, 2, 0, 0, 0], [1, 0.5, 0, 0, 0], [0, -1.5, 0, 0, 0], [2, 1.5, 0, 0, 0], [1, 0, 0, 0, -1], [8, 0.5, 0, 0, 0]],
  acrobat: [[6, -2, 0, 0, 0], [4, 2, 0, 0, 0], [5, 0, 0, 1, 0], [6, -1, 0, 1, 0], [4, 1, 0, 1, 0], [0, -0.5, 0, 1, 0], [10, 2, 0, 2, 0]],
  tree: [[6, 0, 0, 2, 0], [4, 0, 0, 2, 0], [1, 1, 0, 2, 0], [0, 0, 0, 2, 0], [4, 0, 0, 3, 0], [0, -0.5, 0, 3, 0], [12, -2, 0, 3, 0]],
  shirt: [[0, 0, 0, 0, 0], [4, 2, 0, 2, 0], [5, 0, 0, 0, 0], [6, -1, 0, 0, 0], [4, 2, 0, 0, 0], [6, 2, 0, 0, 0], [12, 0, 0, 0, 0]],
  arrow: [[6, 2, 0, 0, 0], [4, 2, 0, 0, 0], [5, 2, 0, 1, 0], [6, 1, 0, 1, 0], [4, 3, 0, 2, 0], [6, 1, 0, 2, 0], [2, 3, 0, 0, 0]],
  heart: [[1, 0, 0.5, 0, 0.5], [5, 0, 0.5, 0, 2.5], [2, 0, 0, 0, 2], [3, 0, 0.5, 0, 2.5], [1, 0, -1, 0, 1], [1, 0, -0.5, 0, 0.5], [9, 0, 0, 0, 2]],
};
/** All seven as the square in which the game is sold, for scissors. */
const SQUARE: Arrangement = [[5, 0, 1, 0, 1], [3, 0, 1, 0, 1], [4, 0, 2, 0, 2], [7, 0, 1.5, 0, 0.5], [1, 0, 1, 0, 1], [7, 0, 1, 0, 1], [7, 0, 0, 0, 2]];

export interface Look {
  /** What the pieces turn into when the figure is finished, in the order of `SET`. */
  paints: string;
  face: Face;
}
export interface Face {
  /** Number of the piece on which it sits, and how far from the middle of that. */
  on: number;
  x?: number;
  y?: number;
  size?: number;
  /** Seen from the side it has one eye. */
  side?: boolean;
}

const LOOKS: Record<FigureId, Look> = {
  cat: { paints: 'orange orange yellow orange orange yellow yellow', face: { on: 5 } },
  dog: { paints: 'wood wood yellow yellow orange wood orange', face: { on: 5, side: true } },
  rabbit: { paints: 'white white pink white white white pink', face: { on: 5, side: true } },
  duck: { paints: 'yellow yellow orange orange yellow yellow yellow', face: { on: 5, side: true } },
  swan: { paints: 'white white white orange white white white', face: { on: 5, side: true } },
  horse: { paints: 'wood wood yellow orange orange wood wood', face: { on: 5, side: true } },
  giraffe: { paints: 'yellow yellow orange yellow yellow orange yellow', face: { on: 4, side: true } },
  camel: { paints: 'wood wood yellow orange orange wood wood', face: { on: 5, side: true } },
  goat: { paints: 'white white pink pink white white wood', face: { on: 5, side: true } },
  elephant: { paints: 'blue blue blue turquoise turquoise blue turquoise', face: { on: 5, side: true } },
  turtle: { paints: 'leaf leaf yellow yellow yellow yellow yellow', face: { on: 5, side: true } },
  cow: { paints: 'white wood pink yellow yellow wood white', face: { on: 2 } },
  butterfly: { paints: 'pink pink purple purple purple yellow yellow', face: { on: 5 } },
  whale: { paints: 'blue blue blue blue turquoise turquoise blue', face: { on: 5, side: true } },
  fish: { paints: 'coral coral orange yellow yellow orange yellow', face: { on: 2, side: true } },
  fox: { paints: 'orange orange white orange white white orange', face: { on: 2, y: -0.75, size: 1.5 } },
  runner: { paints: 'coral coral blue blue blue yellow coral', face: { on: 5 } },
  rocket: { paints: 'white white coral coral coral yellow orange', face: { on: 1, x: 0.33, y: -0.33, size: 1.3 } },
  boat: { paints: 'coral yellow wood wood wood wood wood', face: { on: 2 } },
  candle: { paints: 'white white turquoise yellow turquoise orange turquoise', face: { on: 1, x: -0.33, y: -0.33, size: 1.3 } },
  tulip: { paints: 'coral coral pink leaf leaf leaf leaf', face: { on: 2 } },
  plane: { paints: 'blue blue coral coral white white white', face: { on: 5, side: true } },
  teapot: { paints: 'purple purple pink yellow yellow yellow pink', face: { on: 1, x: -0.33, y: -0.33, size: 1.3 } },
  house: { paints: 'coral yellow yellow yellow yellow leaf purple', face: { on: 1 } },
  crown: { paints: 'yellow yellow orange orange orange coral orange', face: { on: 2, x: -0.5, y: -0.17, size: 1.1 } },
  acrobat: { paints: 'blue blue coral coral coral yellow yellow', face: { on: 5 } },
  tree: { paints: 'leaf leaf turquoise turquoise turquoise wood turquoise', face: { on: 1, x: 0.67, y: 0.1, size: 1.3 } },
  shirt: { paints: 'turquoise turquoise yellow yellow yellow yellow yellow', face: { on: 1, x: -0.33, y: -0.33, size: 1.3 } },
  arrow: { paints: 'coral coral yellow yellow yellow yellow yellow', face: { on: 1, x: 0.67, y: 0.1, size: 1.3 } },
  heart: { paints: 'coral coral pink pink coral pink pink', face: { on: 1, x: -0.75, y: -0.45, size: 1.5 } },
};

const lay = (arrangement: Arrangement): Placed[] =>
  arrangement.map(([turn, x, xRoot, y, yRoot], i) => hang(SET[i], turn, turn >= 8, 0, { x: x + xRoot * Math.SQRT2, y: y + yRoot * Math.SQRT2 }));

/** The pieces of a figure, in the order of `SET`. */
export const figure = (id: FigureId): Placed[] => lay(FIGURE[id]);
export const square = (): Placed[] => lay(SQUARE);

export const faceOf = (id: FigureId): Face => LOOKS[id].face;
export const paintsOf = (id: FigureId): Colour[] => LOOKS[id].paints.split(' ') as Colour[];
