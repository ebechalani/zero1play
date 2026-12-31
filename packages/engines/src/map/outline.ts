// Turns the compact outlines into paths with soft corners.
import type { Size } from '@zero1/engine-sdk';

export type Point = readonly [number, number];
export interface Outline extends Size {
  /** Coasts and borders: the first point and the steps to the next ones. Lines are divided by a bar. */
  lines: string;
  /** Named lands as rings of lines. A negative number ~i runs along line i backwards. */
  lands: Record<string, number[][]>;
  /** The land around them, which has no name in the game. */
  rest: number[][];
  /** The middle of the widest place of every land, and how far it is to its border. */
  spots: Record<string, number[]>;
  /** A colour for each land that none of its neighbours has. */
  tints: Record<string, number>;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Land {
  id: string;
  /** Everything that belongs to it. */
  path: string;
  /** Without far and tiny islands, for a piece that can be held. */
  shape: string;
  box: Box;
  spot: { x: number; y: number; r: number };
  tint: number;
}
export interface MapShapes extends Size {
  lands: Land[];
  land(id: string): Land;
  /** The land without a name. */
  rest: string;
  /** Borders between two lands. */
  borders: string;
}

const step = ([x, y]: Point) => `${+x.toFixed(1)} ${+y.toFixed(1)}`;
const middle = ([a, b]: Point, [c, d]: Point): Point => [(a + c) / 2, (b + d) / 2];

function readLine(text: string): Point[] {
  let [x, y] = [0, 0];
  return Array.from(text.matchAll(/(-?\d+),?(-?\d+)/g), ([, dx, dy]): Point => [(x += Number(dx)), (y += Number(dy))]);
}

/** Bends around the corners and ends exactly where the line ends, so that neighbours fit together. */
const bend = (points: readonly Point[]) =>
  points.length < 3
    ? `L${step(points.at(-1)!)}`
    : points.slice(1, -1).map((corner, i) => `Q${step(corner)} ${step(i === points.length - 3 ? points.at(-1)! : middle(corner, points[i + 2]))}`).join('');
/** An island has no corner at all. */
const loop = (points: readonly Point[]) => {
  const around = points.slice(0, -1);
  const next = (i: number) => middle(around[i], around[(i + 1) % around.length]);
  return `M${step(next(around.length - 1))}${around.map((corner, i) => `Q${step(corner)} ${step(next(i))}`).join('')}Z`;
};

const areaOf = (points: readonly Point[]) => Math.abs(points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length][1] - y * points[(i + 1) % points.length][0], 0)) / 2;
function boxOf(points: readonly Point[], { width, height }: Size): Box {
  const [xs, ys] = [points.map(([x]) => Math.min(width, Math.max(0, x))), points.map(([, y]) => Math.min(height, Math.max(0, y)))];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Islands smaller than this share of the biggest part are not part of a piece. */
const TINY = 0.04;

export function shapesOf({ width, height, lines, lands, rest, spots, tints }: Outline): MapShapes {
  const points = lines.split('|').map(readLine);
  const lineOf = (index: number) => (index < 0 ? points[~index].toReversed() : points[index]);
  const cornersOf = (ring: number[]) => ring.flatMap(lineOf);
  const pathOf = (ring: number[]) => {
    const parts = ring.map(lineOf);
    if (parts.length === 1) return loop(parts[0]);
    return `M${step(parts[0][0])}${parts.map(bend).join('')}Z`;
  };
  const uses = new Map<number, number>();
  for (const ring of [...Object.values(lands).flat(), ...rest]) for (const index of ring) uses.set(index < 0 ? ~index : index, (uses.get(index < 0 ? ~index : index) ?? 0) + 1);

  const all = Object.entries(lands).map(([id, rings]): Land => {
    const sizes = rings.map((ring) => areaOf(cornersOf(ring)));
    const biggest = Math.max(...sizes);
    const main = rings.filter((_, i) => sizes[i] >= biggest * TINY);
    const [x, y, r] = spots[id];
    return { id, path: rings.map(pathOf).join(''), shape: main.map(pathOf).join(''), box: boxOf(main.flatMap(cornersOf), { width, height }), spot: { x, y, r }, tint: tints[id] };
  });
  const byId = new Map(all.map((land) => [land.id, land]));
  return {
    width, height, lands: all, land: (id) => byId.get(id)!, rest: rest.map(pathOf).join(''),
    borders: points.flatMap((line, i) => (uses.get(i) === 2 ? `M${step(line[0])}${bend(line)}` : [])).join(''),
  };
}
