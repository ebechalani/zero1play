// The board of draughts. Only the dark squares are played on, so only they have a number: from the
// upper left, row by row. A position is one letter for each of them.
import type { Side } from '../kit/match/rules.ts';

export type Size = 6 | 8;
/** `o` and `i` are men, `O` and `I` kings. Zero has the rings, One the bars. */
export type Cells = string;
export const EMPTY = '.';

const MEN = ['o', 'i'] as const;
const KINGS = ['O', 'I'] as const;
export const letterOf = (side: Side, isKing: boolean) => (isKing ? KINGS : MEN)[side];
export const sideOf = (letter: string): Side => (letter === 'o' || letter === 'O' ? 0 : 1);
export const isKing = (letter: string) => letter === 'O' || letter === 'I';
export const isOf = (letter: string, side: Side) => letter !== EMPTY && sideOf(letter) === side;

export const darkCount = (size: Size) => (size * size) / 2;
export const rowOf = (size: Size, at: number) => Math.floor(at / (size / 2));
/** The square in the lower left corner is a dark one, whichever way the board is turned. */
export const colOf = (size: Size, at: number) => 2 * (at % (size / 2)) + ((size - 1 - rowOf(size, at)) % 2);
const darkAt = (size: Size, x: number, y: number) => (x < 0 || y < 0 || x >= size || y >= size ? -1 : y * (size / 2) + Math.floor(x / 2));
/** "c3", as on every board in the world. */
export const nameOf = (size: Size, at: number) => `${'abcdefgh'[colOf(size, at)]}${size - rowOf(size, at)}`;

/** Up and left, up and right, down and left, down and right. The first two are ahead for side 0. */
const WAYS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
export const AHEAD: Record<Side, readonly number[]> = { 0: [0, 1], 1: [2, 3] };
export const ALL_WAYS: readonly number[] = [0, 1, 2, 3];

const raysOf = (size: Size) =>
  Array.from({ length: darkCount(size) }, (_, at) =>
    WAYS.map(([dx, dy]) => {
      const ray: number[] = [];
      for (let step = 1; ; step++) {
        const next = darkAt(size, colOf(size, at) + dx * step, rowOf(size, at) + dy * step);
        if (next < 0) return ray;
        ray.push(next);
      }
    }),
  );
/** All squares one after the other, from a square in one of the four ways. */
export const RAYS: Record<Size, number[][][]> = { 6: raysOf(6), 8: raysOf(8) };

/** Two rows of men on the small board, three on the big one. */
export function startCells(size: Size): Cells {
  const men = (size / 2 - 1) * (size / 2);
  return letterOf(1, false).repeat(men) + EMPTY.repeat(size) + letterOf(0, false).repeat(men);
}
export const countOf = (cells: Cells, side: Side) => [...cells].filter((letter) => isOf(letter, side)).length;

/** The same position seen from the other side: the board turned, and the pieces changed over. */
export const turned = (cells: Cells): Cells =>
  [...cells].reverse().map((letter) => (letter === EMPTY ? EMPTY : letterOf(sideOf(letter) === 0 ? 1 : 0, isKing(letter)))).join('');
