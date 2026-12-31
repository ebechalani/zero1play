// The seven pieces as corners on a plane. Everything is measured in sides of the small square, x goes
// right, y goes down, and a turn is an eighth of a circle, clockwise.

export interface Point {
  x: number;
  y: number;
}
/** Corners in the order of the clock. */
export type Polygon = readonly Point[];

/** Three sizes of triangles, the square, and the slanted one: the parallelogram. */
export type Kind = 'big' | 'medium' | 'small' | 'square' | 'slant';
/** Where a piece lies: its middle, how often it was turned, and whether it lies on its back. */
export interface Pose extends Point {
  turn: number;
  flip: boolean;
}
export interface Placed extends Pose {
  kind: Kind;
}

/** A complete set, in the order in which figures name their pieces. */
export const SET: readonly Kind[] = ['big', 'big', 'medium', 'small', 'small', 'square', 'slant'];

const R = Math.SQRT2;
/** Smaller than anything that can lie between two pieces, larger than what a computer miscalculates. */
export const TINY = 1e-4;

/** The corner of a right angle comes first. */
const CORNERS: Record<Kind, readonly (readonly [number, number])[]> = {
  big: [[0, 0], [2, 0], [0, 2]],
  medium: [[0, 0], [R, 0], [0, R]],
  small: [[0, 0], [1, 0], [0, 1]],
  square: [[0, 0], [1, 0], [1, 1], [0, 1]],
  slant: [[0, 0], [1, 0], [2, 1], [1, 1]],
};
export const AREA: Record<Kind, number> = { big: 2, medium: 1, small: 0.5, square: 1, slant: 1 };
/** After so many turns a piece looks the same again. */
const SAME_AFTER: Record<Kind, number> = { big: 8, medium: 8, small: 8, square: 2, slant: 4 };

/** The cosine and sine of an eighth turn, without the crumbs of `Math.cos`. */
const COS = [1, R / 2, 0, -R / 2, -1, -R / 2, 0, R / 2];
export const wrap = (turn: number) => ((turn % 8) + 8) % 8;

/** The corners of a piece around its middle. The order of the corners is that of `CORNERS`. */
function around(kind: Kind, turn: number, flip: boolean): Point[] {
  const corners = CORNERS[kind];
  const middle = [0, 1].map((axis) => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length);
  const [cos, sin] = [COS[wrap(turn)], COS[wrap(turn - 2)]];
  return corners.map(([x, y]) => {
    const [a, b] = [(x - middle[0]) * (flip ? -1 : 1), y - middle[1]];
    return { x: a * cos - b * sin, y: a * sin + b * cos };
  });
}

/** The corners of a piece where it lies, in the order of `CORNERS`. */
export const cornersOf = ({ kind, turn, flip, x, y }: Placed): Point[] => around(kind, turn, flip).map((corner) => ({ x: corner.x + x, y: corner.y + y }));

/** The same as a polygon that goes round like a clock, also when the piece lies on its back. */
export function polygonOf(piece: Placed): Point[] {
  const corners = cornersOf(piece);
  return piece.flip ? corners.reverse() : corners;
}

/** Puts one corner of a piece on a point. */
export function hang(kind: Kind, turn: number, flip: boolean, corner: number, { x, y }: Point): Placed {
  const from = around(kind, turn, flip)[corner];
  return { kind, turn: wrap(turn), flip, x: x - from.x, y: y - from.y };
}

/** Whether two pieces cover the same place, whichever way they were turned to get there. */
export const isSamePlace = (one: Placed, other: Placed) =>
  one.kind === other.kind && looksSame(one.kind, one, other) && Math.hypot(one.x - other.x, one.y - other.y) < 0.01;

/** Whether a piece looks the same in both positions. */
export const looksSame = (kind: Kind, one: Pick<Pose, 'turn' | 'flip'>, other: Pick<Pose, 'turn' | 'flip'>) =>
  (kind !== 'slant' || one.flip === other.flip) && wrap(one.turn - other.turn) % SAME_AFTER[kind] === 0;

export function areaOf(polygon: Polygon): number {
  return polygon.reduce((sum, { x, y }, i) => {
    const next = polygon[(i + 1) % polygon.length];
    return sum + (x * next.y - next.x * y) / 2;
  }, 0);
}

/** The quick answer for most pairs. */
function isApart(one: Polygon, other: Polygon, axis: 'x' | 'y'): boolean {
  let [low, high, from, to] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const point of one) [low, high] = [Math.min(low, point[axis]), Math.max(high, point[axis])];
  for (const point of other) [from, to] = [Math.min(from, point[axis]), Math.max(to, point[axis])];
  return high <= from || to <= low;
}

/** The area that two polygons without dents share: one is cut along every side of the other. */
export function sharedArea(one: Polygon, other: Polygon): number {
  if (isApart(one, other, 'x') || isApart(one, other, 'y')) return 0;
  let rest: Polygon = one;
  for (let i = 0; i < other.length && rest.length > 0; i++) {
    const [a, b] = [other[i], other[(i + 1) % other.length]];
    const inside = ({ x, y }: Point) => (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
    rest = rest.flatMap((point, j) => {
      const next = rest[(j + 1) % rest.length];
      const [here, there] = [inside(point), inside(next)];
      const kept = here >= 0 ? [point] : [];
      if (here >= 0 === there >= 0) return kept;
      const share = here / (here - there);
      return [...kept, { x: point.x + (next.x - point.x) * share, y: point.y + (next.y - point.y) * share }];
    });
  }
  return areaOf(rest);
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
export function boxOf(points: readonly Point[]): Box {
  const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

/** The box around several boxes, each of them moved by the point beside it. */
export function boxAround(boxes: readonly (readonly [Box, Point])[]): Box {
  return boxOf(boxes.flatMap(([{ left, top, width, height }, { x, y }]) => [{ x: x + left, y: y + top }, { x: x + left + width, y: y + top + height }]));
}
