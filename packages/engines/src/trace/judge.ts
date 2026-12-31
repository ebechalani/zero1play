// Looks at a sign that was written freely, as a kind teacher would: is everything there, and
// nothing else? How big it is, where it stands and in which order it was written does not matter.
import { boxOf, distance, evenly, isDot, type Point, type Track } from './track.ts';

export type Ink = readonly (readonly Point[])[];

/** A line of the child may lie so far from the model, as a share of its size. */
const NEAR = 0.125;
/** Lines that cross are no match, however close they are. This is the cosine of the angle between them. */
const SAME_WAY = 0.6;
/** Dots may land further away. Signs are a hundred high. */
const NEAR_DOT = 19;
/** So much of the sign has to be there, so much of every stroke, and so little may be too much. */
const WHOLE = 0.9;
const EACH = 0.62;
const EXTRA = 0.11;
/** The longest dot that a hand draws. */
const BLOB = 26;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const lengthOf = (line: readonly Point[]) => line.reduce((sum, point, i) => sum + (i > 0 ? distance(line[i - 1], point) : 0), 0);
const share = <T>(items: readonly T[], isRight: (item: T) => boolean) => items.filter(isRight).length / Math.max(1, items.length);

/** Puts the written sign onto the model: same middle, and nearly the same size. */
function placed(ink: Ink, model: readonly Point[]): Point[][] {
  const [have, want] = [boxOf(ink.flat()), boxOf(model)];
  const long = Math.max(want.width, want.height, 1) / Math.max(have.width, have.height, 1);
  const size = clamp(long, 0.35, 3);
  /** Narrow signs, such as a stick, have no width that could be compared. */
  const scale = (has: number, needs: number) => (needs < 25 || has < 1 ? size : clamp(needs / has, size * 0.8, size * 1.25));
  const [sx, sy] = [scale(have.width, want.width), scale(have.height, want.height)];
  const [cx, cy] = [have.left + have.width / 2, have.top + have.height / 2];
  const [mx, my] = [want.left + want.width / 2, want.top + want.height / 2];
  return ink.map((line) => line.map(({ x, y }) => ({ x: mx + (x - cx) * sx, y: my + (y - cy) * sy })));
}

/** A place on a line, and where the line leads there. */
interface Arrow extends Point {
  dx: number;
  dy: number;
}
const arrows = ({ points }: Track): Arrow[] =>
  points.map((point, i) => {
    const [before, after] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const way = distance(before, after) || 1;
    return { ...point, dx: (after.x - before.x) / way, dy: (after.y - before.y) / way };
  });
/** In corners a hand turns earlier or later, so what is really close fits in any case. */
const fits = (one: Arrow, other: Arrow, near: number) => {
  // Most of them are far away, and this happens many thousand times.
  if (Math.abs(one.x - other.x) > near || Math.abs(one.y - other.y) > near) return false;
  const away = distance(one, other);
  return away <= near * 0.4 || (away <= near && Math.abs(one.dx * other.dx + one.dy * other.dy) >= SAME_WAY);
};

/** How well the written sign fits this one: 1 is perfect, and null means that something is missing or too much. */
function fitOf(ink: Ink, tracks: readonly Track[]): number | null {
  const lines = ink.filter((line) => line.length > 0);
  if (lines.length === 0) return null;
  const model = tracks.flatMap(({ points }) => points);
  // The Arabic zero is nothing but a dot.
  if (tracks.every(isDot)) return lines.length === 1 && lengthOf(lines[0]) < BLOB * 2 ? 1 : null;

  const hand = placed(lines, model).map((line) => evenly(line, 3));
  const strokes = tracks.filter((track) => !isDot(track));
  const dots = tracks.filter(isDot).map(({ points }) => points[0]);
  const blobs = hand.filter(({ length }) => length <= BLOB).map(({ points }) => points[Math.floor(points.length / 2)]);
  if (blobs.length < dots.length || !dots.every((dot) => blobs.some((blob) => distance(blob, dot) <= NEAR_DOT))) return null;
  // One dot more is another letter. Only one that lies on a stroke goes unnoticed.
  const isOnStroke = (blob: Point) => strokes.some(({ points }) => points.some((point) => distance(point, blob) <= 8));
  if (blobs.filter((blob) => !isOnStroke(blob)).length > dots.length) return null;

  // Whoever paints the whole paper has painted the sign as well.
  const [needed, used] = [strokes, hand].map((all) => all.reduce((sum, { length }) => sum + length, 0));
  if (used > 2.1 * needed + 60) return null;

  const box = boxOf(model);
  const near = clamp(Math.max(box.width, box.height) * NEAR, 7, 12);
  const [wanted, written] = [strokes.map(({ points }) => evenly(points, 3)), hand].map((all) => all.map(arrows));
  const [sign, all] = [wanted.flat(), written.flat()];
  const isThere = (arrow: Arrow) => all.some((other) => fits(arrow, other, near));
  const whole = share(sign, isThere);
  if (whole < WHOLE || wanted.some((stroke) => share(stroke, isThere) < EACH)) return null;
  const isExtra = (arrow: Arrow) => !sign.some((other) => fits(arrow, other, near * 1.2)) && !dots.some((dot) => distance(dot, arrow) <= NEAR_DOT + BLOB / 2);
  const extra = share(all, isExtra);
  return extra <= EXTRA ? whole - extra : null;
}

/** A sign that fits so much better than the wanted one is what the child wrote. */
const BETTER = 0.05;

/** Whether this is the sign. `others` are those that it could be mixed up with. */
export function isWritten(ink: Ink, tracks: readonly Track[], others: readonly (readonly Track[])[] = []): boolean {
  const fit = fitOf(ink, tracks);
  return fit !== null && !others.some((other) => (fitOf(ink, other) ?? 0) > fit + BETTER);
}
