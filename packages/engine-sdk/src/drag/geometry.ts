// Where things are and what is close to what. All numbers are pixels.
import type { Point } from './machine.ts';

export interface Box extends Point {
  width: number;
  height: number;
}
export interface Spot {
  id: string;
  box: Box;
}

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const centreOf = (box: Box): Point => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
export const boxAround = ({ x, y }: Point, { width, height }: Pick<Box, 'width' | 'height'>): Box => ({ x: x - width / 2, y: y - height / 2, width, height });

/** Zero inside the box. */
export function distanceTo(box: Box, { x, y }: Point): number {
  return Math.hypot(Math.max(box.x - x, 0, x - box.x - box.width), Math.max(box.y - y, 0, y - box.y - box.height));
}

/** How much of the smaller box lies on the other one, from 0 to 1. */
function overlap(a: Box, b: Box): number {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  if (width <= 0 || height <= 0) return 0;
  return (width * height) / Math.min(a.width * a.height, b.width * b.height);
}

const isInside = (inner: Box, outer: Box) =>
  inner.width * inner.height < outer.width * outer.height &&
  inner.x >= outer.x - 1 &&
  inner.y >= outer.y - 1 &&
  inner.x + inner.width <= outer.x + outer.width + 1 &&
  inner.y + inner.height <= outer.y + outer.height + 1;

/** A target catches pieces whose middle, or the finger below them, comes this close. */
const reachOf = (piece: Box) => Math.max(24, Math.min(piece.width, piece.height) * 0.35);

/**
 * The target a piece belongs to when it is let go here. Children look at the piece
 * and not at their finger, so what the piece covers counts most.
 */
export function findTarget(piece: Box, finger: Point, targets: readonly Spot[], current: string | null = null): string | null {
  const reach = reachOf(piece);
  let best: string | null = null;
  let bestScore = 0;
  for (const { id, box } of targets) {
    const near = 1 - Math.min(distanceTo(box, centreOf(piece)), distanceTo(box, finger)) / reach;
    if (near <= 0) continue;
    // A place inside another place, such as the body of a loop, wins as soon as something points into it.
    const depth = near === 1 ? targets.filter((other) => isInside(box, other.box)).length : 0;
    // The current target is a little sticky, so nothing flickers on the line between two.
    const score = depth * 2 + overlap(piece, box) + near * 0.4 + (distanceTo(box, finger) === 0 ? 0.3 : 0) + (id === current ? 0.12 : 0);
    if (score > bestScore) {
      best = id;
      bestScore = score;
    }
  }
  return best;
}

/** Where a piece comes to rest: in the middle of a small target, anywhere inside a big one. */
export function restingPoint(piece: Box, target: Box): Point {
  const at = centreOf(piece);
  const along = (start: number, length: number, size: number, position: number) =>
    length < size * 1.5 ? start + length / 2 : clamp(position, start + size / 2, start + length - size / 2);
  return { x: along(target.x, target.width, piece.width, at.x), y: along(target.y, target.height, piece.height, at.y) };
}

const DIRECTIONS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as const;
export type ArrowKey = keyof typeof DIRECTIONS;
export const isArrow = (key: string): key is ArrowKey => key in DIRECTIONS;

/** The next thing in the direction of an arrow key. It looks at the screen, so it is right in every reading direction. */
export function neighbour(from: Box, others: readonly Spot[], key: ArrowKey): string | null {
  const [dx, dy] = DIRECTIONS[key];
  const start = centreOf(from);
  let best: string | null = null;
  let bestCost = Infinity;
  for (const { id, box } of others) {
    const { x, y } = centreOf(box);
    const ahead = (x - start.x) * dx + (y - start.y) * dy;
    const aside = Math.abs((x - start.x) * dy) + Math.abs((y - start.y) * dx);
    const cost = ahead + aside * 2;
    if (ahead > aside * 0.3 && cost < bestCost && ahead > 1) {
      best = id;
      bestCost = cost;
    }
  }
  return best;
}
