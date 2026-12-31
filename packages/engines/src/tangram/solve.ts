// Finds out whether a figure can still be finished, and how. All sides run along eighths of a circle.
// So the free ground around any corner consists of whole eighths, and wherever less than half a circle
// is free, a piece has to stand there with one of its own corners.
import { AREA, hang, polygonOf, sharedArea, TINY, wrap, type Kind, type Placed, type Point, type Polygon } from './geometry.ts';

/** How closely the ground around a corner is looked at. No two different corners are that near. */
const NEAR = 0.02;
const EIGHTHS = Array.from({ length: 8 }, (_, i) => ({ x: Math.cos(((i + 0.5) * Math.PI) / 4) * NEAR, y: Math.sin(((i + 0.5) * Math.PI) / 4) * NEAR }));

const contains = (polygon: Polygon, { x, y }: Point) =>
  polygon.every((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) > 0;
  });

/** The corners of every kind: how wide each one is and in which direction its first side leaves, in eighths of a circle. */
const CORNERS: Record<Kind, readonly { corner: number; width: number; from: number; flip: boolean }[]> = {
  big: triangle(),
  medium: triangle(),
  small: triangle(),
  square: [{ corner: 0, width: 2, from: 0, flip: false }],
  slant: [
    { corner: 0, width: 1, from: 0, flip: false },
    { corner: 1, width: 3, from: 1, flip: false },
    { corner: 0, width: 1, from: 3, flip: true },
    { corner: 1, width: 3, from: 0, flip: true },
  ],
};
function triangle() {
  return [
    { corner: 0, width: 2, from: 0, flip: false },
    { corner: 1, width: 1, from: 3, flip: false },
    { corner: 2, width: 1, from: 6, flip: false },
  ];
}

/** A piece lies in the figure as a whole. */
export const isInside = (polygon: Polygon, area: number, figure: readonly Polygon[]) =>
  figure.reduce((sum, part) => sum + sharedArea(polygon, part), 0) > area - TINY;
export const isFree = (polygon: Polygon, others: readonly Polygon[]) => others.every((other) => sharedArea(polygon, other) < TINY);

/**
 * Lays the pieces that are `left` beside those that lie there already, until the figure is full. The
 * figure is given by any pieces that fill it. Returns null when that is impossible.
 */
export function solve(figure: readonly Polygon[], lying: readonly Polygon[], left: readonly Kind[]): Placed[] | null {
  if (left.length === 0) return [];
  const gap = narrowest(figure, lying);
  if (!gap) return null;
  for (const kind of new Set(left)) {
    const rest = left.toSpliced(left.indexOf(kind), 1);
    for (const { corner, width, from, flip } of CORNERS[kind]) {
      if (width > gap.width) continue;
      const piece = hang(kind, wrap(gap.from - from), flip, corner, gap);
      const polygon = polygonOf(piece);
      if (!isInside(polygon, AREA[kind], figure) || !isFree(polygon, lying)) continue;
      const others = solve(figure, [...lying, polygon], rest);
      if (others) return [piece, ...others];
    }
  }
  return null;
}

/** The corners of the outline. Those that the pieces have among themselves stay a secret. */
export function cornersIn(figure: readonly Polygon[]): Point[] {
  return figure.flat().filter(({ x, y }) => {
    const covered = EIGHTHS.map((step) => figure.some((part) => contains(part, { x: x + step.x, y: y + step.y })));
    const changes = covered.filter((is, i) => is !== covered[wrap(i + 1)]).length;
    const isStraight = changes === 2 && covered.filter(Boolean).length === 4;
    return changes > 0 && !isStraight;
  });
}

/** The sides of some pieces, as far as they run through the figure and not along its outline. */
export function linesIn(figure: readonly Polygon[], pieces: readonly number[]): (readonly [Point, Point])[] {
  return pieces.flatMap((piece) =>
    figure[piece].flatMap((a, i, corners) => {
      const b = corners[(i + 1) % corners.length];
      const long = Math.hypot(b.x - a.x, b.y - a.y);
      const [along, out] = [{ x: (b.x - a.x) / long, y: (b.y - a.y) / long }, { x: (b.y - a.y) / long, y: (a.x - b.x) / long }];
      const at = (far: number, aside = 0): Point => ({ x: a.x + along.x * far + out.x * aside, y: a.y + along.y * far + out.y * aside });
      // Wherever a corner of another piece touches this side, the outline may begin or end.
      const stops = figure.flat().filter(({ x, y }) => Math.abs((x - a.x) * out.x + (y - a.y) * out.y) < TINY).map(({ x, y }) => (x - a.x) * along.x + (y - a.y) * along.y);
      const cuts = [0, ...stops.filter((far) => far > TINY && far < long - TINY).sort((one, other) => one - other), long];
      return cuts.slice(1).flatMap((to, j) => (to - cuts[j] > TINY && figure.some((part) => contains(part, at((cuts[j] + to) / 2, NEAR))) ? [[at(cuts[j]), at(to)] as const] : []));
    }),
  );
}

/** The narrowest free corner. Few pieces fit there, so it is the best place to go on. */
function narrowest(figure: readonly Polygon[], lying: readonly Polygon[]): (Point & { from: number; width: number }) | null {
  let best: (Point & { from: number; width: number }) | null = null;
  for (const { x, y } of [...figure, ...lying].flat()) {
    const free = EIGHTHS.map((step) => {
      const point = { x: x + step.x, y: y + step.y };
      return figure.some((part) => contains(part, point)) && !lying.some((part) => contains(part, point));
    });
    for (let from = 0; from < 8; from++) {
      if (!free[from] || free[wrap(from - 1)]) continue;
      let width = 1;
      while (free[wrap(from + width)]) width += 1;
      if (width < 4 && width < (best?.width ?? 4)) best = { x, y, from, width };
    }
  }
  return best;
}
