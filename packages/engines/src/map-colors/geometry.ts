// Points, cells around them, and soft lines through them.
import type { Rng } from '@zero1/core';

export type Point = readonly [x: number, y: number];
/** Every board is invented in a box that lies. On an upright screen x and y change places. */
export const WIDTH = 1000;
export const HEIGHT = 720;

/** Without the root, which is enough to find out what is nearer. */
export const square = (a: Point, b: Point) => (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]);
export const distance = (a: Point, b: Point) => Math.sqrt(square(a, b));
export const between = (a: Point, b: Point, share = 0.5): Point => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
export const lengthOf = (line: readonly Point[]) => line.reduce((sum, point, i) => (i ? sum + distance(line[i - 1]!, point) : 0), 0);
export const middleOf = (points: readonly Point[]): Point => [points.reduce((sum, [x]) => sum + x, 0) / points.length, points.reduce((sum, [, y]) => sum + y, 0) / points.length];
/** The other way up. */
export const turn = ([x, y]: Point): Point => [y, x];

const squareToLine = ([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number => {
  const [dx, dy] = [bx - ax, by - ay];
  const share = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return (x - ax - dx * share) ** 2 + (y - ay - dy * share) ** 2;
};
/** How far it is to a line, or with `isClosed` to the edge of a form. */
export function toLine(point: Point, line: readonly Point[], isClosed = false): number {
  let least = Infinity;
  for (let i = isClosed ? 0 : 1; i < line.length; i++) least = Math.min(least, squareToLine(point, line.at(i - 1)!, line[i]!));
  return Math.sqrt(least);
}
export function isInside([x, y]: Point, form: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = form.length - 1; i < form.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [form[i]!, form[j]!];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export const areaOf = (form: readonly Point[]) => Math.abs(form.reduce((sum, [x, y], i) => sum + x * form[(i + 1) % form.length]![1] - form[(i + 1) % form.length]![0] * y, 0)) / 2;

/** One corner of a cell. `next` is the cell on the other side of the edge that begins here, or -1. */
export interface Corner {
  at: Point;
  next: number;
}

/** What is nearer to this point than to any other. Corners go around, clockwise on the screen. */
export function cellAround(points: readonly Point[], index: number, [left, top, right, bottom]: readonly [number, number, number, number], reach: number): Corner[] {
  const own = points[index]!;
  let cell: Corner[] = ([[left, top], [right, top], [right, bottom], [left, bottom]] as const).map((at) => ({ at, next: -1 }));
  // Whatever is farther away cannot be a neighbour here.
  const others = points.map((_, i) => i).filter((i) => i !== index && square(own, points[i]!) < reach * reach).sort((a, b) => square(own, points[a]!) - square(own, points[b]!));
  for (const other of others) {
    const point = points[other]!;
    // What is so far away cannot cut anything off any more.
    if (distance(own, point) / 2 > Math.max(...cell.map(({ at }) => distance(own, at)))) break;
    const [nx, ny] = [point[0] - own[0], point[1] - own[1]];
    const limit = (point[0] ** 2 + point[1] ** 2 - own[0] ** 2 - own[1] ** 2) / 2;
    const over = cell.map(({ at }) => at[0] * nx + at[1] * ny - limit);
    if (over.every((value) => value <= 0)) continue;
    cell = cell.flatMap((corner, i): Corner[] => {
      const j = (i + 1) % cell.length;
      const [a, b] = [over[i]!, over[j]!];
      const cut = (): Point => between(corner.at, cell[j]!.at, a / (a - b));
      if (a <= 0) return b <= 0 ? [corner] : [corner, { at: cut(), next: other }];
      return b <= 0 ? [{ at: cut(), next: corner.next }] : [];
    });
  }
  return cell;
}

/** Points in rows, shifted like bricks, none of them quite where it should be. */
export function scatter(rng: Rng, cols: number, rows: number, jitter: number, [left, top, right, bottom]: readonly [number, number, number, number]): Point[] {
  const [dx, dy] = [(right - left) / cols, (bottom - top) / rows];
  return Array.from({ length: cols * rows }, (_, i) => {
    const [col, row] = [i % cols, Math.floor(i / cols)];
    const shift = () => (rng.next() - 0.5) * jitter;
    return [left + (col + (row % 2 ? 0.75 : 0.25) + shift()) * dx, top + (row + 0.5 + shift()) * dy];
  });
}

/** A soft line through all points, as many short straight ones. */
export function soften(points: readonly Point[], isClosed: boolean, steps = 5): Point[] {
  const last = points.length - 1;
  const at = (i: number) => (isClosed ? points[(i + points.length) % points.length]! : points[Math.max(0, Math.min(last, i))]!);
  const line: Point[] = [];
  for (let i = 0; i < (isClosed ? points.length : last); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      const mix = (k: 0 | 1) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3);
      line.push([Math.round(mix(0) * 10) / 10, Math.round(mix(1) * 10) / 10]);
    }
  }
  if (!isClosed) line.push(at(last));
  return line;
}

/** How deep a point lies inside a form. Outside it is less than nothing. */
function depth(point: Point, form: readonly Point[]): number {
  const [x, y] = point;
  let [inside, least] = [false, Infinity];
  for (let i = 0, j = form.length - 1; i < form.length; j = i++) {
    const [one, other] = [form[i]!, form[j]!];
    if (one[1] > y !== other[1] > y && x < ((other[0] - one[0]) * (y - one[1])) / (other[1] - one[1]) + one[0]) inside = !inside;
    least = Math.min(least, squareToLine(point, one, other));
  }
  return inside ? Math.sqrt(least) : -1;
}

/** The place inside a form that is farthest from its edge, and how far that is. A thing or a finger has most room there. */
export function heartOf(outline: readonly Point[]): { at: Point; room: number } {
  // Every other point tells enough.
  const form = outline.filter((_, i) => i % 2 === 0);
  const [xs, ys] = [form.map(([x]) => x), form.map(([, y]) => y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let step = Math.max(right - left, bottom - top) / 7;
  let best = { at: middleOf(form), room: 0 };
  const look = (at: Point) => {
    const room = depth(at, form);
    if (room > best.room) best = { at, room };
  };
  for (let x = left + step / 2; x < right; x += step) for (let y = top + step / 2; y < bottom; y += step) look([x, y]);
  for (step /= 2; step > 2; step /= 2) {
    const [x, y] = best.at;
    for (const dx of [-step, 0, step]) for (const dy of [-step, 0, step]) if (dx || dy) look([x + dx, y + dy]);
  }
  return best;
}
