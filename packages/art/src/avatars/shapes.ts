/**
 * Drawing tools for the portraits and for the things they wear: smooth outlines through
 * points, limbs that follow a spine, and volumes whose core shade is given in pixels, so
 * that the big and the small parts of one character match.
 * They follow the rules of the animals in the content library, so both look like one family.
 */
import { INK, mix, pathBox, RAMPS, type Art, type Paint, type Ramp } from '../kit.ts';

/** A point of an outline. The third value says how round the curve is there: 1 is smooth, 0 is a sharp corner. */
export type Point = [x: number, y: number, round?: number];
/** A joint of a limb: where it is, and half of the thickness there. */
export type Joint = [x: number, y: number, half: number];
type Vec = [x: number, y: number];

const fix = (value: number) => Math.round(value * 10) / 10;
const pair = (x: number, y: number) => `${fix(x)} ${fix(y)}`;
const unit = (x: number, y: number): Vec => {
  const length = Math.hypot(x, y) || 1;
  return [x / length, y / length];
};
const rampFor = (paint: Paint): Ramp => (typeof paint === 'string' ? RAMPS[paint] : paint);

/* ---------- outlines ---------- */

/** Where a smooth curve through the points is heading at each of them. */
function headings(points: readonly (Point | Joint)[], closed: boolean): Vec[] {
  const last = points.length - 1;
  const at = (i: number) => (closed ? points[(i + last + 1) % (last + 1)] : points[Math.min(last, Math.max(0, i))]);
  const found = points.map(([x, y], i): Vec => {
    const [ax, ay] = at(i - 1);
    const [bx, by] = at(i + 1);
    const [before, after] = [Math.hypot(x - ax, y - ay), Math.hypot(bx - x, by - y)];
    const [u, v] = [unit(x - ax, y - ay), unit(bx - x, by - y)];
    return unit(u[0] * after + v[0] * before, u[1] * after + v[1] * before);
  });
  if (closed) return found;
  // An open end leaves as if its curve were part of a circle.
  for (const [end, next] of [[0, 1], [last, last - 1]]) {
    const low = Math.min(end, next);
    const [cx, cy] = unit(points[low + 1][0] - points[low][0], points[low + 1][1] - points[low][1]);
    const along = found[next][0] * cx + found[next][1] * cy;
    found[end] = last === 1 ? [cx, cy] : [2 * along * cx - found[next][0], 2 * along * cy - found[next][1]];
  }
  return found;
}

/** Length of a curve handle. With this rule, four points on a circle give a perfect circle. */
const handle = (chord: number, heading: Vec, along: Vec) => (chord * 2) / (3 * (1 + Math.max(0, heading[0] * along[0] + heading[1] * along[1])));

/** With `whole`, everything lies on whole numbers. That is exact enough for big shapes, and it keeps the drawing small. */
function curves(points: Point[], closed: boolean, whole = false): string {
  const heads = headings(points, closed);
  let d = '';
  for (let i = 0; i < (closed ? points.length : points.length - 1); i++) {
    const j = (i + 1) % points.length;
    const [p, q, from, to] = [points[i], points[j], heads[i], heads[j]];
    const chord = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const along = unit(q[0] - p[0], q[1] - p[1]);
    const [out, into] = [handle(chord, from, along) * (p[2] ?? 1), handle(chord, to, along) * (q[2] ?? 1)];
    const near = whole || chord > 40 ? Math.round : (v: number) => v;
    d += `C${pair(near(p[0] + from[0] * out), near(p[1] + from[1] * out))} ${pair(near(q[0] - to[0] * into), near(q[1] - to[1] * into))} ${pair(q[0], q[1])}`;
  }
  return d;
}

/** A closed outline through points. */
export const outline = (points: Point[]) => `M${pair(points[0][0], points[0][1])}${curves(points, true)}Z`;

/** An open line through points, for mouths, folds and creases. */
export const trace = (points: Point[]) => `M${pair(points[0][0], points[0][1])}${curves(points, false)}`;

/** An outline that is the same on both sides of an upright axis. Give the right half, from top to bottom. */
export const twin = (half: Point[], axis = 0) =>
  outline([...half, ...half.filter(([x]) => x !== axis).reverse().map(([x, y, round]): Point => (round === undefined ? [axis * 2 - x, y] : [axis * 2 - x, y, round]))]);

/** An ellipse, turned if needed, in the same notation as the other outlines. */
export function oval(cx: number, cy: number, rx: number, ry: number, turn = 0): string {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  const at = (x: number, y: number) => pair(cx + x * rx * c - y * ry * s, cy + x * rx * s + y * ry * c);
  const k = 0.5523;
  return `M${at(-1, 0)}C${at(-1, -k)} ${at(-k, -1)} ${at(0, -1)}C${at(k, -1)} ${at(1, -k)} ${at(1, 0)}C${at(1, k)} ${at(k, 1)} ${at(0, 1)}C${at(-k, 1)} ${at(-1, k)} ${at(-1, 0)}Z`;
}

/** Position, direction and half thickness somewhere on a spine. `t` counts joints: 1.5 is halfway from the second to the third. */
export function follow(spine: Joint[], t: number) {
  const heads = headings(spine, false);
  const i = Math.min(spine.length - 2, Math.max(0, Math.floor(t)));
  const [p, q] = [spine[i], spine[i + 1]];
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const along = unit(q[0] - p[0], q[1] - p[1]);
  const [ra, rb] = [handle(length, heads[i], along), handle(length, heads[i + 1], along)];
  const [b, c]: Vec[] = [[p[0] + heads[i][0] * ra, p[1] + heads[i][1] * ra], [q[0] - heads[i + 1][0] * rb, q[1] - heads[i + 1][1] * rb]];
  const slope = (n: number) => (spine[n + 1][2] - spine[n][2]) / (Math.hypot(spine[n + 1][0] - spine[n][0], spine[n + 1][1] - spine[n][1]) || 1);
  const grow = (n: number) => {
    if (n === 0) return slope(0);
    if (n === spine.length - 1) return slope(n - 1);
    return slope(n - 1) * slope(n) <= 0 ? 0 : (slope(n - 1) + slope(n)) / 2;
  };
  const s = t - i;
  const u = 1 - s;
  const [dx, dy] = unit(
    u * u * (b[0] - p[0]) + 2 * u * s * (c[0] - b[0]) + s * s * (q[0] - c[0]),
    u * u * (b[1] - p[1]) + 2 * u * s * (c[1] - b[1]) + s * s * (q[1] - c[1]),
  );
  return {
    x: u ** 3 * p[0] + 3 * u * u * s * b[0] + 3 * u * s * s * c[0] + s ** 3 * q[0],
    y: u ** 3 * p[1] + 3 * u * u * s * b[1] + 3 * u * s * s * c[1] + s ** 3 * q[1],
    dx,
    dy,
    half: (2 * s ** 3 - 3 * s * s + 1) * p[2] + (s ** 3 - 2 * s * s + s) * length * grow(i) + (3 * s * s - 2 * s ** 3) * q[2] + (s ** 3 - s * s) * length * grow(i + 1),
  };
}

/** The two sides of a limb between two places on its spine. */
function sides(spine: Joint[], from = 0, to = spine.length - 1, wider = 1): [Point[], Point[]] {
  const heads = headings(spine, false);
  const stops = [from];
  for (let i = Math.floor(from); i < to; i++) {
    const turn = Math.acos(Math.min(1, Math.max(-1, heads[i][0] * heads[i + 1][0] + heads[i][1] * heads[i + 1][1]))) * (180 / Math.PI);
    const parts = Math.max(1, Math.ceil(turn / 34));
    for (let k = 1; k <= parts; k++) if (i + k / parts > from && i + k / parts < to) stops.push(i + k / parts);
  }
  const at = [...stops, to].map((t) => follow(spine, t));
  return [
    at.map(({ x, y, dx, dy, half }): Point => [x + dy * half * wider, y - dx * half * wider]),
    at.map(({ x, y, dx, dy, half }): Point => [x - dy * half * wider, y + dx * half * wider]),
  ];
}

/** Thick limbs need no parts of a pixel. */
const thick = (spine: Joint[]) => Math.max(...spine.map(([, , half]) => half)) > 12;

/** A body part that follows a curved spine and changes its thickness: horns, arms, locks of hair, stripes. A half of 0 makes a point. */
export function limb(spine: Joint[]): string {
  const whole = thick(spine);
  const near = whole ? Math.round : (v: number) => v;
  const [left, right] = sides(spine).map((side) => side.map(([x, y]): Point => [near(x), near(y)]));
  const cap = (from: Point, to: Point, dx: number, dy: number, half: number) => {
    if (half < 0.5) return `L${pair(to[0], to[1])}`;
    const at = (x: number, y: number) => pair(near(x), near(y));
    const [mx, my] = [(from[0] + to[0]) / 2 + dx * half, (from[1] + to[1]) / 2 + dy * half];
    const [sx, sy, k] = [(to[0] - from[0]) * 0.276, (to[1] - from[1]) * 0.276, half * 0.5523];
    return `C${at(from[0] + dx * k, from[1] + dy * k)} ${at(mx - sx, my - sy)} ${at(mx, my)}C${at(mx + sx, my + sy)} ${at(to[0] + dx * k, to[1] + dy * k)} ${pair(to[0], to[1])}`;
  };
  const [start, end] = [follow(spine, 0), follow(spine, spine.length - 1)];
  right.reverse();
  return `M${pair(left[0][0], left[0][1])}${curves(left, false, whole)}${cap(left[left.length - 1], right[0], end.dx, end.dy, end.half)}${curves(right, false, whole)}${cap(right[right.length - 1], left[0], -start.dx, -start.dy, start.half)}Z`;
}

/** Bands around a limb, each from one place on its spine to another. `bulge` curves their edges, so that the limb looks round. */
export function bands(spine: Joint[], spans: [from: number, to: number][], bulge = 0.35, wider = 1.08): string {
  const whole = thick(spine);
  const near = whole ? Math.round : (v: number) => v;
  return spans
    .map(([from, to]) => {
      const [left, right] = sides(spine, from, to, wider).map((side) => side.map(([x, y]): Point => [near(x), near(y)]));
      const edge = (t: number, [x, y]: Point) => {
        const { dx, dy, half, x: cx, y: cy } = follow(spine, t);
        return `Q${pair(near(cx + dx * half * 2 * bulge), near(cy + dy * half * 2 * bulge))} ${pair(x, y)}`;
      };
      right.reverse();
      return `M${pair(left[0][0], left[0][1])}${curves(left, false, whole)}${edge(to, right[0])}${curves(right, false, whole)}${edge(from, left[0])}Z`;
    })
    .join('');
}

/** A ring of soft locks around a centre: a mane, or the fluffy edge of an ear. `reach` may change the radius by direction. */
export function locks(cx: number, cy: number, rx: number, ry: number, count: number, depth: number, { turn = 0, lean = 0, soft = 0.9, reach = () => 1 }: { turn?: number; lean?: number; soft?: number; reach?: (angle: number) => number } = {}): string {
  return outline(
    Array.from({ length: count * 2 }, (_, i): Point => {
      const tip = i % 2 === 0;
      const angle = (-90 + turn + (i * 180) / count) * (Math.PI / 180);
      const r = (tip ? 1 : 1 - depth) * reach(angle);
      const at = angle + (tip ? lean * Math.cos(angle) : 0);
      return [Math.round(cx + Math.cos(at) * rx * r), Math.round(cy + Math.sin(at) * ry * r), tip ? soft : 0.15];
    }),
  );
}

/** A woolly outline: round bumps along an oval. */
export function fluff(cx: number, cy: number, rx: number, ry: number, bumps: number, turn = 0, puff = 0.62): string {
  const at = (i: number) => {
    const t = ((i / bumps) * 360 + turn) * (Math.PI / 180);
    return [Math.round(cx + rx * Math.cos(t)), Math.round(cy + ry * Math.sin(t))];
  };
  let d = `M${at(0).join(' ')}`;
  for (let i = 1; i <= bumps; i++) {
    const [px, py] = at(i - 1);
    const [x, y] = at(i);
    const r = Math.round(Math.hypot(x - px, y - py) * puff);
    d += `A${r} ${r} 0 0 1 ${x} ${y}`;
  }
  return `${d}Z`;
}

/** The same path on the other side of an upright axis. Works on the outlines made here, which only hold absolute pairs. */
export const flip = (d: string, axis = 0) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => pair(axis * 2 - Number(x), Number(y)));

/** Both sides of the axis, for ears, horns and arms. */
export const BOTH = [(d: string) => d, (d: string) => flip(d)] as const;

/* ---------- volume ---------- */

/** Where a path is stored in the drawing, and how to turn it before use. */
interface Stored {
  id: string;
  turn: string;
}
const shapes = new WeakMap<Art, Map<string, Stored>>();

/**
 * Writes a path into the drawing once, because every volume needs its outline several times.
 * A path whose mirror image is already there is taken from that one.
 */
function shared(a: Art, d: string): Stored {
  let known = shapes.get(a);
  if (!known) shapes.set(a, (known = new Map()));
  let found = known.get(d);
  if (!found) {
    const other = known.get(flip(d));
    found = other?.turn === '' ? { id: other.id, turn: 'scale(-1 1)' } : { id: a.def((key) => `<path id="${key}" d="${d}"/>`), turn: '' };
    known.set(d, found);
  }
  return found;
}

/** Fills or strokes a shared path. `look` holds its attributes. */
export function stamp(a: Art, d: string, look: string, dx = 0, dy = 0) {
  const { id, turn } = shared(a, d);
  const moves = [dx || dy ? `translate(${fix(dx)} ${fix(dy)})` : '', turn].filter(Boolean).join(' ');
  a.raw(`<use href="#${id}" ${look}${moves ? ` transform="${moves}"` : ''}/>`);
}

/** A flat marking that is there on both sides, such as the inside of an ear. */
export const mark = (a: Art, d: string, color: string, opacity = 1) => stamp(a, d, `fill="${color}"${opacity === 1 ? '' : ` opacity="${opacity}"`}`);
/** A line that is there on both sides. */
export const crease = (a: Art, d: string, color: string, width: number, opacity = 1) =>
  stamp(a, d, `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${opacity === 1 ? '' : ` opacity="${opacity}"`}`);

/** Draws a thing around (0, 0) once and repeats it at other places. */
export function repeat(a: Art, places: Vec[], content: () => void) {
  const id = a.def(() => '');
  places.forEach(([x, y], i) => {
    if (i > 0) {
      a.raw(`<use href="#${id}" x="${x}" y="${y}"/>`);
      return;
    }
    a.raw(`<g transform="translate(${x} ${y})"><g id="${id}">`);
    content();
    a.raw('</g></g>');
  });
}

/** Draws only inside a shape. */
export function within(a: Art, d: string, content: () => void) {
  const { id: shape, turn } = shared(a, d);
  const id = a.def((key) => `<clipPath id="${key}"><use href="#${shape}"${turn ? ` transform="${turn}"` : ''}/></clipPath>`);
  a.raw(`<g clip-path="url(#${id})">`);
  content();
  a.raw('</g>');
}

/** The three steps of a volume: core shade, half shade, lit side. The caller clips them to the shape. */
function steps(a: Art, d: string, paint: Paint, px: number) {
  const r = rampFor(paint);
  if (px > 0) {
    const { x, y, w, h } = pathBox(d);
    a.raw(`<rect x="${Math.floor(x - 9)}" y="${Math.floor(y - 9)}" width="${Math.ceil(w + 18)}" height="${Math.ceil(h + 18)}" fill="${r.deep}"/>`);
  }
  if (px > 4) stamp(a, d, `fill="${mix(r.deep, r.base, 0.55)}"`, -px * 0.55, -px * 0.63);
  stamp(a, d, `fill="${a.volume(r)}"`, -px, -px * 1.15);
}

/** A volume like the kit's `solid`, with a core shade that is `px` wide. `marks` lie on it and are clipped to it. */
export function form(a: Art, d: string, paint: Paint, px: number, marks?: () => void) {
  within(a, d, () => {
    steps(a, d, paint, px);
    marks?.();
  });
}

/** Fur of another colour on a form. It takes the light and the shade of the whole form. Use it among the marks. */
export const coat = (a: Art, d: string, area: string, paint: Paint, px: number) => a.clip(area, () => steps(a, d, paint, px));

/** The shadow that a shape throws on what lies behind it. Use it among the marks of that form. */
export function cast(a: Art, shape: string, color: string, { dx = 6, dy = 18, opacity = 0.5 } = {}) {
  a.raw(`<g fill="${color}" opacity="${opacity}">`);
  for (const reach of [0.5, 1]) stamp(a, shape, '', dx * reach, dy * reach);
  a.raw('</g>');
}

/** The same fur on the side turned away from us. */
export function far(paint: Paint, amount = 0.6): Ramp {
  const r = rampFor(paint);
  return { light: mix(r.base, r.deep, amount * 0.5), base: mix(r.base, r.deep, amount), deep: mix(r.deep, r.shade, amount * 0.6), shade: r.shade };
}

/* ---------- faces ---------- */

/**
 * The nose of a cat or a lion with the two curls of the mouth below it. With `open`, the
 * mouth laughs: the number is its depth, and `inside` may add teeth.
 */
export function snout(a: Art, x: number, y: number, width: number, color: string, { curl = 1, open = 0, inside }: { curl?: number; open?: number; inside?: (top: number) => void } = {}) {
  const w = width / 2;
  const [s, m] = [w * 1.5 * curl, y + w * 0.7];
  const side = (k: number) => `M${pair(x, m)}C${pair(x + k * s * 0.06, m + s * 0.74)} ${pair(x + k * s * 0.8, m + s * 0.82)} ${pair(x + k * s, m + s * 0.42)}`;
  if (open) {
    const [e, low] = [s * 0.8, m + s * 0.6];
    const d = `M${pair(x - e, low)}C${pair(x - s * 0.5, m + s * 0.8)} ${pair(x - s * 0.06, m + s * 0.6)} ${pair(x, m)}C${pair(x + s * 0.06, m + s * 0.6)} ${pair(x + s * 0.5, m + s * 0.8)} ${pair(x + e, low)}C${pair(x + e * 0.9, low + open * 1.3)} ${pair(x - e * 0.9, low + open * 1.3)} ${pair(x - e, low)}Z`;
    within(a, d, () => {
      stamp(a, d, 'fill="#8E1F4C"');
      a.dot(x, low + open * 0.98, e * 0.6, open * 0.42, '#FF8FA3');
      inside?.(m + s * 0.42);
    });
  }
  a.line(side(-1) + side(1), INK, Math.max(4.5, w * 0.28));
  a.flat(outline([[x - w, y - w * 0.3, 0.6], [x, y - w * 0.62], [x + w, y - w * 0.3, 0.6], [x + w * 0.62, y + w * 0.42], [x, y + w * 0.78, 0.7], [x - w * 0.62, y + w * 0.42]]), color);
  a.shine(x - w * 0.34, y - w * 0.22, w * 0.26, w * 0.13, -14, 0.65);
}

/** An open, laughing mouth with a tongue. (x, y) is the middle of the upper lip. */
export function laugh(a: Art, x: number, y: number, width: number, depth: number) {
  const w = width / 2;
  const d = `M${pair(x - w, y)}Q${pair(x, y + depth * 0.2)} ${pair(x + w, y)}C${pair(x + w, y + depth * 1.25)} ${pair(x - w, y + depth * 1.25)} ${pair(x - w, y)}Z`;
  within(a, d, () => {
    stamp(a, d, 'fill="#8E1F4C"');
    a.dot(x, y + depth * 0.98, w * 0.62, depth * 0.42, '#FF8FA3');
  });
}
