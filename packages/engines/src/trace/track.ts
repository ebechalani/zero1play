// The way of a pen, as points that lie at equal distances. Everything else is counted in them.

export interface Point {
  x: number;
  y: number;
}

/** One stroke of a sign. A dot has a single point. */
export interface Track {
  points: readonly Point[];
  /** The way between two points. */
  step: number;
  length: number;
}

/** So far apart are the points at most. A letter is a hundred high. */
const STEP = 1.5;
/** Pieces of one curve. */
const PIECES = 48;

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const between = (a: Point, b: Point, share: number): Point => ({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share });

const curve = (at: (share: number) => Point) => Array.from({ length: PIECES }, (_, i) => at((i + 1) / PIECES));

/** Part of an ellipse without a slant, from one point to another as in a drawing (SVG 1.1, appendix F.6). */
function arc(from: Point, to: Point, [width, height, isLarge, isClockwise]: number[]): Point[] {
  const [half, middle] = [{ x: (from.x - to.x) / 2, y: (from.y - to.y) / 2 }, between(from, to, 0.5)];
  const grow = Math.max(1, Math.hypot(half.x / width, half.y / height));
  const [rx, ry] = [width * grow, height * grow];
  const [u, v] = [half.x / rx, half.y / ry];
  const off = Math.sqrt(Math.max(0, 1 / (u * u + v * v) - 1)) * (isLarge === isClockwise ? -1 : 1);
  const center = { x: middle.x + off * rx * v, y: middle.y - off * ry * u };
  const angle = (point: Point) => Math.atan2((point.y - center.y) / ry, (point.x - center.x) / rx);
  const start = angle(from);
  let turn = angle(to) - start;
  if (isClockwise && turn < 0) turn += 2 * Math.PI;
  if (!isClockwise && turn > 0) turn -= 2 * Math.PI;
  return curve((share) => ({ x: center.x + rx * Math.cos(start + turn * share), y: center.y + ry * Math.sin(start + turn * share) }));
}

/** Reads the few commands with which strokes are written: M, L, C and A (width, height, large, clockwise, x, y). */
function read(path: string): Point[] {
  const points: Point[] = [];
  for (const [, command, rest] of path.matchAll(/([MLCA])([^MLCA]*)/g)) {
    const numbers = rest.trim().split(/[\s,]+/).map(Number);
    const from = points.at(-1)!;
    if (command === 'M' || command === 'L') points.push({ x: numbers[0], y: numbers[1] });
    if (command === 'A') points.push(...arc(from, { x: numbers[4], y: numbers[5] }, numbers));
    if (command === 'C') {
      const [a, b, c] = [0, 2, 4].map((i): Point => ({ x: numbers[i], y: numbers[i + 1] }));
      points.push(...curve((t) => between(between(between(from, a, t), between(a, b, t), t), between(between(a, b, t), between(b, c, t), t), t)));
    }
  }
  return points;
}

/** Points at equal distances along a line. */
export function evenly(line: readonly Point[], wish = STEP): Track {
  const length = line.reduce((sum, point, i) => sum + (i > 0 ? distance(line[i - 1], point) : 0), 0);
  if (length < 0.01) return { points: [line[0]], step: 0, length: 0 };
  const count = Math.max(2, Math.ceil(length / wish));
  const step = length / count;
  const points: Point[] = [line[0]];
  let walked = 0;
  for (let i = 1; i < line.length; i++) {
    const part = distance(line[i - 1], line[i]);
    while (points.length < count && points.length * step <= walked + part) points.push(between(line[i - 1], line[i], (points.length * step - walked) / part));
    walked += part;
  }
  points.push(line.at(-1)!);
  return { points, step, length };
}

/** So much of a corner is cut away at most. */
const ROUND = 4;
/** A quick finger is seen only now and then. Its line gets round corners, as if it had been seen all the time. */
export function softened(line: readonly Point[], times = 2): readonly Point[] {
  if (times === 0 || line.length < 3) return line;
  const cut = line.slice(1).flatMap((to, i) => {
    const from = line[i];
    const share = Math.min(0.25, ROUND / (distance(from, to) || 1));
    return [between(from, to, share), between(from, to, 1 - share)];
  });
  return softened([line[0], ...cut.slice(1, -1), line.at(-1)!], times - 1);
}

export const isDot = (track: Track) => track.length === 0;

/** A stroke as it is written in the lists. `place` moves its points, for example onto a wider screen. */
export function trackOf(path: string, place: (point: Point) => Point = (point) => point): Track {
  return evenly(read(path).map(place));
}

/** The place after so many steps, also between two points. */
export function pointAt({ points }: Track, at: number): Point {
  const before = Math.min(points.length - 1, Math.max(0, Math.floor(at)));
  return between(points[before], points[Math.min(points.length - 1, before + 1)], Math.max(0, at - before));
}

/** Where the stroke leads to at this place, in degrees. Zero is to the right, ninety is down. */
export function directionAt(track: Track, at: number): number {
  const ahead = Math.max(1, Math.round(4 / track.step));
  const [from, to] = [pointAt(track, Math.min(at, track.points.length - 1 - ahead)), pointAt(track, Math.min(at, track.points.length - 1 - ahead) + ahead)];
  return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
}

const round = (value: number) => Math.round(value * 100) / 100;
/** The points as the `d` of a drawing. A dot becomes a line without length, which round ends make visible. */
export const drawn = (points: readonly Point[]) => `M${points.map(({ x, y }) => `${round(x)} ${round(y)}`).join('L')}${points.length === 1 ? 'h0.01' : ''}`;

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The room that points need. */
export function boxOf(points: readonly Point[]): Box {
  const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}
