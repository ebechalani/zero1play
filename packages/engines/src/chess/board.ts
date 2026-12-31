// Boards of any size up to 8 x 8, and how every piece moves on them. Nothing here knows whose turn it is.
import type { Side } from '../kit/match/rules.ts';

export const KINDS = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'] as const;
export type Kind = (typeof KINDS)[number];

/** One letter for each place, row by row from the upper left. Capitals are light, small letters dark, a dot is empty. */
export type Cells = string;
export const EMPTY = '.';
const LETTERS = 'PNBRQK';

export const sideOf = (letter: string): Side => (letter <= 'Z' ? 0 : 1);
export const kindOf = (letter: string): Kind => KINDS[LETTERS.indexOf(letter.toUpperCase())]!;
export const letterOf = (kind: Kind, side: Side): string => {
  const letter = LETTERS[KINDS.indexOf(kind)]!;
  return side === 0 ? letter : letter.toLowerCase();
};
export const setCell = (cells: Cells, at: number, letter: string): Cells => cells.slice(0, at) + letter + cells.slice(at + 1);

/** Pieces as numbers, for everything that has to be quick: 1 to 6 in the order of `KINDS`, below zero for the dark ones. */
export type Numbers = Int8Array;
const NUMBER = new Int8Array(128);
[...LETTERS].forEach((letter, i) => {
  NUMBER[letter.charCodeAt(0)] = i + 1;
  NUMBER[letter.toLowerCase().charCodeAt(0)] = -i - 1;
});
export const [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING] = [1, 2, 3, 4, 5, 6];
export function numbersOf(cells: Cells): Numbers {
  const numbers = new Int8Array(cells.length);
  for (let at = 0; at < cells.length; at++) numbers[at] = NUMBER[cells.charCodeAt(at)]!;
  return numbers;
}

/** Where everything leads on a board of this size. */
export interface Board {
  cols: number;
  rows: number;
  size: number;
  /** For each place the eight ways to the edge: first the four straight ones, then the four slanting ones. */
  rays: readonly (readonly (readonly number[])[])[];
  knight: readonly (readonly number[])[];
  king: readonly (readonly number[])[];
  /** What a pawn of each side takes from a place. */
  takes: Record<Side, readonly (readonly number[])[]>;
}

const STRAIGHT = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const SLANTING = [[1, -1], [1, 1], [-1, 1], [-1, -1]] as const;
const WAYS = [...STRAIGHT, ...SLANTING];
const LEAPS = [[1, -2], [2, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2]] as const;

const boards = new Map<string, Board>();
export function boardOf(cols: number, rows: number): Board {
  const key = `${cols} ${rows}`;
  const known = boards.get(key);
  if (known) return known;
  const size = cols * rows;
  const steps = (ways: readonly (readonly [number, number])[]) =>
    Array.from({ length: size }, (_, at) =>
      ways.flatMap(([dx, dy]) => {
        const [x, y] = [(at % cols) + dx, Math.floor(at / cols) + dy];
        return x >= 0 && x < cols && y >= 0 && y < rows ? [y * cols + x] : [];
      }),
    );
  const rays = Array.from({ length: size }, (_, from) =>
    WAYS.map(([dx, dy]) => {
      const ray: number[] = [];
      let [x, y] = [(from % cols) + dx, Math.floor(from / cols) + dy];
      for (; x >= 0 && x < cols && y >= 0 && y < rows; x += dx, y += dy) ray.push(y * cols + x);
      return ray;
    }),
  );
  const board: Board = { cols, rows, size, rays, knight: steps(LEAPS), king: steps(WAYS), takes: { 0: steps([[-1, -1], [1, -1]]), 1: steps([[-1, 1], [1, 1]]) } };
  boards.set(key, board);
  return board;
}

/** The first and the last of the eight ways a piece slides along. A pawn, a knight and a king do not slide. */
export const waysOf = (piece: number): readonly [number, number] => (piece === ROOK ? [0, 4] : piece === BISHOP ? [4, 8] : piece === QUEEN ? [0, 8] : [0, 0]);

/** Everything a piece reaches from a place when nobody cares whose pieces it meets. It stops at the first one. For a pawn: what it takes. */
export function reachOf(board: Board, numbers: Numbers, piece: number, from: number): number[] {
  const kind = Math.abs(piece);
  if (kind === PAWN) return [...board.takes[piece > 0 ? 0 : 1][from]!];
  if (kind === KNIGHT) return [...board.knight[from]!];
  if (kind === KING) return [...board.king[from]!];
  const found: number[] = [];
  const [first, last] = waysOf(kind);
  for (let way = first; way < last; way++) {
    for (const to of board.rays[from]![way]!) {
      found.push(to);
      if (numbers[to] !== 0) break;
    }
  }
  return found;
}

/** Whether a side could take something on this place. */
export function isGuarded(board: Board, numbers: Numbers, at: number, by: Side): boolean {
  const sign = by === 0 ? 1 : -1;
  for (const from of board.knight[at]!) if (numbers[from] === KNIGHT * sign) return true;
  for (const from of board.king[at]!) if (numbers[from] === KING * sign) return true;
  // Whoever is taken by a pawn stands where a pawn of the other side would take from.
  for (const from of board.takes[by === 0 ? 1 : 0][at]!) if (numbers[from] === PAWN * sign) return true;
  const rays = board.rays[at]!;
  for (let way = 0; way < 8; way++) {
    const ray = rays[way]!;
    for (let i = 0; i < ray.length; i++) {
      const piece = numbers[ray[i]!]!;
      if (piece === 0) continue;
      if (piece === QUEEN * sign || piece === (way < 4 ? ROOK : BISHOP) * sign) return true;
      break;
    }
  }
  return false;
}
