// The three boards of the mill: where the places lie, which lines join them, and which three make a mill.
import type { Place } from '../kit/match/places.ts';

export const BOARDS = ['three', 'six', 'nine'] as const;
export type BoardName = (typeof BOARDS)[number];

export interface Board {
  name: BoardName;
  /** So many pieces each side has. */
  men: number;
  /** The places lie on a grid from 0 to `span`, row by row from the upper left. */
  span: number;
  places: readonly Place[];
  /** The straight lines as they are drawn, by their places in order. */
  lines: readonly (readonly number[])[];
  /** Lines with three places. */
  mills: readonly (readonly number[])[];
  /** The next places along the lines. */
  near: readonly (readonly number[])[];
  /** The other two places of every mill that goes through a place. */
  mates: readonly (readonly (readonly [number, number])[])[];
}

type Point = readonly [number, number];

function boardOf(name: BoardName, men: number, span: number, drawn: readonly (readonly Point[])[]): Board {
  const points = new Map<string, Place>();
  for (const [x, y] of drawn.flat()) points.set(`${x} ${y}`, { x, y });
  const places = [...points.values()].sort((a, b) => a.y - b.y || a.x - b.x);
  const lines = drawn.map((line) => line.map(([x, y]) => places.findIndex((place) => place.x === x && place.y === y)));
  const mills = lines.filter((line) => line.length === 3);
  const near = places.map((_, at) => lines.flatMap((line) => line.filter((_, i) => line[i - 1] === at || line[i + 1] === at)));
  const mates = places.map((_, at) => mills.filter((mill) => mill.includes(at)).map((mill) => mill.filter((place) => place !== at) as [number, number]));
  return { name, men, span, places, lines, mills, near, mates };
}

/** The four sides of a square around the middle. */
function square(middle: number, reach: number): Point[][] {
  const [low, high] = [middle - reach, middle + reach];
  return [
    [[low, low], [middle, low], [high, low]],
    [[low, high], [middle, high], [high, high]],
    [[low, low], [low, middle], [low, high]],
    [[high, low], [high, middle], [high, high]],
  ];
}
/** The lines that join the squares, from the outside to the inside. */
const spokes = (middle: number, reaches: readonly number[]): Point[][] => [
  reaches.map((reach) => [middle, middle - reach]),
  reaches.map((reach) => [middle, middle + reach]),
  reaches.map((reach) => [middle - reach, middle]),
  reaches.map((reach) => [middle + reach, middle]),
];

const across: Point[][] = [
  [[0, 1], [1, 1], [2, 1]],
  [[1, 0], [1, 1], [1, 2]],
  [[0, 0], [1, 1], [2, 2]],
  [[2, 0], [1, 1], [0, 2]],
];

const MADE: Record<BoardName, Board> = {
  three: boardOf('three', 3, 2, [...square(1, 1), ...across]),
  six: boardOf('six', 6, 4, [...square(2, 2), ...square(2, 1), ...spokes(2, [2, 1])]),
  nine: boardOf('nine', 9, 6, [...square(3, 3), ...square(3, 2), ...square(3, 1), ...spokes(3, [3, 2, 1])]),
};
export const boardFor = (name: BoardName): Board => MADE[name];
