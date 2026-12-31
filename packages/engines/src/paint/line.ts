// From the jumps of a finger to a smooth line. Pure numbers, so a test can draw without a screen.
export interface Point {
  x: number;
  y: number;
}

const between = (a: Point, b: Point, share: number): Point => ({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share });
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export interface Smoother {
  /** The next points of the line. No two neighbours are further apart than the step. */
  add(point: Point): Point[];
  /** The last piece, up to where the finger was lifted. */
  end(): Point[];
}

/**
 * Round curves through the middles between the places a finger was seen at. A fast finger is seen
 * only every few centimetres, and straight pieces would look like a broken stick.
 */
export function createSmoother(step: number): Smoother {
  let corner: Point | null = null;
  let last: Point | null = null;

  /** Along a curve that starts where the line is, bends at `by` and ends at `to`. */
  function curve(by: Point, to: Point): Point[] {
    const from = last!;
    // Such a curve runs at most twice as fast as the longer one of its two sides.
    const pieces = Math.max(1, Math.ceil((2 * Math.max(distance(from, by), distance(by, to))) / step));
    last = to;
    return Array.from({ length: pieces }, (_, i) => {
      const at = (i + 1) / pieces;
      return between(between(from, by, at), between(by, to, at), at);
    });
  }

  return {
    add(point) {
      if (!corner) {
        corner = last = point;
        return [point];
      }
      if (distance(corner, point) < 0.5) return [];
      const line = curve(corner, between(corner, point, 0.5));
      corner = point;
      return line;
    },
    end() {
      return corner && last && distance(corner, last) >= 0.5 ? curve(corner, corner) : [];
    },
  };
}

/** The last part of a line, at least so long. */
export function tailOf(line: Point[], length: number): Point[] {
  let start = line.length - 1;
  for (let sum = 0; start > 0 && sum < length; start--) sum += distance(line[start], line[start - 1]);
  return start > 0 ? line.slice(start) : line;
}
