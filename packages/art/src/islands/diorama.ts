/**
 * Tools for the little worlds of the map: one camera that looks slightly down,
 * thick island bases, and solid letters, digits and buildings with real depth.
 *
 * Everything on an island shares these rules, so twelve islands look like one set:
 * a circle on the ground is `TILT` times as high as it is wide, buildings are
 * turned a little so that their shaded right side shows, and the sun is upper left.
 */
import { ellipse, mix, polygon, RAMPS, type Art, type Paint, type Ramp } from '../kit.ts';

export type Pt = [number, number];

/** How flat a circle on the ground looks. */
export const TILT = 0.36;

const f = (v: number) => String(Math.round(v * 10) / 10);
export const rampFor = (paint: Paint): Ramp => (typeof paint === 'string' ? RAMPS[paint] : paint);

/** The same paint one step towards its highlight: the colour of a surface that faces the sky. */
export function lit(paint: Paint, amount = 0.4): Ramp {
  const r = rampFor(paint);
  return { light: mix(r.light, '#FFFFFF', amount * 0.6), base: mix(r.base, r.light, amount), deep: mix(r.deep, r.base, amount), shade: r.deep };
}

/** The same paint one step towards its shade: the colour of a surface that faces away from the sun. */
function dim(paint: Paint, amount = 0.5): Ramp {
  const r = rampFor(paint);
  return { light: mix(r.light, r.base, amount), base: mix(r.base, r.deep, amount), deep: mix(r.deep, r.shade, amount), shade: r.shade };
}

/* ---------- paths as points ---------- */

export const poly = (points: Pt[]) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;

/** Turns a path into points, one list for every subpath. */
export function flatten(d: string, step = 4.5): Pt[][] {
  const rings: Pt[][] = [];
  let ring: Pt[] = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let control: Pt | null = null;
  const curve = (at: (t: number) => Pt, length: number, least = 4) => {
    const count = Math.max(least, Math.min(60, Math.ceil(length / step)));
    for (let i = 1; i <= count; i++) ring.push(at(i / count));
  };
  const cubic = (a: Pt, b: Pt, c: Pt, e: Pt) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1]) + Math.hypot(e[0] - c[0], e[1] - c[1]);
    curve((t) => {
      const u = 1 - t;
      const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      return [a[0] * w[0] + b[0] * w[1] + c[0] * w[2] + e[0] * w[3], a[1] * w[0] + b[1] * w[1] + c[1] * w[2] + e[1] * w[3]];
    }, length);
  };
  for (const [, command, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const v = (rest.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) ?? []).map(Number);
    const kind = command.toUpperCase();
    const relative = command !== kind;
    if (kind === 'Z') {
      if (ring.length > 1) rings.push(ring);
      ring = [];
      x = startX;
      y = startY;
      continue;
    }
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7 }[kind] ?? 2;
    for (let i = 0; i + size <= v.length; i += size) {
      const p = v.slice(i, i + size);
      const ox = relative ? x : 0;
      const oy = relative ? y : 0;
      let next: Pt = [x, y];
      if (kind === 'M' && i === 0) {
        if (ring.length > 1) rings.push(ring);
        next = [p[0] + ox, p[1] + oy];
        ring = [next];
        [startX, startY] = next;
      } else if (kind === 'M' || kind === 'L') ring.push((next = [p[0] + ox, p[1] + oy]));
      else if (kind === 'H') ring.push((next = [p[0] + ox, y]));
      else if (kind === 'V') ring.push((next = [x, p[0] + oy]));
      else if (kind === 'C') {
        next = [p[4] + ox, p[5] + oy];
        control = [p[2] + ox, p[3] + oy];
        cubic([x, y], [p[0] + ox, p[1] + oy], control, next);
      } else if (kind === 'S') {
        const first: Pt = control ? [2 * x - control[0], 2 * y - control[1]] : [x, y];
        next = [p[2] + ox, p[3] + oy];
        control = [p[0] + ox, p[1] + oy];
        cubic([x, y], first, control, next);
      } else if (kind === 'Q') {
        const c: Pt = [p[0] + ox, p[1] + oy];
        next = [p[2] + ox, p[3] + oy];
        cubic([x, y], [x + ((c[0] - x) * 2) / 3, y + ((c[1] - y) * 2) / 3], [next[0] + ((c[0] - next[0]) * 2) / 3, next[1] + ((c[1] - next[1]) * 2) / 3], next);
      } else if (kind === 'A') {
        next = [p[5] + ox, p[6] + oy];
        const at = arc([x, y], p[0], p[1], p[2], p[3] !== 0, p[4] !== 0, next);
        if (at) curve(at.point, at.length, Math.ceil(at.turn / 0.4));
        else ring.push(next);
      }
      if (kind !== 'C' && kind !== 'S') control = null;
      [x, y] = next;
    }
  }
  if (ring.length > 1) rings.push(ring);
  return rings;
}

/** An SVG arc as a function of time. */
function arc(from: Pt, rx: number, ry: number, rotation: number, large: boolean, sweep: boolean, to: Pt) {
  if (!rx || !ry || (from[0] === to[0] && from[1] === to[1])) return null;
  const phi = (rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
  const dx = (from[0] - to[0]) / 2;
  const dy = (from[1] - to[1]) / 2;
  const px = cos * dx + sin * dy;
  const py = -sin * dx + cos * dy;
  const grow = Math.max(1, Math.sqrt((px * px) / (rx * rx) + (py * py) / (ry * ry)));
  const [a, b] = [rx * grow, ry * grow];
  const under = Math.max(0, (a * a * b * b - a * a * py * py - b * b * px * px) / (a * a * py * py + b * b * px * px));
  const k = (large === sweep ? -1 : 1) * Math.sqrt(under);
  const cxp = (k * a * py) / b;
  const cyp = (-k * b * px) / a;
  const cx = cos * cxp - sin * cyp + (from[0] + to[0]) / 2;
  const cy = sin * cxp + cos * cyp + (from[1] + to[1]) / 2;
  const start = Math.atan2((py - cyp) / b, (px - cxp) / a);
  let turn = Math.atan2((-py - cyp) / b, (-px - cxp) / a) - start;
  if (sweep && turn < 0) turn += Math.PI * 2;
  if (!sweep && turn > 0) turn -= Math.PI * 2;
  return {
    turn: Math.abs(turn),
    length: Math.abs(turn) * Math.max(a, b),
    point: (t: number): Pt => {
      const angle = start + turn * t;
      const [ex, ey] = [a * Math.cos(angle), b * Math.sin(angle)];
      return [cos * ex - sin * ey + cx, sin * ex + cos * ey + cy];
    },
  };
}

const area = (ring: Pt[]) => ring.reduce((sum, [x, y], i) => sum + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * y, 0) / 2;

/** Runs for every edge of every solid shape, so it looks only at edges that cross the height of the point. */
function inside(rings: Pt[][], x: number, y: number): boolean {
  let winding = 0;
  for (const ring of rings) {
    let ax = ring[ring.length - 1][0];
    let ay = ring[ring.length - 1][1];
    for (const point of ring) {
      const bx = point[0];
      const by = point[1];
      if (ay <= y !== by <= y) {
        const side = (bx - ax) * (y - ay) - (x - ax) * (by - ay);
        if (by > ay ? side > 0 : side < 0) winding += by > ay ? 1 : -1;
      }
      ax = bx;
      ay = by;
    }
  }
  return winding !== 0;
}

/**
 * The outline of a fat round brush stroke along one or more open paths. This is
 * how letters and digits become solid shapes. All strokes together are one shape.
 */
export function stroke(lines: string | string[], width: number, step = 5): string {
  const r = width / 2;
  let d = '';
  for (const line of typeof lines === 'string' ? [lines] : lines) {
    for (const raw of flatten(line, step)) {
      const points = raw.filter(([x, y], i) => i === 0 || Math.hypot(x - raw[i - 1][0], y - raw[i - 1][1]) > 0.3);
      if (points.length > 1) d += poly([...leftSide(points, r), ...leftSide([...points].reverse(), r)]);
    }
  }
  return d;
}

/** The left border of a stroke, with a round cap at the end. */
function leftSide(points: Pt[], r: number): Pt[] {
  const border: Pt[] = [];
  const quarter = Math.PI / 2;
  /* Big round ends need more points than small ones to look round. */
  const cap = Math.max(6, Math.min(20, Math.ceil(r * 0.9)));
  const at = ([x, y]: Pt, angle: number): Pt => [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  for (let i = 0; i < points.length - 1; i++) {
    const p = points[i + 1];
    const heading = Math.atan2(p[1] - points[i][1], p[0] - points[i][0]);
    if (i === 0) border.push(at(points[0], heading - quarter));
    const next = points[i + 2];
    if (!next) {
      for (let k = 0; k <= cap; k++) border.push(at(p, heading - quarter + (Math.PI * k) / cap));
      continue;
    }
    const following = Math.atan2(next[1] - p[1], next[0] - p[0]);
    const turn = Math.atan2(Math.sin(following - heading), Math.cos(following - heading));
    if (Math.abs(turn) < 0.4) border.push(at(p, heading - quarter + turn / 2));
    else if (turn > 0) {
      const count = Math.ceil((turn / Math.PI) * cap);
      for (let k = 0; k <= count; k++) border.push(at(p, heading - quarter + (turn * k) / count));
    } else border.push(at(p, heading - quarter), p, at(p, following - quarter));
  }
  return border;
}

/* ---------- depth ---------- */

function sideColor(r: Ramp, t: number): string {
  const s = Math.max(0, Math.min(1, t));
  if (s < 0.3) return mix(mix(r.base, r.light, 0.7), mix(r.base, r.light, 0.2), s / 0.3);
  if (s < 0.55) return mix(mix(r.base, r.light, 0.2), mix(r.base, r.deep, 0.55), (s - 0.3) / 0.25);
  if (s < 0.8) return mix(mix(r.base, r.deep, 0.55), r.deep, (s - 0.55) / 0.25);
  return mix(r.deep, r.shade, ((s - 0.8) / 0.2) * 0.5);
}

/** One piece of an outline that shows its side. */
interface Facet {
  p: Pt;
  q: Pt;
  length: number;
  /** The direction it faces, in radians. */
  angle: number;
  /** 0 is lit by the sun, 1 faces away from it. */
  tone: number;
}

/** A sharper turn than this is an edge. Everything below is a round side. */
const CREASE = 0.62;
const turnBetween = (one: number, two: number) => Math.abs(Math.atan2(Math.sin(two - one), Math.cos(two - one)));

/**
 * The sides you see when a flat shape has thickness along `[vx, vy]`. For an
 * upright shape the depth goes back (up and right); for a lying slab it goes down.
 * Sides are shaded by the direction they face, and round ones without any steps:
 * seen across the depth a visible side never turns back, so one gradient fits it exactly.
 * Draw the front face on top.
 */
export function thickness(a: Art, d: string, [vx, vy]: Pt, paint: Paint): void {
  const r = rampFor(paint);
  const rings = flatten(d);
  const biggest = rings.reduce((best, ring) => (Math.abs(area(ring)) > Math.abs(best) ? area(ring) : best), 0);
  const sign = Math.sign(biggest) || 1;
  const reach = Math.hypot(vx, vy) || 1;
  const [dx, dy] = [vx / reach, vy / reach];
  const across = ([x, y]: Pt) => y * dx - x * dy;
  const along = ([x, y]: Pt) => x * dx + y * dy;
  const pieces: { near: number; points: Pt[]; fill: string }[] = [];

  for (const ring of rings) {
    const facets: (Facet | null)[] = [];
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i];
      const q = ring[(i + 1) % ring.length];
      const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (length < 0.05) continue;
      const nx = (sign * (q[1] - p[1])) / length;
      const ny = (-sign * (q[0] - p[0])) / length;
      const hidden = nx * dx + ny * dy < 0.02 || inside(rings, (p[0] + q[0]) / 2 + nx * 0.7, (p[1] + q[1]) / 2 + ny * 0.7);
      facets.push(hidden ? null : { p, q, length, angle: Math.atan2(ny, nx), tone: vy > Math.abs(vx) ? 0.52 + nx * 0.44 : 0.5 + nx * 0.45 + ny * 0.38 });
    }
    /* Start behind a gap, so that no side is cut where the outline happens to begin. */
    const gap = facets.indexOf(null);
    const inOrder = gap < 0 ? facets : [...facets.slice(gap), ...facets.slice(0, gap)];
    let run: Facet[] = [];
    const finish = () => {
      if (run.length) pieces.push(...side(run));
      run = [];
    };
    for (const facet of inOrder) {
      const last = run[run.length - 1];
      if (!facet || (last && turnBetween(last.angle, facet.angle) > CREASE)) finish();
      if (facet) run.push(facet);
    }
    finish();
  }

  /** One round or flat side, cut into pieces that can be sorted by distance. */
  function side(run: Facet[]) {
    const points = [run[0].p, ...run.map((facet) => facet.q)];
    const tones = points.map((_, i) => {
      const [one, two] = [run[Math.max(0, i - 1)], run[Math.min(run.length - 1, i)]];
      return (one.tone * one.length + two.tone * two.length) / (one.length + two.length);
    });
    let fill = sideColor(r, tones[0]);
    if (Math.max(...tones) - Math.min(...tones) > 0.02) {
      const [from, to] = [across(points[0]), across(points[points.length - 1])];
      const stops = points.map((point, i) => ({ at: (across(point) - from) / (to - from), tone: tones[i] })).filter((stop, i, all) => i === 0 || i === all.length - 1 || Math.abs(stop.tone - all[i - 1].tone) > 0.004);
      const kept = stops.slice(0, 1);
      for (let i = 1; i < stops.length; i++) {
        const [last, next] = [kept[kept.length - 1], stops[i + 1]];
        if (!next || Math.abs(next.tone - last.tone) > 0.075 || next.at - last.at > 0.3) kept.push(stops[i]);
      }
      const id = a.def((key) => `<linearGradient id="${key}" gradientUnits="userSpaceOnUse" x1="${f(-dy * from)}" y1="${f(dx * from)}" x2="${f(-dy * to)}" y2="${f(dx * to)}">${kept.map(({ at, tone }) => `<stop offset="${at.toFixed(3)}" stop-color="${sideColor(r, tone)}"/>`).join('')}</linearGradient>`);
      fill = `url(#${id})`;
    }
    const cuts: { near: number; points: Pt[]; fill: string }[] = [];
    for (let i = 0; i < points.length - 1; ) {
      let end = i + 1;
      while (end < points.length - 1 && Math.abs(along(points[end + 1]) - along(points[i])) < 26) end++;
      const piece = points.slice(i, end + 1);
      cuts.push({ near: piece.reduce((sum, point) => sum + along(point), 0) / piece.length, points: piece, fill });
      i = end;
    }
    return cuts;
  }

  for (const { points, fill } of pieces.sort((one, two) => one.near - two.near)) {
    const back = [...points].reverse().map(([x, y]): Pt => [x + vx, y + vy]);
    a.raw(`<path d="${poly([...points, ...back])}" fill="${fill}" stroke="${fill}" stroke-width=".8" stroke-linejoin="round"/>`);
  }
}

/** The outer edges of a shape that face the sun, as open lines. */
function litEdges(d: string): string {
  const rings = flatten(d);
  const sign = Math.sign(rings.reduce((best, ring) => (Math.abs(area(ring)) > Math.abs(best) ? area(ring) : best), 0)) || 1;
  let line = '';
  for (const ring of rings) {
    let open = false;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i];
      const q = ring[(i + 1) % ring.length];
      const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (length < 0.05) continue;
      const nx = (sign * (q[1] - p[1])) / length;
      const ny = (-sign * (q[0] - p[0])) / length;
      const seen = nx * -0.62 + ny * -0.78 > 0.45 && !inside(rings, (p[0] + q[0]) / 2 + nx * 0.7, (p[1] + q[1]) / 2 + ny * 0.7);
      if (seen) line += `${open ? '' : `M${f(p[0])} ${f(p[1])}`}L${f(q[0])} ${f(q[1])}`;
      open = seen;
    }
  }
  return line || 'M0 0';
}

export interface ExtrudeOptions {
  /** Paint of the sides, if it differs from the front. */
  side?: Paint;
  /** Size of the shade crescent on the front. */
  shade?: number;
  light?: [number, number];
  /** Drawn on the front, clipped to it. */
  inside?: (a: Art) => void;
  /** A thin lit edge along the upper left of the front, as on moulded plastic. Width in px. */
  bevel?: number;
}

/** A solid toy cut out of a thick plate: the front `d` plus its thickness. */
export function extrude(a: Art, d: string, depth: Pt, paint: Paint, options: ExtrudeOptions = {}): void {
  const { side = paint, shade = 0.05, light, inside: detail, bevel = 0 } = options;
  thickness(a, d, depth, side);
  a.solid(d, paint, {
    shade,
    light,
    inside: (b) => {
      detail?.(b);
      if (bevel) b.group(`translate(${f(bevel * 0.55)} ${f(bevel * 0.65)})`, () => b.line(litEdges(d), mix(rampFor(paint).light, '#FFFFFF', 0.45), bevel, 0.75));
    },
  });
}

/* ---------- standing buildings ---------- */

export interface Frame {
  /** Transform for `a.group`: inside it, x runs along the front and y goes up as negative numbers. */
  transform: string;
  /** Local vector for a depth of `d` px, to use with `extrude` inside the group. */
  back(d: number): Pt;
}

/** A building that stands on the ground at (x, y) and is turned by `angle` degrees, so its right wall shows. */
export function frame(x: number, y: number, angle = 14): Frame {
  const rad = (angle * Math.PI) / 180;
  const [c, s] = [Math.cos(rad), Math.sin(rad)];
  return {
    transform: `matrix(${c.toFixed(4)} ${(s * TILT).toFixed(4)} 0 1 ${f(x)} ${f(y)})`,
    back: (d) => [(d * s) / c, (-d * TILT) / c],
  };
}

/* ---------- things that lie on the ground ---------- */

/** Turns points on the ground (x right, y towards the viewer, both in px) into screen points around (cx, cy). */
export function onGround(points: Pt[], cx: number, cy: number, turn = 0): Pt[] {
  const rad = (turn * Math.PI) / 180;
  const [c, s] = [Math.cos(rad), Math.sin(rad)];
  return points.map(([x, y]) => [cx + x * c - y * s, cy + (x * s + y * c) * TILT]);
}

/** A flat path on the ground around (cx, cy), for example a letter painted on the floor. */
export function lying(d: string, cx: number, cy: number, turn = 0): string {
  return flatten(d).map((ring) => poly(onGround(ring, cx, cy, turn))).join('');
}

/** A rounded rectangle on the ground, `w` wide and `d` deep before the camera flattens it. */
export function tile(cx: number, cy: number, w: number, d: number, turn = 0, round = 0.18): string {
  return polygon(onGround([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], cx, cy, turn), round);
}

/** A flat surface that faces the sky. */
export function floor(a: Art, d: string, paint: Paint, inside?: (a: Art) => void): void {
  const r = rampFor(paint);
  a.flat(d, a.linear([[0, mix(r.base, r.light, 0.75)], [0.6, r.base], [1, mix(r.base, r.deep, 0.3)]], 50));
  if (inside) a.clip(d, inside);
}

/** A lying plate of height `h` whose bottom outline is `d` (screen coordinates). The top is lit by the sky. */
export function slab(a: Art, d: string, h: number, paint: Paint, options: { top?: Paint; inside?: (a: Art) => void } = {}): void {
  a.group(`translate(0 ${f(-h)})`, () => {
    thickness(a, d, [0, h], paint);
    floor(a, d, options.top ?? lit(paint), options.inside);
  });
}

/**
 * A ribbon on the ground through `points` (screen coordinates), such as a road or a river.
 * Widths may change along the way. `part` cuts a stripe out of it: [0, 0.5] is the left half.
 */
export function ribbon(points: Pt[], widths: number | number[], part: Pt = [0, 1]): string {
  const smooth = flatten(openCurve(points), 9)[0];
  const at = (i: number) => {
    if (typeof widths === 'number') return widths;
    const t = (i / (smooth.length - 1)) * (widths.length - 1);
    const k = Math.min(widths.length - 2, Math.floor(t));
    return widths[k] + (widths[k + 1] - widths[k]) * (t - k);
  };
  const left: Pt[] = [];
  const right: Pt[] = [];
  smooth.forEach(([x, y], i) => {
    const [px, py] = smooth[Math.max(0, i - 1)];
    const [nx, ny] = smooth[Math.min(smooth.length - 1, i + 1)];
    const [dx, dy] = [nx - px, (ny - py) / TILT];
    const length = Math.hypot(dx, dy) || 1;
    const [one, two] = [at(i) * (0.5 - part[0]), at(i) * (0.5 - part[1])];
    left.push([x + (dy / length) * one, y - (dx / length) * one * TILT]);
    right.push([x + (dy / length) * two, y - (dx / length) * two * TILT]);
  });
  return poly([...left, ...right.reverse()]);
}

/** A smooth open curve through points. */
export function openCurve(points: Pt[]): string {
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/* ---------- round towers, roofs and domes ---------- */

/** The wall of a round tower standing on (cx, y). `top` is its upper radius. Its lid is a separate drawing. */
export function drumPath(cx: number, y: number, r: number, h: number, top = r): string {
  return `M${f(cx - r)} ${f(y)}A${f(r)} ${f(r * TILT)} 0 0 0 ${f(cx + r)} ${f(y)}L${f(cx + top)} ${f(y - h)}A${f(top)} ${f(top * TILT)} 0 0 0 ${f(cx - top)} ${f(y - h)}Z`;
}

/** A round tower, pot or pedestal with a lit lid. */
export function drum(a: Art, cx: number, y: number, r: number, h: number, paint: Paint, options: { top?: number; lid?: Paint | null; shade?: number; gloss?: boolean; inside?: (a: Art) => void } = {}): void {
  const { top = r, lid = lit(paint), shade = 0.12, gloss = true } = options;
  a.solid(drumPath(cx, y, r, h, top), paint, { light: [-1, -0.12], shade, inside: options.inside });
  if (gloss) a.shine(cx - r * 0.66, y - h * 0.5 + r * TILT * 0.6, Math.max(2, r * 0.05), h * 0.24, 0, 0.42);
  if (lid) a.solid(ellipse(cx, y - h, top, top * TILT), lid, { shade: 0.05 });
}

/** A pointed storybook roof that sits on a round tower at (cx, y). */
export function cone(a: Art, cx: number, y: number, r: number, h: number, paint: Paint, options: { flare?: number; inside?: (a: Art) => void } = {}): void {
  const k = options.flare ?? 0.16;
  const tip = Math.min(7, r * 0.12);
  const d = `M${f(cx - r)} ${f(y)}C${f(cx - r * (0.62 - k))} ${f(y - h * 0.3)} ${f(cx - r * 0.24)} ${f(y - h * 0.66)} ${f(cx - tip)} ${f(y - h + tip)}Q${f(cx)} ${f(y - h - tip * 0.6)} ${f(cx + tip)} ${f(y - h + tip)}C${f(cx + r * 0.24)} ${f(y - h * 0.66)} ${f(cx + r * (0.62 - k))} ${f(y - h * 0.3)} ${f(cx + r)} ${f(y)}A${f(r)} ${f(r * TILT)} 0 0 1 ${f(cx - r)} ${f(y)}Z`;
  a.solid(d, paint, { light: [-1, -0.2], shade: 0.13, inside: options.inside });
  a.shine(cx - r * 0.36, y - h * 0.3, Math.max(2, r * 0.06), h * 0.15, 20, 0.45);
}

/** The outline of half a ball that sits on the ground at (cx, y). */
export function domePath(cx: number, y: number, r: number, h: number): string {
  return `M${f(cx - r)} ${f(y)}A${f(r)} ${f(h)} 0 0 1 ${f(cx + r)} ${f(y)}A${f(r)} ${f(r * TILT)} 0 0 1 ${f(cx - r)} ${f(y)}Z`;
}

/** Teeth on top of a round castle wall. Draw the back half, then whatever stands on the tower, then the front half. */
export function battlements(a: Art, cx: number, y: number, r: number, count: number, w: number, h: number, paint: Paint, half: 'back' | 'front'): void {
  const teeth = Array.from({ length: count }, (_, i) => -Math.PI / 2 + ((i + 0.5) / count) * Math.PI * 2)
    .map((angle) => [cx + Math.cos(angle) * r, y + Math.sin(angle) * r * TILT, Math.abs(Math.sin(angle)), Math.sin(angle)] as const)
    .filter(([, , , near]) => (half === 'front' ? near > 0 : near <= 0))
    .sort((one, two) => one[1] - two[1]);
  for (const [x, foot, front, near] of teeth) {
    const width = w * (0.45 + 0.55 * front);
    slab(a, tile(x, foot, width, w * 0.62, 0, 0.3), h, near > 0 ? paint : dim(paint, 0.35));
  }
}
