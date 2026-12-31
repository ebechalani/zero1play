// Walking through the fields of a picture with arrow keys.

/** A place inside of a field that can be seen and touched, in units of the picture. */
export interface Anchor {
  x: number;
  y: number;
  /** How much of the field can be seen, as a share of the picture. */
  seen: number;
}
const WAYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
export const isArrow = (key: string) => key in WAYS;

/** The next field in this direction. At the end of the picture it goes on at the other side, so every field can be reached. */
export function nextField(anchors: ReadonlyMap<number, Anchor>, from: number, key: string): number {
  const [dx, dy] = WAYS[key];
  const start = anchors.get(from);
  if (!start) return anchors.keys().next().value ?? from;
  let best = from;
  let least = Infinity;
  for (const [index, { x, y }] of anchors) {
    if (index === from) continue;
    const along = (x - start.x) * dx + (y - start.y) * dy;
    const beside = Math.abs((x - start.x) * dy) + Math.abs((y - start.y) * dx);
    if (along <= 0.5 || beside > along * 1.8) continue;
    const effort = along + beside * 1.6;
    if (effort < least) [best, least] = [index, effort];
  }
  if (best !== from) return best;
  // Lines of a book, for the way on. Down and up walk through columns instead.
  const isAcross = dx !== 0;
  const order = [...anchors].sort(([, a], [, b]) => (isAcross ? a.y - b.y || a.x - b.x : a.x - b.x || a.y - b.y)).map(([index]) => index);
  return order[(order.indexOf(from) + dx + dy + order.length) % order.length];
}

const GRID = 56;
/** Looks at many spots of the picture to find out where each field can be seen. The spot nearest to the middle of what is seen is its anchor. */
export function findAnchors(svg: SVGSVGElement, fieldAt: (x: number, y: number) => number | null): Map<number, Anchor> {
  const { left, top, width, height } = svg.getBoundingClientRect();
  const spots = new Map<number, [number, number][]>();
  for (let row = 0; row < GRID; row += 1) {
    for (let column = 0; column < GRID; column += 1) {
      const spot: [number, number] = [left + ((column + 0.5) / GRID) * width, top + ((row + 0.5) / GRID) * height];
      const index = fieldAt(...spot);
      if (index !== null) spots.set(index, [...(spots.get(index) ?? []), spot]);
    }
  }
  const matrix = svg.getScreenCTM()?.inverse();
  if (!matrix) return new Map();
  return new Map(
    [...spots].sort(([a], [b]) => a - b).map(([index, all]) => {
      const [mx, my] = [0, 1].map((i) => all.reduce((sum, spot) => sum + spot[i], 0) / all.length);
      const [x, y] = all.reduce((best, spot) => (Math.hypot(spot[0] - mx, spot[1] - my) < Math.hypot(best[0] - mx, best[1] - my) ? spot : best));
      const at = new DOMPoint(x, y).matrixTransform(matrix);
      return [index, { x: at.x, y: at.y, seen: all.length / GRID ** 2 }];
    }),
  );
}
