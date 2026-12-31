// The colours of the pots. Every one has a sign of its own, so nobody has to tell colours apart.
// Zero's yellow carries a ring and One's orange a bar.

/** A letter for the drawings in `pictures.ts` and `mosaics.ts`. */
export const PAINTS = {
  r: 'coral', o: 'orange', y: 'yellow', g: 'leaf', t: 'turquoise', b: 'blue', p: 'purple', k: 'pink', w: 'wood', i: 'ink',
} as const;
export type PaintLetter = keyof typeof PAINTS;
export type PaintName = (typeof PAINTS)[PaintLetter];

/** In the order of the rainbow, for free painting. */
export const RAINBOW: PaintName[] = ['coral', 'orange', 'yellow', 'leaf', 'turquoise', 'blue', 'purple', 'pink'];

/** Colours that go well together, and are easy to tell apart. */
export const PALETTES: PaintName[][] = [
  ['coral', 'yellow', 'blue', 'leaf'],
  ['purple', 'yellow', 'turquoise', 'coral'],
  ['orange', 'blue', 'pink', 'leaf'],
  ['turquoise', 'pink', 'yellow', 'purple'],
  ['blue', 'orange', 'leaf', 'pink'],
];

/** Neighbours that are too much alike to be offered side by side without need. */
const ALIKE: [PaintName, PaintName][] = [
  ['coral', 'pink'], ['coral', 'orange'], ['orange', 'yellow'], ['leaf', 'turquoise'], ['turquoise', 'blue'], ['blue', 'purple'], ['purple', 'pink'], ['blue', 'ink'], ['purple', 'ink'], ['wood', 'orange'], ['wood', 'yellow'],
];
export const areAlike = (a: PaintName, b: PaintName) => ALIKE.some((pair) => pair.includes(a) && pair.includes(b));

/** One note for each colour, all from a scale in which everything sounds well together. */
const NOTES: Record<PaintName, number> = { ink: 55, wood: 57, coral: 60, orange: 62, yellow: 64, leaf: 67, turquoise: 69, blue: 72, purple: 74, pink: 76 };
export const noteOf = (paint: PaintName) => NOTES[paint];

export type Shape = 'square' | 'circle' | 'triangle' | 'corner' | 'half';
/** Quarter turns clockwise. Without a turn, a triangle points up, a half circle arches up, and a corner fills the lower left. */
export type Turn = 0 | 1 | 2 | 3;

/** What lies in a square: a dab of paint, or a tile of a mosaic. */
export interface Kind {
  shape: Shape;
  turn: Turn;
  paint: PaintName;
}
export const dab = (paint: PaintName): Kind => ({ shape: 'square', turn: 0, paint });
export const sameForm = (a: Kind, b: Kind) => a.shape === b.shape && a.turn === b.turn;
export const sameKind = (a: Kind, b: Kind) => sameForm(a, b) && a.paint === b.paint;
