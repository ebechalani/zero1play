// Where every stone lies. The stones are numbered row by row in a garden that lies; an upright one is
// mirrored at its diagonal, so that a turned screen keeps every stone and every neighbour.
import type { GardenRound } from './plan.ts';
import type { Spot } from './layout.ts';

type Bed = Pick<GardenRound, 'cols' | 'rows'>;

export const spotOf = ({ cols }: Bed, isTurned: boolean, stone: number): Spot => {
  const [across, down] = [stone % cols, Math.floor(stone / cols)];
  return isTurned ? { x: down, y: across } : { x: across, y: down };
};

/** Null outside of the garden. */
export function stoneAt({ cols, rows }: Bed, isTurned: boolean, { x, y }: Spot): number | null {
  const [across, down] = isTurned ? [y, x] : [x, y];
  return across < 0 || down < 0 || across >= cols || down >= rows ? null : down * cols + across;
}

export const farFrom = (bed: Bed, one: number, other: number) => {
  const [a, b] = [spotOf(bed, false, one), spotOf(bed, false, other)];
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
};

export const neighboursOf = (bed: Bed, stone: number): number[] => {
  const { x, y } = spotOf(bed, false, stone);
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dy]) => stoneAt(bed, false, { x: x + dx, y: y + dy }) ?? []);
};

/** One step closer: along the longer side first, so that the friend walks in a slanted line. */
export function stepTo(bed: Bed, from: number, to: number): number {
  const [a, b] = [spotOf(bed, false, from), spotOf(bed, false, to)];
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const step = Math.abs(dx) >= Math.abs(dy) ? { x: a.x + Math.sign(dx), y: a.y } : { x: a.x, y: a.y + Math.sign(dy) };
  return stoneAt(bed, false, step)!;
}

const WAYS: Record<string, Spot> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
export const isArrow = (key: string) => key in WAYS;

/** The stone beside this one, as it is seen on the screen. The same one at the edge. */
export function besides(bed: Bed, isTurned: boolean, stone: number, key: string): number {
  const { x, y } = spotOf(bed, isTurned, stone);
  return stoneAt(bed, isTurned, { x: x + WAYS[key].x, y: y + WAYS[key].y }) ?? stone;
}
