// The line of a picture. It runs through all its dots: softly bent, and with a corner where one was marked.
export interface Dot {
  x: number;
  y: number;
  /** The line has a corner here. Everywhere else it is round. */
  corner: boolean;
}
type Point = Pick<Dot, 'x' | 'y'>;
/** From one dot to the next: where it starts, two handles, and where it ends. */
export type Curve = readonly [Point, Point, Point, Point];

/** "20,30! 80,30 50,90": dots in their order, with `!` behind corners. */
export const readDots = (dots: string): Dot[] =>
  dots.trim().split(/\s+/).map((dot) => {
    const [x, y] = dot.replace('!', '').split(',').map(Number);
    return { x, y, corner: dot.endsWith('!') };
  });

const mix = (a: Point, b: Point, share: number): Point => ({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share });
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** The way the line takes through a round dot. Through three dots of a circle it is exactly that of the circle. */
function direction(before: Point, at: Point, after: Point): Point {
  const [near, far] = [distance(before, at), distance(at, after)];
  const x = ((at.x - before.x) / near) * far + ((after.x - at.x) / far) * near;
  const y = ((at.y - before.y) / near) * far + ((after.y - at.y) / far) * near;
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}

/** One curve per dot. The last one leads back to the first dot. */
export function curvesOf(dots: readonly Dot[]): Curve[] {
  const at = (i: number) => dots[(i + dots.length) % dots.length];
  const ways = dots.map((dot, i) => (dot.corner ? null : direction(at(i - 1), dot, at(i + 1))));
  return dots.map((from, i) => {
    const to = at(i + 1);
    const [leave, arrive] = [ways[i], ways[(i + 1) % dots.length]];
    const reach = distance(from, to) * 0.36;
    let first = leave && { x: from.x + leave.x * reach, y: from.y + leave.y * reach };
    let second = arrive && { x: to.x - arrive.x * reach, y: to.y - arrive.y * reach };
    first ??= mix(from, second ?? to, 0.4);
    second ??= mix(to, first, 0.4);
    return [from, first, second, to];
  });
}

/** The part of a curve between two shares of it. */
function part([a, b, c, d]: Curve, from: number, to: number): Curve {
  const cut = (curve: Curve, t: number, first: boolean): Curve => {
    const [p, q, r] = [mix(curve[0], curve[1], t), mix(curve[1], curve[2], t), mix(curve[2], curve[3], t)];
    const [s, u] = [mix(p, q, t), mix(q, r, t)];
    const middle = mix(s, u, t);
    return first ? [curve[0], p, s, middle] : [middle, u, r, curve[3]];
  };
  const head = cut([a, b, c, d], to, true);
  return cut(head, from / to, false);
}

export function pointOn([a, b, c, d]: Curve, t: number): Point {
  const s = 1 - t;
  const [p, q, r, u] = [s ** 3, 3 * s * s * t, 3 * s * t * t, t ** 3];
  return { x: a.x * p + b.x * q + c.x * r + d.x * u, y: a.y * p + b.y * q + c.y * r + d.y * u };
}

const n = (value: number) => Math.round(value * 10) / 10;
const p = ({ x, y }: Point) => `${n(x)} ${n(y)}`;
export const curvePath = ([a, b, c, d]: Curve) => `M${p(a)}C${p(b)} ${p(c)} ${p(d)}`;

/** The closed line for the finished picture, with corners as soft as those of a toy. */
export function outlineOf(dots: readonly Dot[], softness = 16): string {
  const curves = curvesOf(dots);
  const shares = curves.map((curve) => Math.min(0.42, softness / distance(curve[0], curve[3])));
  let path = '';
  dots.forEach((dot, i) => {
    const next = (i + 1) % dots.length;
    const [start, first, second, end] = part(curves[i], dot.corner ? shares[i] : 0, dots[next].corner ? 1 - shares[i] : 1);
    path += `${i === 0 ? 'M' : 'L'}${p(start)}C${p(first)} ${p(second)} ${p(end)}`;
    if (dots[next].corner) {
      const [after] = part(curves[next], shares[next], 1);
      path += `Q${p(dots[next])} ${p(after)}`;
    }
  });
  return `${path}Z`;
}
