/**
 * Backgrounds of the themes: jungle, under the sea, farm, winter and the land of the
 * dinosaurs. A theme can dress up any activity, so each scene has its own light, time
 * of day and mood. The stage is the same as in the worlds: 1600 by 900, a calm centre
 * and a level ground at about 88 % of the height, where characters stand.
 */
import { background, type Drawing } from '../define.ts';
import { Art, blob, ellipse, mix, pathBox, RAMPS, roundRect, type Paint, type Ramp } from '../../../art/src/kit.ts';
import { hazed, smoothLine } from '../../../art/src/scenery.ts';

type Point = [number, number];
type Haze = [string, number];
type Stops = [number, string, number?][];

const { PI, abs, cos, hypot, max, min, sin } = Math;
const round = (value: number) => Math.round(value * 10) / 10;

/** Whole numbers are precise enough for big shapes and keep the files small. */
const neat = (d: string) => d.replace(/-?\d+\.\d+/g, (value) => String(Math.round(Number(value))));

/** The same "random" numbers on every build. */
function dice(seed: number) {
  let state = seed;
  return (from: number, to: number) => {
    state = (state * 16807) % 2147483647;
    return from + (state / 2147483647) * (to - from);
  };
}

const ROUND = ' stroke-linecap="round" stroke-linejoin="round"';

/** A background whose lines all have round ends. That is written down once and not at every line, which keeps the file small. */
function scene(id: string, content: (a: Art) => void): Drawing {
  const drawing = background(id, content);
  return { ...drawing, svg: () => drawing.svg().replaceAll(ROUND, '').replace(/^(<svg[^>]*>)([^]*)(<\/svg>)/, `$1<g${ROUND}>$2</g>$3`) };
}

/* ---------- light and air ---------- */

/** A soft light or a soft shade that fades out evenly, without a visible edge. */
function glow(a: Art, x: number, y: number, rx: number, ry: number, color: string, opacity: number) {
  a.dot(x, y, rx, ry, a.radial([[0, color, opacity], [0.3, color, opacity * 0.7], [0.65, color, opacity * 0.2], [1, color, 0]]));
}

/** Soft air between two layers of depth. */
function mist(a: Art, y: number, height: number, color: string, opacity: number) {
  a.flat(`M0 ${y - height / 2}H1600V${y + height / 2}H0Z`, a.linear([[0, color, 0], [0.5, color, opacity], [1, color, 0]]));
}

/** Many tiny round dots in one path: grains, pollen, far flowers, stars. */
function specks(a: Art, points: Point[], size: number, color: string, opacity = 1) {
  a.line(points.map(([x, y]) => `M${round(x)} ${round(y)}h.1`).join(''), color, size, opacity);
}

/** A broad beam of light that falls from (x, top) and fades. `lean` moves its foot to the side. */
function beam(a: Art, x: number, w: number, lean: number, reach: number, color: string, opacity: number, spread = 2.2) {
  const fade = a.linear([[0, color, opacity / 2], [0.55, color, opacity * 0.22], [1, color, 0]], 78);
  for (const inset of [0, w * 0.16]) a.flat(`M${round(x + inset)} -10H${round(x + w - inset)}L${round(x + w * spread + lean - inset * spread)} ${reach}H${round(x + lean + inset * spread)}Z`, fade);
}

const CLOUD = 'M-150 0C-196 0 -198 -56 -152 -58C-156 -98 -104 -116 -80 -90C-70 -146 14 -152 30 -100C58 -126 108 -106 102 -64C150 -72 172 0 118 0Z';

/* ---------- volume ---------- */

/**
 * A closed shape with volume, like `solid` in the kit. The outline is stored only once,
 * and the shade is `px` wide, whatever the size of the shape.
 */
function mass(a: Art, d: string, paint: Paint, px: number, inside?: () => void, [lx, ly]: Point = [-0.7, -0.85]) {
  const r = hazed(paint);
  const shape = a.def((id) => `<path id="${id}" d="${d}"/>`);
  const clip = a.def((id) => `<clipPath id="${id}"><use href="#${shape}"/></clipPath>`);
  const layer = (fill: string, k: number) => a.raw(`<use href="#${shape}" fill="${fill}"${k ? ` transform="translate(${round(lx * px * k)} ${round(ly * px * k)})"` : ''}/>`);
  a.raw(`<g clip-path="url(#${clip})">`);
  layer(r.deep, 0);
  layer(mix(r.deep, r.base, 0.55), 0.55);
  layer(a.volume(r), 1);
  inside?.();
  a.raw('</g>');
}

/** A light version of `mass` for simple blocks and stones: the lit part is the shape itself, shrunk towards the sun. */
function lump(a: Art, d: string, paint: Paint, px: number) {
  const r = hazed(paint);
  const box = pathBox(d);
  const [kx, ky] = [1 - (px * 0.9) / (box.w * 0.72), 1 - (px * 1.05) / (box.h * 0.78)].map((k) => Math.round(k * 1000) / 1000);
  a.flat(d, r.deep);
  a.raw(`<path d="${d}" fill="${a.volume(r)}" transform="translate(${round((box.x + box.w * 0.28) * (1 - kx))} ${round((box.y + box.h * 0.22) * (1 - ky))}) scale(${kx} ${ky})"/>`);
}

/** A small ball for berries, beads and pebbles. */
function bead(a: Art, x: number, y: number, rx: number, ry: number, paint: Paint, haze?: Haze) {
  const r = hazed(paint, haze);
  a.dot(x, y, rx, ry, r.deep);
  a.dot(x - rx * 0.06, y - ry * 0.08, rx * 0.9, ry * 0.9, a.volume(r));
}

/** A boulder with a flat foot. (x, y) is the middle of the foot. */
function boulder(a: Art, x: number, y: number, w: number, h: number, paint: Paint, lean = 0) {
  const at = (px: number, py: number): Point => [x + px * w, y - py * h];
  lump(a, neat(blob([at(-0.5, 0.06), at(-0.47, 0.55), at(-0.22 + lean, 0.98), at(0.18 + lean, 0.94), at(0.46, 0.52), at(0.5, 0.05), at(0, -0.08)], 0.8)), paint, min(w, h) * 0.16);
  a.shine(x + w * (lean * 0.6 - 0.19), y - h * 0.74, w * 0.1, h * 0.07, -22, 0.45);
}

/** Draws something once and places it as often as needed. */
function stamp(a: Art, name: string, content: (part: Art) => void) {
  const part = new Art(`${a.name}-${name}`, a.width, a.height);
  content(part);
  const id = a.def((key) => `<g id="${key}">${part.inner()}</g>`);
  return (transform: string, opacity = 1) => {
    a.raw(`<use href="#${id}" transform="${transform}"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`);
  };
}

/* ---------- lines and ground ---------- */

/** The curves of a smooth line without its first point, to continue a path. */
const onwards = (points: Point[]) => smoothLine(points).replace(/^M[^C]*/, '');

/** Evenly spread points on a smooth curve through `points`. */
function along(points: Point[], steps: number): Point[] {
  const dense: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[max(0, i - 1)], points[i], points[i + 1], points[min(points.length - 1, i + 2)]];
    for (let j = 0; j < 16; j++) {
      const t = j / 16;
      const on = (k: 0 | 1) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3);
      dense.push([on(0), on(1)]);
    }
  }
  dense.push(points[points.length - 1]);
  const reach = [0];
  for (let i = 1; i < dense.length; i++) reach.push(reach[i - 1] + hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  let i = 0;
  return Array.from({ length: steps + 1 }, (_, step): Point => {
    const want = (reach[reach.length - 1] * step) / steps;
    while (i < dense.length - 2 && reach[i + 1] < want) i++;
    const t = (want - reach[i]) / (reach[i + 1] - reach[i] || 1);
    return [dense[i][0] + (dense[i + 1][0] - dense[i][0]) * t, dense[i][1] + (dense[i + 1][1] - dense[i][1]) * t];
  });
}

/** Ground from edge to edge. `ridge` is the skyline, `stops` run from the ridge to `bottom`. */
function land(a: Art, ridge: Point[], bottom: number, stops: Stops, rim?: { color: string; width: number; opacity?: number }, inside?: () => void) {
  const line = neat(smoothLine(ridge));
  const d = `${line}L${ridge[ridge.length - 1][0]} ${bottom}L${ridge[0][0]} ${bottom}Z`;
  a.flat(d, a.linear(stops));
  if (!rim && !inside) return;
  a.clip(d, () => {
    inside?.();
    if (rim) a.line(line, rim.color, rim.width, rim.opacity ?? 0.7);
  });
}

/** Moss, turf or snow that hangs over an edge. `edge` runs from left to right, `drops` are the lengths of the tongues. */
function drape(edge: Point[], drops: number[], notch = 0.3): string {
  const foot = along(edge, drops.length);
  let d = smoothLine(edge);
  for (let i = drops.length - 1; i >= 0; i--) {
    const [[x0, y0], [x1, y1]] = [foot[i], foot[i + 1]];
    const inner = i > 0 ? min(drops[i], drops[i - 1]) * notch : 0;
    d += `C${round(x1 - (x1 - x0) * 0.04)} ${round(y1 + drops[i] * 1.26)} ${round(x0 + (x1 - x0) * 0.04)} ${round(y0 + drops[i] * 1.26)} ${round(x0)} ${round(y0 + inner)}`;
  }
  return neat(`${d}Z`);
}

/** An ellipse drawn the other way round than the one of the kit. Together they make a ring with a real hole. */
const zero = (x: number, y: number, rx: number, ry: number) => `M${round(x - rx)} ${round(y)}a${round(rx)} ${round(ry)} 0 1 1 ${round(rx * 2)} 0a${round(rx)} ${round(ry)} 0 1 1 ${round(-rx * 2)} 0Z`;

/** The length of a line made of straight pieces. */
const lengthOf = (points: Point[]) => points.slice(1).reduce((sum, [x, y], i) => sum + hypot(x - points[i][0], y - points[i][1]), 0);

/** The bumpy tops of trees far away: round heads side by side along a skyline, over one common foot. */
function canopy(a: Art, skyline: Point[], size: number, seed: number, foot: number, top: string, fade: string, light?: string) {
  const roll = dice(seed);
  const necks = along(skyline, max(2, Math.round(lengthOf(skyline) / (size * 1.5)))).map(([x, y]): Point => [Math.round(x + size * roll(-0.3, 0.3)), Math.round(y + size * roll(0.3, 0.75))]);
  let d = `M${necks[0][0]} ${foot}V${necks[0][1]}`;
  let lit = '';
  for (let i = 1; i < necks.length; i++) {
    const [[x0, y0], [x1, y1]] = [necks[i - 1], necks[i]];
    const gap = hypot(x1 - x0, y1 - y0);
    const r = Math.ceil(gap * roll(0.52, 0.6));
    const rise = Math.sqrt(max(0, r * r - (gap * gap) / 4));
    const [cx, cy] = [(x0 + x1) / 2 + ((y1 - y0) / gap) * rise, (y0 + y1) / 2 - ((x1 - x0) / gap) * rise];
    d += `A${r} ${r} 0 1 1 ${x1} ${y1}`;
    lit += zero(cx - r * 0.24, cy - r * 0.3, r * 0.6, r * 0.54);
  }
  a.flat(`${d}V${foot}Z`, a.linear([[0, top], [0.3, top], [1, fade]]));
  if (light) a.flat(neat(lit), light, 0.32);
}

/* ---------- plants ---------- */

/** The middle line of a leaf that grows from (x, y) towards `angle` and sinks at its tip. */
function rib(x: number, y: number, angle: number, length: number, sag: number) {
  const [ux, uy] = [cos((angle * PI) / 180), sin((angle * PI) / 180)];
  const end: Point = [x + ux * length, y + uy * length + sag];
  const bend: Point = [x + ux * length * 0.55, y + uy * length * 0.55 - sag * 0.35];
  const side = ux >= -0.001 ? 1 : -1;
  /** A point at `t` from root (0) to tip (1). Positive `off` is the upper side. */
  const at = (t: number, off = 0): Point => {
    const u = 1 - t;
    const [tx, ty] = [u * (bend[0] - x) + t * (end[0] - bend[0]), u * (bend[1] - y) + t * (end[1] - bend[1])];
    const size = hypot(tx, ty) || 1;
    return [u * u * x + 2 * u * t * bend[0] + t * t * end[0] + (ty / size) * side * off, u * u * y + 2 * u * t * bend[1] + t * t * end[1] - (tx / size) * side * off];
  };
  return { at, bend, end };
}

const pair = ([x, y]: Point) => `${round(x)} ${round(y)}`;
/** Gradients along a leaf in eighths of a turn, so that many leaves share them. */
const eighth = (angle: number) => Math.round(angle / 45) * 45;

/** A long leaf with a sunny and a shaded half, like a banana leaf. `cuts` are places where the wind has torn it. */
function broadLeaf(a: Art, [x, y]: Point, angle: number, length: number, width: number, sag: number, paint: Paint, cuts: number[] = [], darkSide: 1 | -1 = -1) {
  const r = hazed(paint);
  const { at, bend } = rib(x, y, angle, length, sag);
  const wide = (t: number) => width * sin(PI * t ** 0.86) ** 0.62;
  const half = (side: 1 | -1) => {
    let d = `M${pair(at(0))}`;
    let run: Point[] = [at(0)];
    const torn = cuts.map((cut) => cut + (side === 1 ? 0 : 0.09)).filter((cut) => cut < 0.93);
    for (const t of [...[0.05, 0.16, 0.32, 0.5, 0.68, 0.84, 0.95].filter((one) => torn.every((cut) => abs(cut - one) > 0.06)), ...torn].sort((p, q) => p - q)) {
      run.push(at(t, side * wide(t)));
      if (!torn.includes(t)) continue;
      d += `${onwards(run)}L${pair(at(t - 0.05, side * wide(t) * 0.34))}`;
      run = [at(t + 0.018, side * wide(t + 0.018) * 0.97)];
      d += `L${pair(run[0])}`;
    }
    run.push(at(1));
    return `${d}${onwards(run)}Q${pair(bend)} ${pair([x, y])}Z`;
  };
  const veins = (side: 1 | -1) => [0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82].map((t) => `M${pair(at(t))}Q${pair(at(t + 0.03, side * wide(t) * 0.5))} ${pair(at(min(0.98, t + 0.09), side * wide(t + 0.08) * 0.86))}`).join('');
  const whole = length > 200 ? neat : (d: string) => d;
  a.flat(whole(half(darkSide)), a.linear([[0, r.deep], [1, mix(r.deep, r.base, 0.6)]], eighth(angle)));
  a.flat(whole(half(-darkSide as 1 | -1)), a.linear([[0, mix(r.base, r.deep, 0.35)], [0.45, r.base], [1, mix(r.base, r.light, 0.75)]], eighth(angle)));
  a.line(whole(veins(1) + veins(-1)), r.shade, max(1.6, width * 0.026), 0.24);
  a.line(`M${pair([x, y])}Q${pair(bend)} ${pair(at(0.985))}`, mix(r.light, r.base, 0.25), max(2.4, width * 0.07), 0.95);
}

/** A fern leaf: many small leaves in two rows. */
function fern(a: Art, [x, y]: Point, angle: number, length: number, width: number, sag: number, paint: Paint, count = 13) {
  const r = hazed(paint);
  const { at, bend } = rib(x, y, angle, length, sag);
  const row = (side: 1 | -1) =>
    Array.from({ length: count }, (_, i) => {
      const t = 0.1 + (0.86 * i) / (count - 1);
      const reach = side * width * sin(PI * (0.16 + 0.8 * t)) ** 0.9;
      const step = 0.8 / count;
      const tip = at(min(1.02, t + 0.1 + 0.02 * (1 - t)), reach);
      return `M${pair(at(t - step * 0.4))}Q${pair(at(t + 0.01, reach * 0.66))} ${pair(tip)}Q${pair(at(t + step + 0.045, reach * 0.52))} ${pair(at(min(1, t + step * 0.7)))}Z`;
    }).join('');
  a.flat(row(-1), a.linear([[0, r.shade], [0.4, r.deep], [1, r.deep]], eighth(angle)));
  a.flat(row(1), a.linear([[0, r.deep], [0.35, r.base], [1, mix(r.base, r.light, 0.6)]], eighth(angle)));
  a.line(`M${pair([x, y])}Q${pair(bend)} ${pair(at(1))}`, mix(r.base, r.light, 0.5), max(2, width * 0.07));
}

/** A palm leaf: a smooth back in the sun and a fringe in the shade. */
function palmLeaf(a: Art, x: number, y: number, angle: number, length: number, width: number, sag: number, r: Ramp, teeth = 7) {
  const { at, bend, end } = rib(x, y, angle, length, sag);
  let fringe = '';
  for (let i = teeth; i > 0; i--) {
    const t = i / teeth;
    const reach = -width * sin(PI * (0.14 + 0.8 * t)) ** 0.8;
    fringe += `Q${pair(at(t - 0.02, reach * 0.72))} ${pair(at(t - 0.04, reach))}Q${pair(at(t - 0.11, reach * 0.66))} ${pair(at(t - 0.13, reach * 0.22))}`;
  }
  a.flat(`M${pair([x, y])}Q${pair(bend)} ${pair(end)}${fringe}Z`, a.linear([[0, mix(r.base, r.deep, 0.55)], [1, r.deep]]));
  a.flat(`M${pair([x, y])}C${pair(at(0.2, width * 0.62))} ${pair(at(0.66, width * 0.74))} ${pair(end)}Q${pair(bend)} ${pair([x, y])}Z`, a.linear([[0, r.light], [0.6, r.base], [1, r.base]], 60));
}

/** The crown of a palm tree. (x, y) is the top of its trunk. */
function palmCrown(a: Art, x: number, y: number, size: number, r: Ramp) {
  const back = { ...r, light: r.base, base: mix(r.base, r.deep, 0.5) };
  for (const [angle, length, sag] of [[-150, 0.9, 0.42], [-112, 0.74, 0.16], [-66, 0.76, 0.14], [-24, 0.92, 0.42]] as const) palmLeaf(a, x, y, angle, length * size, size * 0.2, sag * size, back, 5);
  for (const [angle, length, sag] of [[-176, 0.96, 0.62], [-4, 0.98, 0.6], [-134, 0.92, 0.34], [-46, 0.94, 0.34], [-92, 0.62, 0.02]] as const) palmLeaf(a, x, y, angle, length * size, size * 0.22, sag * size, r, 6);
}

/** A hanging plant with pairs of leaves along its stem. `points` run from the top to the tip. */
function liana(a: Art, points: Point[], width: number, stem: Ramp, leaf: Ramp, size: number, every: number) {
  const stops = along(points, max(2, Math.round(lengthOf(points) / every)));
  a.tube(neat(smoothLine(points)), width, stem, { gloss: width > 6 });
  const leafAt = ([x, y]: Point, side: number, k: number) => {
    const s = size * k;
    return `M${pair([x, y])}q${round(side * s * 0.2)} ${round(-s * 0.36)} ${round(side * s * 0.62)} ${round(-s * 0.2)}q${round(side * s * 0.34)} ${round(s * 0.2)} ${round(side * s * 0.38)} ${round(s * 0.62)}q${round(-side * s * 0.5)} ${round(s * 0.06)} ${round(-side * s * 0.74)} ${round(-s * 0.1)}q${round(-side * s * 0.2)} ${round(-s * 0.1)} ${round(-side * s * 0.26)} ${round(-s * 0.32)}Z`;
  };
  const row = (from: number, side: number) => stops.slice(1).filter((_, i) => i % 2 === from).map((one, i) => leafAt(one, side, 0.82 + ((i * 7) % 5) * 0.09)).join('');
  const whole = size > 20 ? neat : (d: string) => d;
  a.flat(whole(row(0, 1)), a.linear([[0, leaf.base], [1, leaf.deep]]));
  a.flat(whole(row(1, -1)), a.linear([[0, mix(leaf.base, leaf.light, 0.5)], [1, leaf.base]]));
}

/** Tufts of grass in one path. Points are `[x, y, size]`. */
function tufts(a: Art, points: readonly (readonly [number, number, number])[], color: string, opacity = 1) {
  const n = (value: number) => String(round(value));
  a.flat(points.map(([x, y, s]) =>
    `M${n(x - 9 * s)} ${y}c0 ${n(-8 * s)} ${n(-4 * s)} ${n(-14 * s)} ${n(-11 * s)} ${n(-18 * s)}c${n(9 * s)} 0 ${n(16 * s)} ${n(8 * s)} ${n(17 * s)} ${n(18 * s)}Z` +
    `M${n(x - 4 * s)} ${y}c0 ${n(-12 * s)} ${n(s)} ${n(-21 * s)} ${n(5 * s)} ${n(-30 * s)}c${n(4 * s)} ${n(9 * s)} ${n(5 * s)} ${n(19 * s)} ${n(4 * s)} ${n(30 * s)}Z` +
    `M${n(x + 4 * s)} ${y}c0 ${n(-9 * s)} ${n(6 * s)} ${n(-17 * s)} ${n(15 * s)} ${n(-21 * s)}c${n(-4 * s)} ${n(6 * s)} ${n(-6 * s)} ${n(14 * s)} ${n(-6 * s)} ${n(21 * s)}Z`).join(''), color, opacity);
}

/* ---------- Jungle ---------- */

/** A monstera leaf with deep slits, 100 long, pointing to the right. Its stalk is at (0, 0). */
function monsteraShape(side: 1 | -1): string {
  const margin = along([[0, 0], [-12, -6], [-22, -18], [-20, -36], [-6, -49], [14, -54], [37, -48], [60, -35], [82, -18], [104, 0]].map(([x, y]): Point => [x, y * side]), 100);
  const slits: [number, number, number][] = [[33, 5, -13], [46, 19, -13], [59, 35, -12], [71, 51, -9], [83, 69, -6]];
  let d = 'M0 0';
  let run: Point[] = [margin[0], margin[6], margin[14], margin[22]];
  slits.forEach(([u, sx, sy], i) => {
    const [before, corner, after] = [margin[u - 6], margin[u - 2], margin[u + 2]];
    const bottom: Point = [sx, sy * side];
    const lean = (p: Point, k: number): Point => [p[0] + (bottom[0] - p[0]) * k, p[1] + (bottom[1] - p[1]) * k];
    run.push(before);
    d += `${onwards(run)}Q${pair(corner)} ${pair(lean(corner, 0.24))}L${pair(lean(corner, 0.9))}Q${pair(bottom)} ${pair(lean(after, 0.9))}L${pair(lean(after, 0.2))}Q${pair(after)} ${pair(margin[u + 5])}`;
    run = [margin[u + 5]];
    if (i === slits.length - 1) run.push(margin[94], margin[100]);
  });
  return `${d}${onwards(run)}Z`;
}

function monstera(b: Art, paint: Paint) {
  const r = hazed(paint);
  b.flat(monsteraShape(-1), b.linear([[0, r.deep], [1, mix(r.deep, r.base, 0.4)]], 0));
  b.flat(monsteraShape(1), b.linear([[0, mix(r.base, r.deep, 0.3)], [0.5, r.base], [1, mix(r.base, r.light, 0.7)]], 0));
  b.flat([[16, -7], [31, -7], [47, -6]].map(([x, y]) => ellipse(x, y, 3.6, 1.7) + ellipse(x + 3, -y, 3.6, 1.7)).join(''), r.shade, 0.45);
  b.line('M2 -2Q-2 -22 -12 -32M9 -2Q12 -28 8 -44M24 -2Q34 -24 36 -40M40 -1Q52 -18 58 -29M56 -1Q68 -10 76 -17M2 2Q-2 22 -12 32M9 2Q12 28 8 44M24 2Q34 24 36 40M40 1Q52 18 58 29M56 1Q68 10 76 17', r.light, 1, 0.5);
  b.line('M-1 0H98', r.light, 2.4, 0.85);
}

/** Old stone that people left long ago: carved, chipped and full of moss. */
const STONE: Ramp = { light: '#FFF7DF', base: '#E6D6AE', deep: '#B59A74', shade: '#7C6652' };

/** Carved marks: rings and bars in turn, the pattern of this universe. Each mark is a dark groove with a lit lower edge. */
function carve(a: Art, d: string, r: Ramp, width: number) {
  a.group(`translate(${round(width * 0.3)} ${round(width * 0.36)})`, () => a.line(d, r.light, width, 0.8));
  a.line(d, r.shade, width, 0.5);
}

/** A pillar: a One. With `ball` it carries a Zero, otherwise its top has broken off. (x, y) is the middle of its foot. */
function pillar(a: Art, x: number, y: number, w: number, h: number, ball: boolean, haze: Haze) {
  const [r, green] = [hazed(STONE, haze), hazed('leaf', haze)];
  const half = w / 2;
  glow(a, x + w * 0.6, y + 2, w * 1.7, w * 0.26, '#1F6B4A', 0.34);
  a.group(`translate(${x} ${y})`, () => {
    const crest = ball ? `L${half * 0.9} ${-h}H${-half * 0.9}Z` : `L${half * 0.94} ${-h + w * 0.42}Q${half * 0.7} ${-h + w * 0.2} ${half * 0.46} ${-h + w * 0.26}T${half * 0.04} ${-h + w * 0.1}T${-half * 0.42} ${-h - w * 0.02}T${-half * 0.9} ${-h + w * 0.12}Z`;
    mass(a, neat(`M${-half * 0.96} -14L${half * 0.96} -14${crest}`), r, w * 0.13, () => {
      const drum = w * 1.04;
      const joints = Array.from({ length: Math.floor(h / drum) }, (_, i) => -20 - (i + 1) * drum).filter((one) => one > -h + w * 0.5);
      const arcs = (dy: number) => joints.map((one) => `M${round(-half)} ${round(one + dy)}q${round(half)} ${round(w * 0.13)} ${w} 0`).join('');
      a.line(arcs(0), r.shade, 4, 0.4);
      a.line(arcs(4), r.light, 2.6, 0.8);
      const marks = [-20, ...joints].filter((one) => one - drum > -h - w * 0.1).map((one, i) => (i % 2 === 0 ? ellipse(-half * 0.1, round(one - drum * 0.44), round(w * 0.15), round(w * 0.17)) : `M${round(-half * 0.1)} ${round(one - drum * 0.62)}v${round(drum * 0.38)}`));
      carve(a, marks.join(''), r, w * 0.075);
    });
    lump(a, roundRect(-half * 1.28, -24, w * 1.28, 26, 9), r, 5);
    if (ball) {
      lump(a, roundRect(-half * 1.26, -h - 16, w * 1.26, 26, 9), r, 5);
      a.ball(0, -h - 14 - w * 0.44, w * 0.5, w * 0.5, r, { gloss: false, shade: 0.09 });
      mass(a, drape([[-w * 0.5, -h - 14 - w * 0.5], [-w * 0.38, -h - 14 - w * 0.8], [0, -h - 14 - w], [w * 0.36, -h - 14 - w * 0.82]], [w * 0.2, w * 0.36, w * 0.22]), green, 4);
      mass(a, drape([[-w * 0.65, -h - 16], [-w * 0.2, -h - 20], [w * 0.3, -h - 17]], [w * 0.34, w * 0.6, w * 0.3, w * 0.2]), green, 4);
    } else {
      mass(a, drape([[-half * 1.02, -h + w * 0.14], [-half * 0.5, -h - w * 0.06], [half * 0.1, -h + w * 0.04], [half * 0.98, -h + w * 0.34]], [w * 0.5, w * 0.24, w * 0.42, w * 0.2]), green, 4);
    }
    mass(a, drape([[-w * 0.68, -20], [-w * 0.4, -27], [-w * 0.05, -25]], [16, 22, 12]), green, 3);
  });
}

/** A great stone Zero, the gate of the old city. (x, y) is the middle of the ring. */
function stoneGate(a: Art, x: number, y: number, haze: Haze) {
  const [r, green, vine] = [hazed(STONE, haze), hazed('leaf', haze), hazed('forest', haze)];
  const [outer, inner] = [156, 98];
  const on = (degrees: number, radius: number): Point => [x + cos((degrees * PI) / 180) * radius, y + sin((degrees * PI) / 180) * radius];
  glow(a, x + 34, y + 194, 240, 26, '#1F6B4A', 0.42);
  lump(a, roundRect(x - 172, y + 160, 356, 38, 13), r, 8);
  lump(a, roundRect(x - 132, y + 132, 274, 36, 13), r, 8);
  // The thickness of the ring, seen on its right side
  a.flat(zero(x + 20, y + 3, outer, outer) + ellipse(x + 20, y + 3, inner, inner), a.linear([[0, r.deep], [1, mix(r.deep, r.shade, 0.5)]]));
  a.flat(zero(x, y, inner + 2, inner + 2) + ellipse(x + 20, y + 3, inner, inner), mix(r.deep, r.shade, 0.35));
  a.ring(x, y, outer, outer, outer - inner, r);
  // Blocks with carvings
  const blocks = Array.from({ length: 12 }, (_, i) => i * 30 + 15);
  const joints = (turn: number) => blocks.map((one) => `M${pair(on(one + turn, inner + 3))}L${pair(on(one + turn, outer - 3))}`).join('');
  a.line(joints(1.3), r.light, 3, 0.8);
  a.line(joints(0), r.shade, 4, 0.42);
  carve(a, blocks.map((one, i) => (i === 8 ? '' : i % 2 === 0 ? ellipse(...on(one + 15, 127), 11, 11) : `M${pair(on(one + 15, 113))}L${pair(on(one + 15, 141))}`)).join(''), r, 6);
  // The key stone with its jewel
  lump(a, neat(blob([on(-104, 92), on(-104.5, 170), on(-90, 174), on(-75.5, 170), on(-76, 92), on(-90, 88)], 0.35)), r, 7);
  glow(a, x, y - 131, 70, 70, '#8FFFF0', 0.55);
  a.ball(x, y - 131, 22, 22, 'yellow', { gloss: false });
  a.ball(x, y - 131, 16, 16, 'turquoise');
  // Moss on the shoulders and plants that hang into the opening
  const arc = (from: number, to: number) => Array.from({ length: 6 }, (_, i) => on(from + ((to - from) * i) / 5, outer + 5));
  mass(a, drape(arc(-168, -108), [44, 72, 46, 60, 34, 20]), green, 6);
  mass(a, drape(arc(-68, -22), [24, 44, 30, 54, 38]), green, 6);
  liana(a, [[x - 52, y - 84], [x - 56, y - 40], [x - 48, y + 6]], 4, vine, green, 17, 15);
  liana(a, [[x + 58, y - 82], [x + 62, y - 56], [x + 57, y - 26]], 4, vine, green, 16, 15);
}

/** The hat of an explorer. (x, y) is the middle of its brim. */
function explorerHat(a: Art, x: number, y: number, s: number) {
  const felt: Ramp = { light: '#FFE3B0', base: '#D9A05E', deep: '#A86C3E', shade: '#74452F' };
  a.group(`translate(${x} ${y}) rotate(-8) scale(${s})`, () => {
    lump(a, 'M-62 2C-58 -12 -30 -14 0 -14C30 -14 58 -12 62 0C64 12 34 20 0 20C-34 20 -66 14 -62 2Z', felt, 5);
    mass(a, 'M-34 6C-38 -26 -32 -52 -14 -56C-6 -58 -4 -52 4 -53C12 -54 14 -59 22 -55C36 -48 38 -22 34 6C20 14 -20 14 -34 6Z', felt, 6, () => {
      a.flat('M-44 -10C-20 -2 20 -2 44 -12V8C20 18 -20 18 -44 8Z', RAMPS.coral.base);
      a.flat('M8 -4C20 -5 32 -8 44 -12V8C32 13 20 15 8 15Z', RAMPS.coral.deep, 0.7);
      a.line('M-8 -52C-4 -44 4 -44 8 -50', felt.shade, 4, 0.4);
    });
    a.shine(-18, -36, 5, 10, 18, 0.5);
  });
}

/** A hibiscus: five wide petals and a long yellow One in the middle. */
function hibiscus(b: Art, paint: Ramp) {
  for (let i = 0; i < 5; i++) {
    b.group(`rotate(${i * 72 - 14})`, () => {
      b.flat('M-3 -4C-30 -14 -44 -44 -32 -62C-24 -74 -12 -66 -6 -72C2 -80 14 -72 20 -66C38 -58 34 -22 5 -4Z', b.linear([[0, paint.light], [0.45, paint.base], [1, paint.deep]]));
      b.line('M-1 -16Q-12 -38 -16 -56M1 -16Q2 -40 2 -62M3 -16Q14 -36 18 -52', paint.deep, 2.4, 0.4);
    });
  }
  b.dot(0, 0, 19, 19, b.radial([[0, paint.shade, 0.95], [0.6, paint.shade, 0.5], [1, paint.shade, 0]]));
  b.tube('M0 0Q12 -14 32 -22', 7, 'yellow', { gloss: false });
  specks(b, [[34, -30], [40, -24], [38, -15], [30, -17], [28, -28]], 7, '#FFE08A');
}

/** Small round blossoms with five petals, all of one size, in three paths. */
function blossoms(a: Art, points: readonly Point[], size: number, petal: string, shade: string, heart: string) {
  const ring = (dx: number, dy: number) => points.flatMap(([x, y], n) => [0, 1, 2, 3, 4].map((i): Point => [x + (sin(i * 1.2566 + n) * 10 + dx) * size, y - (cos(i * 1.2566 + n) * 10 - dy) * size]));
  specks(a, ring(1.3, 1.8), 15.5 * size, shade);
  specks(a, ring(0, 0), 15 * size, petal);
  specks(a, [...points], 11 * size, heart);
}

const jungle = scene('bg-jungle', (a) => {
  const air = '#EEFBDC';
  const { leaf, forest, bark } = RAMPS;
  const dark: Ramp = { light: '#8ADB7C', base: '#37A862', deep: '#1D7F5C', shade: '#0F5B4C' };
  const sunny: Ramp = { light: '#E3F78C', base: '#7FCF4E', deep: '#3FA457', shade: '#1F7A54' };

  // Bright, damp air in the middle of the clearing
  a.flat('M0 0H1600V760H0Z', a.linear([[0, '#86D6A2'], [0.28, '#BCEDC0'], [0.56, '#EEFBDB'], [1, '#CDF1CB']]));
  glow(a, 690, 250, 720, 430, '#FFFFEE', 1);

  // Steep mountains under a coat of trees, far away
  const peak = (x: number, w: number, h: number, seed: number) =>
    canopy(a, [[x - w, 620], [x - w * 0.8, 620 - h * 0.4], [x - w * 0.52, 620 - h * 0.86], [x - w * 0.1, 620 - h], [x + w * 0.34, 620 - h * 0.9], [x + w * 0.56, 620 - h * 0.62], [x + w * 0.8, 620 - h * 0.26], [x + w, 620]], 19, seed, 640, '#BFECDA', '#E9F9E0');
  peak(236, 150, 330, 2);
  peak(1126, 130, 280, 4);
  peak(1420, 180, 370, 7);
  peak(452, 140, 226, 3);

  // The waterfall between two cliffs
  const cliff = a.linear([[0, '#98DBC2'], [0.6, '#BDEAD3'], [1, '#E2F7DA']]);
  a.flat('M540 640C574 590 596 536 604 472C608 440 622 420 630 398C638 376 656 366 690 364C730 360 766 364 786 376V640Z', cliff);
  a.flat('M824 640V372C836 338 878 318 928 318C974 318 1002 336 1010 374C1016 408 1032 436 1036 478C1042 540 1066 592 1106 640Z', cliff);
  a.line('M650 422C648 480 640 530 618 590M706 406C708 470 700 520 696 580M752 410C756 450 750 500 752 556M880 380C876 440 884 500 880 570M938 370C942 440 936 490 944 560M986 394C992 450 992 500 1008 560', '#7CCDB4', 7, 0.3);
  const cover = '#8AD6AC';
  a.flat(drape([[592, 396], [700, 390], [800, 390]], [24, 40, 20, 34, 46, 22, 36, 26, 18]) + drape([[816, 366], [930, 364], [1030, 368]], [22, 40, 26, 50, 24, 38, 52, 22, 42, 28]), cover);
  canopy(a, [[600, 404], [636, 372], [700, 354], [792, 368]], 15, 3, 400, cover, cover, '#B4EAC2');
  canopy(a, [[822, 360], [868, 326], [926, 306], [988, 326], [1030, 372]], 17, 8, 374, cover, cover, '#B4EAC2');
  a.flat('M776 384C782 368 794 362 806 364C820 362 830 370 834 386C838 460 844 540 856 632H754C766 540 772 460 776 384Z', a.linear([[0, '#F6FFFD'], [0.4, '#D9F7F6'], [1, '#FFFFFF']]));
  a.line('M790 382C790 460 784 530 778 600M822 382C826 450 830 530 838 600M806 374V470', '#FFFFFF', 8, 0.95);
  a.line('M798 400C798 460 796 510 792 550M814 430C816 490 820 540 822 580M784 440C783 470 780 500 778 520', '#8EDDE2', 5, 0.5);

  // The jungle on both sides
  canopy(a, [[-60, 400], [160, 456], [360, 512], [520, 566], [640, 612]], 30, 5, 740, '#A0DDB2', '#DDF5C8', '#CBF1C6');
  canopy(a, [[970, 612], [1080, 570], [1220, 516], [1400, 450], [1680, 380]], 30, 6, 740, '#A0DDB2', '#DDF5C8', '#CBF1C6');
  const faint = stamp(a, 'faint', (b) => palmCrown(b, 0, 0, 100, hazed('leaf', [air, 0.42])));
  for (const [x, y, s, h] of [[352, 430, 0.86, 130], [1140, 452, 0.76, 130], [470, 516, 0.6, 90], [1066, 524, 0.5, 80]] as const) {
    a.line(`M${x + 8} ${y + h}Q${x - 6} ${y + h * 0.5} ${x} ${y}`, '#A3C79A', 11 * s);
    faint(`translate(${x} ${y}) scale(${s})`);
  }
  canopy(a, [[-60, 290], [140, 376], [290, 474], [420, 556], [520, 622]], 46, 9, 760, '#63C288', '#BFEBA8', '#9ADE98');
  canopy(a, [[1100, 622], [1190, 556], [1320, 464], [1450, 360], [1690, 250]], 46, 14, 760, '#63C288', '#BFEBA8', '#9ADE98');
  canopy(a, [[-60, 200], [60, 330], [160, 470], [230, 600]], 54, 21, 760, '#3FA873', '#A4DE95', '#6FC884');
  canopy(a, [[1420, 600], [1480, 470], [1560, 330], [1690, 200]], 54, 23, 760, '#3FA873', '#A4DE95', '#6FC884');
  mist(a, 610, 170, '#F6FFE6', 0.8);

  // The clearing, with the pool of the waterfall
  land(a, [[-10, 606], [260, 612], [560, 620], [860, 622], [1160, 616], [1400, 608], [1610, 600]], 800, [[0, '#DCF5A4'], [1, '#8ED372']], { color: '#F6FFD2', width: 9 });
  const pool = 'M768 618C748 632 704 642 654 654C592 670 586 694 652 706C736 720 886 720 966 706C1030 694 1028 670 968 654C918 642 868 632 850 618Z';
  a.line(pool, '#F6FFD8', 13);
  a.flat(pool, a.linear([[0, '#F4FFFC'], [0.3, '#A8ECE6'], [1, '#43BFCB']]));
  a.flat('M706 664q50 -7 100 0q-50 -2 -100 0ZM846 672q44 -6 88 0q-44 -2 -88 0ZM742 692q60 -8 120 0q-60 -2 -120 0ZM898 694q34 -5 68 0q-34 -2 -68 0ZM654 682q30 -5 60 0q-30 -2 -60 0Z', '#FFFFFF', 0.85);
  glow(a, 808, 620, 170, 40, '#FFFFFF', 1);
  a.flat([[748, 634, 20, 8], [772, 629, 24, 13], [800, 625, 30, 18], [832, 627, 27, 15], [858, 632, 22, 10], [880, 637, 16, 6]].map(([x, y, rx, ry]) => ellipse(x, y, rx, ry)).join(''), '#FFFFFF');
  // Water lilies: Zeros with a slice missing
  for (const [x, y, k] of [[684, 694, 1], [724, 702, 0.7], [650, 684, 0.6]] as const) {
    a.dot(x + 1, y + 3, 20 * k, 6 * k, '#2A9DB0', 0.6);
    a.flat(`M${x} ${y}L${x + 19 * k} ${y - 2 * k}A${20 * k} ${6.4 * k} 0 1 1 ${x + 8 * k} ${y - 6 * k}Z`, a.linear([[0, '#B4EC83'], [1, '#5BC566']]));
  }
  a.flat('M674 692C668 684 672 678 676 676C678 680 680 684 680 688C682 680 685 675 688 672C692 678 693 684 692 688C694 684 698 680 702 678C704 684 702 690 694 694C688 697 680 697 674 692Z', '#FF9FC4');
  for (const [x, y, w, h] of [[604, 672, 50, 26], [640, 660, 34, 18], [1000, 668, 56, 32], [1032, 684, 34, 18]] as const) boulder(a, x, y, w, h, hazed(STONE, [air, 0.3]));

  // Sun rays
  for (const [x, w, reach, opacity] of [[300, 80, 760, 0.5], [470, 130, 730, 0.56], [700, 70, 640, 0.44], [860, 120, 620, 0.4]] as const) beam(a, x, w, reach * 0.6, reach, '#FFFFE4', opacity);

  // What is left of a city that was built with Zeros and Ones
  pillar(a, 482, 668, 40, 116, false, [air, 0.3]);
  pillar(a, 402, 694, 54, 240, true, [air, 0.14]);
  pillar(a, 292, 730, 64, 206, false, [air, 0.14]);
  explorerHat(a, 296, 522, 0.82);
  tufts(a, [[252, 738, 0.9], [338, 740, 0.8], [368, 700, 0.7], [442, 700, 0.8], [456, 674, 0.5], [512, 673, 0.6], [1084, 712, 0.8], [1448, 712, 0.9]], '#4DB35C', 0.95);
  blossoms(a, [[232, 724], [350, 728], [356, 700], [526, 676], [1022, 716], [1462, 706]], 0.5, '#FFB347', '#E57A24', '#FFF3B8');
  const small = stamp(a, 'small', (b) => broadLeaf(b, [0, 0], -56, 150, 27, 14, hazed('leaf', [air, 0.14])));
  for (const [x, y, sx, sy, turn] of [[1418, 708, 0.9, 0.9, 6], [1424, 708, 1, 1, -26], [1094, 702, -0.74, 0.74, 4], [1090, 706, -0.68, 0.68, 30]] as const) small(`translate(${x} ${y}) scale(${sx} ${sy}) rotate(${turn})`);
  stoneGate(a, 1262, 520, [air, 0.14]);

  // The level clearing in front
  land(a, [[-10, 734], [260, 740], [560, 746], [860, 748], [1100, 738], [1300, 724], [1460, 720], [1610, 722]], 900, [[0, '#B4E674'], [0.4, '#74CB5F'], [1, '#379E58']], { color: '#F0FFB6', width: 11 }, () => {
    glow(a, 760, 772, 560, 70, '#F8FFBC', 0.75);
    for (const [x, y, rx, ry] of [[420, 818, 150, 26], [690, 862, 190, 28], [1080, 832, 170, 26]] as const) glow(a, x, y, rx, ry, '#F0FFB0', 0.46);
  });
  // Round stepping stones to the gate
  for (const [x, y, w] of [[1196, 736, 48], [1138, 752, 56], [1066, 772, 66], [976, 798, 80], [868, 832, 98], [742, 878, 122]] as const) {
    a.dot(x + w * 0.05, y + w * 0.09, w * 0.56, w * 0.19, '#2C8F55', 0.5);
    bead(a, x, y, w * 0.5, w * 0.16, STONE);
    a.raw(`<ellipse cx="${x - 1}" cy="${y - 1}" rx="${round(w * 0.27)}" ry="${round(w * 0.082)}" fill="none" stroke="${STONE.deep}" stroke-width="${round(w * 0.045)}" opacity=".45"/>`);
  }

  // Two giants with roots like walls
  const wood: Ramp = { light: '#C99566', base: '#8F6142', deep: '#664536', shade: '#46302B' };
  glow(a, 70, 800, 260, 26, '#0F5B4C', 0.5);
  mass(a, 'M-60 -20H64C74 160 66 360 84 520C96 630 130 716 214 790C172 804 128 792 98 770C92 796 60 816 10 820H-60Z', wood, 16, () => {
    a.line('M10 40C22 220 4 420 24 600C30 680 50 740 86 772M44 300C40 440 50 560 70 640M-20 200C-8 400 -24 600 -4 800', wood.shade, 9, 0.35);
  });
  glow(a, 1560, 770, 200, 22, '#0F5B4C', 0.5);
  mass(a, 'M1660 -20H1556C1548 180 1556 360 1540 520C1530 620 1504 700 1440 764C1476 776 1510 766 1534 746C1546 770 1580 784 1660 784Z', wood, 14, () => a.line('M1604 60C1592 240 1608 420 1586 600C1580 680 1566 720 1540 746M1572 300C1576 440 1562 540 1550 620', wood.shade, 9, 0.35));

  // Lianas with a few orchids
  liana(a, [[250, -20], [330, 74], [470, 112], [610, 70], [680, -20]], 9, bark, leaf, 24, 30);
  liana(a, [[1360, -20], [1296, 60], [1180, 84], [1090, 40], [1060, -20]], 8, bark, leaf, 22, 30);
  liana(a, [[212, -20], [220, 120], [208, 250], [222, 352]], 7, forest, leaf, 26, 26);
  liana(a, [[1410, -20], [1402, 90], [1414, 196], [1404, 270]], 7, forest, leaf, 24, 26);
  blossoms(a, [[428, 112], [552, 96], [1214, 84], [1130, 62]], 0.86, '#FFB3D1', '#E45C99', '#FFE08A');

  // Big leaves frame the picture
  broadLeaf(a, [-30, 60], 62, 420, 74, 40, dark, [0.4, 0.66]);
  broadLeaf(a, [-20, -10], 28, 430, 78, 90, dark, [0.36, 0.62]);
  broadLeaf(a, [120, -60], 48, 330, 62, 60, sunny, [0.5]);
  broadLeaf(a, [1640, 90], 122, 400, 72, 40, dark, [0.42, 0.7]);
  broadLeaf(a, [1620, -20], 156, 400, 76, 100, dark, [0.36, 0.62]);
  broadLeaf(a, [1510, -70], 126, 300, 58, 40, sunny, [0.5]);

  const shade = stamp(a, 'shade', (b) => monstera(b, forest));
  const bright = stamp(a, 'bright', (b) => monstera(b, leaf));
  const frond = stamp(a, 'frond', (b) => fern(b, [0, 0], -58, 210, 40, 60, forest));
  frond('translate(150 920)');
  frond('translate(1440 920) scale(-.96 .96)');
  for (const [draw, x, y, turn, s] of [[shade, 20, 900, -100, 2.2], [shade, 40, 900, -30, 2.2], [bright, 20, 910, -66, 2.3], [bright, 1580, 910, -114, 2.3], [shade, 1560, 900, -152, 2.2]] as const) draw(`translate(${x} ${y}) rotate(${turn}) scale(${s})`);
  const pink = stamp(a, 'pink', (b) => hibiscus(b, RAMPS.pink));
  const coral = stamp(a, 'coral', (b) => hibiscus(b, RAMPS.coral));
  coral('translate(206 858) scale(.78) rotate(-10)');
  pink('translate(118 806) scale(.62) rotate(20)');
  coral('translate(1392 866) scale(.7) rotate(24)');
  pink('translate(1470 818) scale(.6)');
  tufts(a, [[340, 866, 1.2], [560, 886, 1.2], [1250, 862, 1.1], [1120, 890, 1.3], [470, 776, 0.6], [980, 766, 0.6]], '#2E9E5B', 0.8);
});

/* ---------- Under the sea ---------- */

/** A sea plant like a ribbon that sways in the water. (x, y) is its foot. */
function ribbon(x: number, y: number, h: number, w: number, sway: number, phase: number): string {
  const middle = (t: number) => x + sway * t * sin(t * 4.4 + phase);
  const side = (k: number) => [0, 0.18, 0.38, 0.58, 0.78].map((t): Point => [middle(t) + (k * w * (0.62 + 0.38 * sin(PI * min(1, t * 1.2)))) / 2, y - h * t]);
  const tip: Point = [middle(1), y - h];
  return neat(`${smoothLine([...side(-1), tip])}${onwards([tip, ...side(1).reverse()])}Z`);
}

/** Kelp: a long stem whose leaves hang on little air balls. `points` run from the ground up. */
function kelp(a: Art, points: Point[], size: number, r: Ramp) {
  const stops = along(points, Math.round(lengthOf(points) / (size * 0.62))).slice(1);
  const leafAt = ([x, y]: Point, side: number, k: number) => {
    const s = size * k;
    return `M${pair([x, y])}q${round(side * s * 0.16)} ${round(-s * 0.5)} ${round(side * s * 0.6)} ${round(-s * 0.56)}q${round(side * s * 0.5)} ${round(-s * 0.06)} ${round(side * s * 0.66)} ${round(-s * 0.5)}q${round(side * s * 0.1)} ${round(s * 0.62)} ${round(-side * s * 0.32)} ${round(s * 0.84)}q${round(-side * s * 0.44)} ${round(s * 0.24)} ${round(-side * s * 0.94)} ${round(s * 0.22)}Z`;
  };
  const row = (from: number, side: number) => stops.filter((_, i) => i % 2 === from).map((one, i) => leafAt(one, side, 0.8 + ((i * 7) % 5) * 0.09)).join('');
  a.flat(neat(row(0, 1)), a.linear([[0, r.base], [1, r.deep]]));
  a.line(neat(smoothLine(points)), r.deep, size * 0.13);
  a.flat(neat(row(1, -1)), a.linear([[0, mix(r.base, r.light, 0.5)], [1, r.base]]));
  specks(a, stops, size * 0.26, mix(r.light, r.base, 0.35));
}

/** Points and lines of a coral that branches again and again. One path for every thickness. */
function branches(x: number, y: number, height: number, depth: number, spread: number, seed: number): string[] {
  const roll = dice(seed);
  const levels: string[] = Array.from({ length: depth }, () => '');
  const grow = (px: number, py: number, angle: number, length: number, level: number) => {
    if (level === depth) return;
    const bend = angle + roll(-14, 14);
    const [ex, ey] = [px + cos((angle * PI) / 180) * length, py + sin((angle * PI) / 180) * length];
    const [mx, my] = [px + cos((bend * PI) / 180) * length * 0.55, py + sin((bend * PI) / 180) * length * 0.55];
    levels[level] += `M${Math.round(px)} ${Math.round(py)}Q${Math.round(mx)} ${Math.round(my)} ${Math.round(ex)} ${Math.round(ey)}`;
    const arms = level === 0 ? [-1.15, -0.35, 0.4, 1.2] : [-1, 0.9];
    for (const arm of arms) grow(ex, ey, angle + arm * spread * roll(0.75, 1.2), length * roll(0.68, 0.86), level + 1);
  };
  grow(x, y, -90, height * 0.26, 0);
  return levels;
}

/** Sea fans: nets of thin branches, 280 high. The branches are stored once, every fan has its own colours. */
function seaFans(a: Art, seed: number, spread = 30) {
  const levels = branches(0, 0, 280, 6, spread, seed).map((d) => a.def((id) => `<path id="${id}" d="${d}"/>`));
  const draw = (level: number, color: string, width: number, more = '') => `<use href="#${levels[level]}" stroke="${color}" stroke-width="${round(width)}"${more}/>`;
  /** (x, y) is the foot. A second fan stands in the shadow of the first one. */
  return (x: number, y: number, s: number, r: Ramp, flip: 1 | -1 = 1) => {
    const fan = a.def((id) => `<g id="${id}" fill="none">${levels.map((_, i) => draw(i, mix(r.deep, r.base, i / 5), max(3.6, 15 * 0.74 ** i))).join('')}${[0, 1, 2, 3].map((i) => draw(i, r.light, max(1.5, 4.8 * 0.76 ** i), ' opacity=".6" transform="translate(-2 -1)"')).join('')}</g>`);
    a.raw(`<use href="#${fan}" opacity=".42" transform="translate(${x + 8 * s} ${y}) scale(${round(-94 * s * flip) / 100} ${round(97 * s) / 100})"/><use href="#${fan}" transform="translate(${x} ${y}) scale(${s * flip} ${s})"/>`);
  };
}

/** A coral with thick round fingers. */
function fingerCoral(a: Art, x: number, y: number, height: number, r: Ramp, seed: number) {
  branches(x, y, height, 4, 34, seed).forEach((d, i) => a.tube(d, height * 0.13 * 0.86 ** i, r, { gloss: i < 3 }));
}

/** Sponges like organ pipes: Ones with an open top. Pipes are `[x, width, height, lean]`. */
function pipes(a: Art, x: number, y: number, s: number, r: Ramp, list: readonly (readonly [number, number, number, number])[]) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    for (const [dx, w, h, lean] of list) {
      a.group(`translate(${dx} 0) rotate(${lean})`, () => {
        const half = w / 2;
        mass(a, neat(`M${-half * 0.72} 6C${-half * 0.8} ${-h * 0.4} ${-half * 0.86} ${-h * 0.7} ${-half} ${-h}H${half}C${half * 0.86} ${-h * 0.7} ${half * 0.8} ${-h * 0.4} ${half * 0.72} 6Z`), r, w * 0.15, () => specks(a, [[-w * 0.1, -h * 0.3], [w * 0.16, -h * 0.52], [-w * 0.16, -h * 0.68]], w * 0.13, r.deep, 0.45));
        a.dot(0, -h, half, half * 0.36, mix(r.light, r.base, 0.3));
        a.dot(0, -h + half * 0.05, half * 0.7, half * 0.22, r.shade);
      });
    }
  });
}

/** Round corals with winding grooves, like a brain. (x, y) is the middle of the foot. */
function brainCorals(a: Art) {
  const worm = (k: number, bumps: number) => smoothLine(Array.from({ length: bumps * 4 + 1 }, (_, i): Point => {
    const turn = PI * (0.96 + (1.08 * i) / (bumps * 4));
    const far = k + 0.062 * sin((i * PI) / 2 + 0.6);
    return [cos(turn) * 100 * far, sin(turn) * 90 * far];
  }));
  const grooves = a.def((id) => `<path id="${id}" d="${neat(worm(0.9, 6) + worm(0.68, 5) + worm(0.45, 4) + worm(0.22, 2))}" fill="none" stroke-width="8.5" stroke-dasharray="62 24" opacity=".6"/>`);
  return (x: number, y: number, rx: number, ry: number, r: Ramp) => a.group(`translate(${x} ${y})`, () => {
    mass(a, neat(`M${-rx} 0C${-rx * 1.06} ${-ry * 0.7} ${-rx * 0.56} ${-ry} 0 ${-ry}C${rx * 0.56} ${-ry} ${rx * 1.06} ${-ry * 0.7} ${rx} 0C${rx * 0.7} ${ry * 0.16} ${-rx * 0.7} ${ry * 0.16} ${-rx} 0Z`), r, rx * 0.11, () => a.raw(`<use href="#${grooves}" stroke="${r.deep}" transform="scale(${rx / 100} ${round((ry / 90) * 100) / 100})"/>`));
    a.shine(-rx * 0.42, -ry * 0.78, rx * 0.15, ry * 0.07, -30, 0.55);
  });
}

/** A sea anemone: many soft fingers with round tips. */
function anemone(a: Art, x: number, y: number, s: number, r: Ramp, tip: string) {
  const fingers = [-78, -62, -47, -33, -20, -7, 7, 20, 33, 47, 62, 78].map((turn, i): [string, Point] => {
    const [dx, dy] = [sin((turn * PI) / 180), -cos((turn * PI) / 180)];
    const reach = 62 + (i % 3) * 10;
    const end: Point = [dx * reach * 1.1 + (i % 2 ? 5 : -5), dy * reach - 22];
    return [`M${pair([dx * 20, dy * 8 - 20])}Q${pair([dx * reach * 0.9, dy * reach * 0.4 - 16])} ${pair(end)}`, end];
  });
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.tube(fingers.filter((_, i) => i % 2 === 0).map(([d]) => d).join(''), 14, { ...r, base: mix(r.base, r.deep, 0.45), light: r.base }, { gloss: false });
    lump(a, 'M-30 -30C-34 -12 -36 -4 -40 2C-20 10 20 10 40 2C36 -4 34 -12 30 -30Z', r, 7);
    a.tube(fingers.filter((_, i) => i % 2 === 1).map(([d]) => d).join(''), 14, r);
    specks(a, fingers.map(([, end]) => end), 17, tip);
  });
}

/** A giant clam that shows its pearl: a Zero that shines. (x, y) is the middle of its foot. */
function clam(a: Art, x: number, y: number, s: number) {
  const shell: Ramp = { light: '#FFF1E4', base: '#F7BFA9', deep: '#CF7E8E', shade: '#8E4C78' };
  a.shadow(x + 14 * s, y + 2 * s, 150 * s, 26 * s, 0.5, '#23305F');
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    // The open lid, seen from inside
    mass(a, 'M-104 -62C-126 -84 -124 -116 -104 -124C-100 -146 -76 -156 -60 -148C-48 -166 -20 -170 -6 -156C8 -172 38 -168 50 -150C68 -158 92 -146 96 -124C116 -116 122 -86 104 -62C60 -44 -60 -44 -104 -62Z', { light: '#FFE3E8', base: '#F2A9C0', deep: '#C0689B', shade: '#7F3F86' }, 7, () => {
      a.line('M-84 -68C-96 -88 -100 -104 -98 -116M-46 -62C-54 -92 -58 -120 -58 -140M-2 -60V-148M42 -62C48 -92 52 -120 50 -142M82 -68C92 -88 96 -104 94 -116', '#C0689B', 6, 0.5);
      glow(a, 0, -60, 120, 80, '#FFF6D8', 0.75);
    });
    a.dot(0, -52, 100, 22, '#7F3F86');
    a.flat('M-100 -56C-84 -76 -62 -58 -46 -70C-28 -82 -14 -62 2 -72C20 -84 34 -62 50 -72C70 -80 84 -62 100 -56C70 -24 -70 -24 -100 -56Z', a.linear([[0, '#A98BFF'], [1, '#6B4BD8']]));
    glow(a, 0, -70, 90, 70, '#FFF9E0', 0.8);
    a.ball(0, -70, 27, 27, { light: '#FFFFFF', base: '#FFF4F4', deep: '#DCC3E8', shade: '#A98BC8' }, { shade: 0.1 });
    a.dot(9, -58, 10, 6, '#BDF3FF', 0.7, -30);
    mass(a, 'M-112 -52C-104 -42 -92 -40 -82 -48C-72 -36 -54 -34 -44 -44C-32 -32 -12 -32 -2 -42C10 -32 30 -32 42 -44C52 -34 70 -36 80 -48C92 -40 104 -42 112 -52C112 -20 72 6 0 6C-72 6 -112 -20 -112 -52Z', shell, 8, () => a.line('M-78 -40C-70 -22 -54 -8 -36 2M-42 -36C-38 -20 -28 -6 -16 4M-2 -34V4M40 -36C36 -20 28 -6 16 4M76 -40C70 -22 54 -8 36 2', shell.deep, 6, 0.5));
    a.shine(-74, -26, 14, 5, 34, 0.6);
  });
}

/** The gate of a sunken city: two Ones that carry half a Zero. (x, y) is the middle of its foot. */
function sunkenArch(a: Art, x: number, y: number, r: Ramp, weed: Ramp) {
  a.group(`translate(${x} ${y}) rotate(-3)`, () => {
    const bow = 'M-134 -150A134 134 0 0 1 134 -150H84A84 84 0 0 0 -84 -150Z';
    const key = 'M-20 -232L-26 -292C-14 -300 14 -300 26 -292L20 -232Z';
    const [left, right] = [-107, 107].map((px) => ({ shaft: roundRect(px - 23, -140, 46, 148, 4), head: roundRect(px - 34, -158, 68, 26, 8) }));
    // The thickness of the stone, on the side away from the light
    const front = a.def((id) => `<path id="${id}" d="${bow}${key}${left.shaft}${left.head}${right.shaft}${right.head}"/>`);
    for (const k of [1, 0.5]) a.raw(`<use href="#${front}" fill="${r.shade}" transform="translate(${16 * k} ${2 * k})"/>`);
    for (const { shaft, head } of [left, right]) {
      mass(a, shaft, r, 6, () => {
        const rings = (dy: number) => [-100, -58, -16].map((one) => `M${shaft === left.shaft ? -131 : 83} ${one + dy}q24 6 48 0`).join('');
        a.line(rings(0), r.shade, 4, 0.45);
        a.line(rings(4), r.light, 2.4, 0.5);
      });
      lump(a, head, r, 5);
    }
    mass(a, bow, r, 6, () => {
      const spokes = (turn: number) => [-160, -138, -116, -64, -42, -20].map((one) => ((one + turn) * PI) / 180).map((one) => `M${round(cos(one) * 86)} ${round(-150 + sin(one) * 86)}L${round(cos(one) * 132)} ${round(-150 + sin(one) * 132)}`).join('');
      a.line(spokes(1.6), r.light, 2.4, 0.5);
      a.line(spokes(0), r.shade, 4, 0.45);
    });
    lump(a, key, r, 5);
    a.raw(`<circle cy="-266" r="9" fill="none" stroke="${r.shade}" stroke-width="5" opacity=".6"/>`);
    mass(a, drape([[-136, -168], [-120, -214], [-84, -258], [-36, -284]], [40, 62, 38, 50, 24]), weed, 5);
    mass(a, drape([[62, -270], [104, -238], [128, -196]], [26, 48, 30]), weed, 5);
  });
}

/** An old anchor that leans in the sand. */
function anchor(a: Art, x: number, y: number, s: number, turn: number, r: Ramp) {
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => {
    a.tube('M0 -150V-10', 17, r);
    a.tube('M-46 -128H46', 13, r);
    a.tube('M-70 -52C-64 -14 -34 2 0 2C34 2 64 -14 70 -52', 17, r);
    lump(a, 'M-88 -42L-74 -82L-48 -46C-60 -52 -74 -50 -88 -42Z', r, 5);
    lump(a, 'M88 -42L74 -82L48 -46C60 -52 74 -50 88 -42Z', r, 5);
    a.ring(0, -172, 21, 21, 9, r);
    specks(a, [[-46, -128], [46, -128]], 20, r.base);
  });
}

/** Rock of the reef: a lumpy shape with cracks. */
function reefRock(a: Art, d: string, r: Ramp, cracks: string) {
  mass(a, d, r, 13, () => {
    a.line(cracks, r.shade, 6, 0.4);
    a.group('translate(3 5)', () => a.line(cracks, r.light, 3, 0.35));
  });
}

/** A starfish. */
function seaStar(a: Art, x: number, y: number, size: number, r: Ramp, turn: number) {
  a.group(`translate(${x} ${y}) scale(1 .74) rotate(${turn})`, () => {
    const arm = (k: number, reach: number): Point => [round(sin(k * 0.6283) * reach), round(-cos(k * 0.6283) * reach)];
    lump(a, blob(Array.from({ length: 10 }, (_, k) => arm(k, k % 2 ? size * 0.46 : size)), 1), r, size * 0.16);
    specks(a, [0, 2, 4, 6, 8].flatMap((k) => [arm(k, size * 0.36), arm(k, size * 0.64)]), size * 0.13, '#FFFFFF', 0.7);
  });
}

/** A bottle with a rolled letter inside. Somebody far away has sent it. (x, y) is its middle on the sand. */
function letterBottle(a: Art, x: number, y: number, s: number, turn: number, sand: string, ground: string) {
  glow(a, x + 10 * s, y + 20 * s, 130 * s, 18 * s, '#1D4A7C', 0.55);
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => {
    lump(a, roundRect(82, -11, 24, 22, 6), { light: '#FFE0A8', base: '#D9A05B', deep: '#A8703C', shade: '#6F4328' }, 4);
    const glass = 'M-84 -20C-84 -30 -76 -36 -66 -36H20C38 -36 44 -15 60 -14H84V14H60C44 15 38 36 20 36H-66C-76 36 -84 30 -84 20Z';
    a.flat(glass, a.linear([[0, '#D6FFF0', 0.75], [0.45, '#7FE0CF', 0.55], [1, '#2E9C9C', 0.8]]));
    a.group('rotate(-5)', () => {
      lump(a, roundRect(-62, -17, 92, 34, 8), { light: '#FFFDF2', base: '#FFF0CF', deep: '#E3C08F', shade: '#A98058' }, 5);
      a.dot(30, 0, 7, 15, '#E3C08F');
      a.dot(30, 0, 4, 9, '#A98058');
      a.flat(roundRect(-26, -18, 13, 36, 3), RAMPS.red.base);
    });
    a.line(glass, '#E9FFF8', 3.4, 0.7);
    a.line('M-66 -25H8', '#FFFFFF', 7, 0.85);
  });
  a.flat(`M${round(x - 124 * s)} ${round(y + 66 * s)}C${round(x - 92 * s)} ${round(y + 20 * s)} ${round(x - 50 * s)} ${round(y + 12 * s)} ${round(x - 20 * s)} ${round(y + 24 * s)}C${round(x + 20 * s)} ${round(y + 18 * s)} ${round(x + 76 * s)} ${round(y + 26 * s)} ${round(x + 116 * s)} ${round(y + 66 * s)}Z`, a.linear([[0, sand], [0.9, ground], [1, ground, 0]]));
}

/** A sea shell like a turret: a Zero that winds upwards. (x, y) is the middle of its foot. */
function turretShell(a: Art, x: number, y: number, s: number, turn: number, paint: Paint) {
  const r = hazed(paint);
  glow(a, x + 6 * s, y + 2 * s, 60 * s, 9 * s, '#1D4A7C', 0.5);
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => {
    mass(a, 'M-40 0C-48 -20 -36 -34 -22 -36C-22 -52 -12 -60 -6 -62C-4 -74 2 -84 8 -88C12 -80 18 -72 16 -60C24 -54 28 -46 26 -34C40 -28 46 -14 38 0Q0 12 -40 0Z', r, 6, () => {
      a.line('M-44 -20Q0 -8 44 -22M-28 -44Q0 -34 30 -46M-12 -66Q2 -60 20 -68', r.deep, 5, 0.65);
    });
  });
}

const underwater = scene('bg-underwater', (a) => {
  const roll = dice(43);
  const deep = '#12649E';
  const seaFan = seaFans(a, 3);
  const brainCoral = brainCorals(a);
  const blade = stamp(a, 'blade', (b) => b.flat(ribbon(0, 0, 100, 19, 20, 1), b.linear([[0, '#33AAB8'], [1, '#257FA6']])));
  const { pink, purple, yellow, orange, coral, turquoise } = RAMPS;

  // Water: light above, deep and quiet in the middle
  a.flat('M0 0H1600V900H0Z', a.linear([[0, '#1A6DBA'], [0.2, '#1365AA'], [0.5, '#0F5B97'], [0.78, '#0D5490'], [1, '#0A4A84']]));
  glow(a, 520, -60, 860, 400, '#46CBE6', 0.32);
  glow(a, 812, 500, 560, 270, '#1C9DBB', 0.55);
  glow(a, 812, 560, 200, 180, '#46CFD6', 0.3);

  // Far away: rocks like towers and the last columns of a city
  a.flat('M-20 760V300C20 280 52 296 60 340C66 380 84 392 116 396C150 402 160 440 158 480C158 516 188 520 214 530C250 544 252 590 262 620C290 634 330 640 350 660L380 760Z', a.linear([[0, '#17639F'], [1, '#1B7BAC']]));
  a.flat('M1620 760V230C1580 214 1548 236 1544 280C1540 330 1516 336 1492 346C1462 360 1466 410 1464 446C1460 484 1424 488 1404 504C1376 526 1384 570 1366 602C1340 620 1290 632 1270 660L1230 760Z', a.linear([[0, '#17639F'], [1, '#1B7BAC']]));
  a.flat(`${[[486, 470, 26], [548, 540, 24], [1096, 500, 26], [1160, 430, 28]].map(([x, y, w]) => roundRect(x - w / 2, y, w, 700 - y, 4) + roundRect(x - w * 0.8, y - 10, w * 1.6, 16, 6)).join('')}${roundRect(1078, 416, 104, 20, 6)}`, a.linear([[0, '#1A6CA6'], [1, '#1F84B0']]));
  a.flat([[300, 690, 230, 22, 20, 1], [334, 700, 190, 20, -16, 2], [1310, 690, 250, 22, -20, 3], [1272, 700, 180, 20, 16, 1], [1344, 700, 200, 20, 14, 2]].map(([x, y, h, w, sway, phase]) => ribbon(x, y, h, w, sway, phase)).join(''), a.linear([[0, '#1C78AC'], [1, '#1F86B0']]));

  // Light falls from the surface
  for (const [x, w, lean, reach, opacity] of [[250, 60, 300, 680, 0.16], [390, 120, 380, 760, 0.2], [600, 70, 330, 660, 0.18], [740, 130, 420, 720, 0.17], [980, 70, 380, 620, 0.13]] as const) beam(a, x, w, lean, reach, '#A6F4FF', opacity);
  a.flat('M-10 -10H1610V20C1500 44 1440 10 1340 26C1230 44 1180 14 1070 24C960 36 900 62 780 40C680 22 610 52 510 58C400 62 340 26 240 34C140 44 70 20 -10 36Z', '#8BE6F7', 0.11);
  a.flat('M-10 -10H1610V6C1480 24 1400 -2 1290 10C1170 22 1090 2 980 12C880 22 800 34 690 20C590 8 520 30 420 30C310 30 260 8 150 16C90 20 40 8 -10 16Z', '#D8FBFF', 0.17);

  // The sea floor behind, with the gate half in the sand and gardens of coral at its feet
  const meadow = (from: number, to: number, count: number, seed: number) => {
    const wind = dice(seed);
    for (let i = 0; i < count; i++) blade(`translate(${Math.round(from + ((to - from) * i) / (count - 1) + wind(-8, 8))} 668) scale(${i % 2 ? '' : '-'}.8 ${round(wind(4, 9.4)) / 10})`);
  };
  meadow(360, 600, 13, 5);
  meadow(1020, 1250, 12, 8);
  land(a, [[-10, 640], [260, 648], [560, 650], [860, 646], [1160, 652], [1400, 646], [1610, 636]], 900, [[0, '#3C97AE'], [1, '#4488A2']], { color: '#7FD3D8', width: 8, opacity: 0.6 });
  glow(a, 812, 676, 320, 44, '#9FF0DF', 0.5);
  glow(a, 850, 690, 220, 22, '#0F3A72', 0.5);
  const old: Ramp = { light: '#8AD3DD', base: '#4699B6', deep: '#2F74A0', shade: '#1E5288' };
  sunkenArch(a, 806, 680, old, { light: '#6BE0B8', base: '#2FAA98', deep: '#1D7F8A', shade: '#125A78' });
  a.flat('M604 716C640 680 690 666 730 674C760 680 776 694 806 694C836 694 850 672 890 664C940 656 1000 680 1034 716Z', a.linear([[0, '#74C6C2'], [0.6, '#549FAF'], [1, '#4A90A7', 0]]));
  const near: Haze = [deep, 0.2];
  seaFan(640, 706, 0.44, hazed(yellow, near), -1);
  pipes(a, 590, 706, 0.44, hazed(pink, near), [[-44, 46, 118, -8], [44, 44, 94, 9], [0, 54, 160, 1]]);
  brainCoral(676, 712, 34, 27, hazed(orange, near));
  brainCoral(530, 706, 30, 23, hazed(turquoise, near));
  fingerCoral(a, 962, 712, 92, hazed(coral, near), 5);
  pipes(a, 1010, 708, 0.36, hazed(purple, near), [[-44, 46, 100, -8], [44, 44, 130, 9], [0, 54, 176, 1]]);
  brainCoral(918, 714, 28, 21, hazed(yellow, near));
  const bed = a.linear([[0, '#63B4BB'], [0.5, '#4A95AA'], [1, '#4389A3', 0]]);
  a.flat('M486 726C500 704 530 700 560 705C590 696 620 704 650 702C680 704 704 706 724 726ZM878 728C894 708 920 706 950 706C980 698 1010 702 1032 706C1046 708 1056 716 1062 728Z', bed);
  lump(a, roundRect(1050, 670, 78, 36, 11), old, 6);
  a.dot(1052, 688, 9, 18, old.deep);

  // The level sand in front, where the light of the waves dances
  land(a, [[-10, 716], [260, 726], [560, 738], [860, 740], [1180, 730], [1440, 720], [1610, 712]], 900, [[0, '#D6DDB2'], [0.32, '#9CC0AE'], [1, '#37738F']], { color: '#F3FAD2', width: 10, opacity: 0.8 }, () => {
    glow(a, 760, 776, 480, 62, '#FFF3C2', 0.66);
    for (const [x, y, rx, ry] of [[520, 806, 130, 16], [700, 838, 170, 18], [960, 816, 150, 16], [1080, 852, 120, 14]] as const) glow(a, x, y, rx, ry, '#F6FFDC', 0.45);
    a.line('M300 772q50 -9 100 0t100 0M1080 772q46 -9 92 0t92 0M360 862q60 -10 120 0t120 0M1040 878q54 -10 108 0t108 0M690 886q50 -9 100 0t100 0M620 800q40 -7 80 0t80 0', '#4C8D9D', 4, 0.4);
  });

  // An anchor that a ship has lost
  glow(a, 424, 782, 110, 14, '#1D4A7C', 0.55);
  anchor(a, 404, 768, 0.86, -24, { light: '#8FA2E0', base: '#4A5CA6', deep: '#33427F', shade: '#232E63' });
  a.flat('M306 800C326 768 372 758 404 768C440 760 486 768 506 798Z', a.linear([[0, '#D5DEB4'], [0.66, '#B4CBB0'], [1, '#A6C4AF', 0]]));
  a.line('M334 782C350 766 378 764 404 771C436 766 466 770 482 782', '#F1F8D2', 4, 0.7);

  const rock: Ramp = { light: '#8FA0EE', base: '#4E62C0', deep: '#36459A', shade: '#253070' };

  // The reef on the left
  kelp(a, [[120, 780], [104, 640], [126, 500], [100, 372], [118, 270]], 50, hazed('forest', [deep, 0.45]));
  kelp(a, [[36, 800], [60, 620], [26, 440], [58, 260], [30, 90]], 62, hazed('forest', [deep, 0.12]));
  seaFan(206, 790, 1, hazed(pink, [deep, 0.06]));
  pipes(a, 104, 770, 1, yellow, [[-44, 46, 118, -8], [44, 44, 104, 9], [0, 54, 166, 1]]);
  reefRock(a, 'M-20 920V738C0 712 44 706 74 726C98 708 142 716 156 748C190 746 222 768 224 800C262 810 290 850 296 920Z', rock, 'M20 744C40 770 36 800 62 820M150 760C140 790 160 812 150 840');
  a.flat([[150, 900, 120, 22, 14, 1], [176, 906, 90, 20, -12, 2], [124, 906, 86, 18, -10, 3]].map(([x, y, h, w, sway, phase]) => ribbon(x, y, h, w, sway, phase)).join(''), a.linear([[0, '#8FEBC0'], [1, '#1FA08E']]));
  fingerCoral(a, 50, 900, 190, orange, 8);
  brainCoral(232, 884, 66, 62, coral);
  anemone(a, 330, 884, 0.66, turquoise, '#FFC9DF');

  // The reef on the right
  kelp(a, [[1480, 780], [1500, 640], [1478, 500], [1504, 380]], 50, hazed('forest', [deep, 0.45]));
  kelp(a, [[1572, 800], [1546, 640], [1578, 470], [1548, 300], [1574, 150]], 62, hazed('forest', [deep, 0.12]));
  seaFan(1438, 806, 0.95, { light: '#D9C4FF', base: '#9B6BFF', deep: '#7443E0', shade: '#47249E' }, -1);
  pipes(a, 1532, 770, 0.94, pink, [[-44, 46, 104, -8], [44, 44, 130, 9], [0, 54, 176, 1]]);
  reefRock(a, 'M1620 920V734C1596 712 1560 712 1540 734C1512 720 1478 732 1470 762C1438 764 1420 786 1422 812C1390 826 1376 860 1372 920Z', rock, 'M1580 742C1560 770 1572 800 1550 822M1476 776C1490 800 1476 820 1490 846');
  fingerCoral(a, 1560, 904, 170, coral, 4);
  a.flat([[1462, 904, 104, 20, -12, 1], [1490, 906, 78, 18, 12, 2], [1436, 906, 72, 17, 10, 3]].map(([x, y, h, w, sway, phase]) => ribbon(x, y, h, w, sway, phase)).join(''), a.linear([[0, '#8FEBC0'], [1, '#1FA08E']]));
  clam(a, 1290, 868, 0.84);
  seaStar(a, 1128, 858, 24, orange, 12);
  seaStar(a, 616, 868, 19, coral, -16);
  letterBottle(a, 930, 848, 0.62, -9, '#A3C8B6', '#4C8597');
  turretShell(a, 742, 880, 0.5, 14, { light: '#FFF1E4', base: '#FFC9B0', deep: '#DE8E8C', shade: '#8E4C78' });
  for (const [x, y, w, h] of [[392, 890, 34, 16], [424, 894, 20, 10], [1186, 890, 28, 14], [716, 890, 22, 10]] as const) boulder(a, x, y, w, h, hazed(rock, ['#7FB0AE', 0.3]));

  // Tiny life that drifts in the light, and bubbles
  specks(a, Array.from({ length: 34 }, (): Point => [roll(330, 1250), roll(120, 600)]), 3.4, '#C9F8FF', 0.4);
  const bubble = stamp(a, 'bubble', (b) => {
    b.dot(0, 0, 20, 20, b.radial([[0, '#BFF4FF', 0.05], [0.7, '#BFF4FF', 0.14], [1, '#E6FCFF', 0.6]]));
    b.line('M-13 -3A13 13 0 0 1 -4 -13', '#FFFFFF', 4, 0.95);
    b.dot(8, 9, 3, 2, '#FFFFFF', 0.6, -40);
  });
  for (const [x, y, k] of [[1296, 742, 0.36], [1316, 690, 0.6], [1290, 624, 0.44], [1322, 566, 0.8], [1300, 484, 0.5], [1330, 420, 0.34], [250, 520, 0.5], [282, 452, 0.86], [256, 384, 0.4], [290, 318, 0.6], [268, 232, 0.36], [1012, 600, 0.3], [1030, 552, 0.44], [1010, 494, 0.26], [1038, 440, 0.34], [1236, 250, 0.4], [1262, 196, 0.6], [440, 196, 0.36], [414, 140, 0.5], [586, 610, 0.26], [604, 566, 0.36]] as const) bubble(`translate(${x} ${y}) scale(${k})`);
});

/* ---------- Farm ---------- */

/** Clouds with many round heads and a flat base. (x, y) is the middle of the base. */
function cumulus(a: Art, x: number, y: number, s: number, haze?: Haze, flip = false) {
  const r = hazed('snow', haze);
  const heads = a.radial([[0, '#FFFFFF', 0.9], [0.5, '#FFFFFF', 0.45], [1, '#FFFFFF', 0]], 0.44, 0.4, 0.56);
  a.group(`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`, () => {
    mass(a, CLOUD, { ...r, light: r.base }, 15, () => {
      for (const [hx, hy, hr] of [[-146, -20, 44], [72, -68, 46], [-112, -60, 48], [-22, -80, 62], [124, -22, 44]] as const) a.dot(hx, hy, hr, hr, heads);
    }, [flip ? 0.4 : -0.4, -1]);
  });
}

/** A red barn with its silo: a big One with a round cap. (x, y) is the middle of the front of the barn. */
function barn(a: Art, x: number, y: number, s: number, haze: Haze) {
  const [red, snow, roof, metal, dark] = [hazed('red', haze), hazed('snow', haze), hazed('metal', haze), hazed({ light: '#FFF6DE', base: '#EADBC0', deep: '#C3A78F', shade: '#94796F' }, haze), hazed('bark', haze)];
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    // Silo
    mass(a, 'M112 4V-168C112 -214 184 -214 184 -168V4Z', metal, 9, () => {
      a.line('M108 -140q40 10 80 0M108 -104q40 10 80 0M108 -68q40 10 80 0M108 -32q40 10 80 0', metal.shade, 3.4, 0.4);
      a.flat('M106 -168C106 -220 190 -220 190 -168Q148 -156 106 -168Z', a.linear([[0, roof.light], [0.5, roof.base], [1, roof.deep]], 20));
    });
    a.line('M106 -168Q148 -156 190 -168', roof.shade, 4, 0.45);
    // The long side of the barn and its roof
    a.flat('M40 -84H118V4H40Z', a.linear([[0, red.deep], [1, mix(red.deep, red.shade, 0.4)]]));
    a.line('M66 -80V4M92 -80V4', red.shade, 3, 0.35);
    a.flat('M-2 -168H82L112 -124L128 -78H52Z', a.linear([[0, roof.light], [0.4, roof.base], [1, roof.deep]], 60));
    a.line('M24 -166L74 -80M52 -166L100 -80', roof.deep, 3, 0.45);
    // The front
    mass(a, 'M-62 4V-86L-46 -128L0 -166L46 -128L62 -86V4Z', red, 6, () => a.line('M-42 -140V4M-21 -150V4M0 -170V4M21 -150V4M42 -140V4', red.deep, 3, 0.4));
    a.line('M-70 -80L-50 -130L0 -171L50 -130L70 -80', snow.deep, 13);
    a.line('M-71 -82L-51 -131L-1 -173L49 -132L69 -82', snow.base, 10);
    a.flat(ellipse(0, -116, 17, 17), snow.base);
    a.flat(ellipse(0, -116, 11.5, 11.5), dark.deep);
    a.flat('M-30 4V-64H30V4Z', snow.base);
    a.flat('M-24 4V-58H-2V4ZM2 4V-58H24V4Z', a.linear([[0, red.base], [1, red.deep]]));
    a.line('M-23 -56L-3 2M-3 -56L-23 2M3 -56L23 2M23 -56L3 2', snow.base, 4);
  });
}

/** A round hay bale. Its front is a Zero that is rolled up inside. (x, y) is its foot. */
function hayBale(a: Art, x: number, y: number, r: number, haze?: Haze, shade = '#2C7A46') {
  const hay = hazed({ light: '#FFEFA8', base: '#F3C955', deep: '#D29536', shade: '#9A6426' }, haze);
  glow(a, x + r * 0.5, y, r * 2, r * 0.26, shade, 0.5 * (1 - (haze?.[1] ?? 0)));
  a.group(`translate(${x} ${y - r}) scale(${round(r / 6) / 10})`, () => {
    mass(a, 'M-6 -60H50C86 -60 104 -34 104 0C104 34 86 60 50 60H-6Z', hay, 9, () => a.line('M20 -58C44 -40 48 40 24 60M52 -60C78 -40 82 38 58 60M0 -38H84M14 22H96M10 -8H100', hay.deep, 3.6, 0.4));
    mass(a, ellipse(-6, 0, 46, 60), { ...hay, base: mix(hay.base, hay.light, 0.3) }, 5, () => {
      const spiral = Array.from({ length: 26 }, (_, i): Point => [-6 + cos(i * 0.72) * (4 + i * 1.5), sin(i * 0.72) * (5 + i * 1.98)]);
      a.line(smoothLine(spiral.map(([px, py]): Point => [round(px), round(py)])), hay.deep, 4.4, 0.62);
    });
    a.shine(-24, -36, 9, 4, -34, 0.5);
  });
}

/** The head of a sunflower, 100 wide: two rows of petals around a brown Zero full of seeds. */
function sunflowerHead(b: Art) {
  const petal = (turn: number, reach: number, w: number) => {
    const [ux, uy] = [cos((turn * PI) / 180), sin((turn * PI) / 180)];
    const at = (along: number, side: number) => `${round(ux * along - uy * side)} ${round(uy * along + ux * side)}`;
    return `M${at(18, -w * 0.7)}C${at(reach * 0.6, -w * 1.5)} ${at(reach * 0.86, -w * 0.8)} ${at(reach, 0)}C${at(reach * 0.86, w * 0.8)} ${at(reach * 0.6, w * 1.5)} ${at(18, w * 0.7)}Z`;
  };
  const row = (count: number, from: number, reach: number, w: number) => Array.from({ length: count }, (_, i) => petal(from + (i * 360) / count, reach + (i % 3) * 1.6, w)).join('');
  b.flat(row(15, 12, 52, 7.4), b.linear([[0, '#F9A825'], [1, '#E07A14']], 60));
  b.flat(row(15, 0, 47, 6.6), b.linear([[0, '#FFE566'], [0.55, '#FFC928'], [1, '#F9A21A']], 60));
  b.dot(1, 1.5, 24, 24, '#5A2F22');
  b.dot(0, 0, 23, 23, b.radial([[0, '#7A4630'], [0.55, '#8F5636'], [0.8, '#6B3B28'], [1, '#54301F']], 0.42, 0.38, 0.62));
  specks(b, Array.from({ length: 34 }, (_, i): Point => [cos(i * 2.4) * sqrtOf(i) * 3.45, sin(i * 2.4) * sqrtOf(i) * 3.45]), 2.6, '#D99A54', 0.8);
}
const sqrtOf = (i: number) => Math.sqrt(i + 0.4);

/** Stem and leaves of a sunflower. The head is stamped on top. */
function sunflowerStem(a: Art, x: number, y: number, h: number, lean: number, w: number, r: Ramp) {
  const top: Point = [x + lean, y - h];
  a.tube(`M${x} ${y}C${round(x - lean * 0.4)} ${round(y - h * 0.4)} ${round(x + lean * 0.4)} ${round(y - h * 0.7)} ${pair(top)}`, w, r, { gloss: false });
  for (const [t, side, size] of [[0.3, 1, 1], [0.44, -1, 0.92], [0.62, 1, 0.74]] as const) {
    const [px, py] = [x + lean * t * t, y - h * t];
    const s = w * 6.4 * size;
    a.flat(`M${round(px)} ${round(py)}C${round(px + side * s * 0.2)} ${round(py - s * 0.66)} ${round(px + side * s * 0.72)} ${round(py - s * 0.62)} ${round(px + side * s)} ${round(py - s * 0.12)}C${round(px + side * s * 0.66)} ${round(py + s * 0.26)} ${round(px + side * s * 0.24)} ${round(py + s * 0.22)} ${round(px)} ${round(py)}Z`, a.linear([[0, side > 0 ? r.light : mix(r.base, r.light, 0.4)], [0.5, r.base], [1, r.deep]]));
    a.line(`M${round(px)} ${round(py)}Q${round(px + side * s * 0.5)} ${round(py - s * 0.26)} ${round(px + side * s * 0.86)} ${round(py - s * 0.12)}`, r.deep, w * 0.26, 0.6);
  }
  return top;
}

/** A wooden fence: Ones in the ground and two rails. `line` runs along the feet. */
function railFence(a: Art, line: Point[], posts: number, h: number, w: number, r: Ramp) {
  const feet = along(line, posts - 1);
  const rail = (k: number) => neat(smoothLine(feet.map(([x, y]): Point => [x, y - h * k])));
  a.tube(rail(0.74), w * 0.62, r);
  a.tube(rail(0.36), w * 0.62, r);
  a.tube(feet.map(([x, y]) => `M${Math.round(x)} ${Math.round(y)}v${-h}`).join(''), w, r);
}

/** Rows of round plants on a hill, like strings of beads. `rows` are lines, the nearer ones come first. */
function rows(a: Art, lines: string[], size: number, r: Ramp, ground: string) {
  const d = lines.join('');
  const beads = (color: string, k: number, dx: number, dy: number) => a.raw(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${round(size * k)}" stroke-linecap="round" stroke-dasharray=".1 ${round(size * 0.92)}"${dx || dy ? ` transform="translate(${round(dx)} ${round(dy)})"` : ''}/>`);
  a.line(d, ground, size * 1.24, 0.45);
  beads(r.deep, 1, 0, 0);
  beads(r.base, 0.8, -size * 0.07, -size * 0.1);
  beads(r.light, 0.34, -size * 0.18, -size * 0.24);
}

/** A tree with a round crown made of several heads. (x, y) is its foot. */
function roundTree(a: Art, x: number, y: number, s: number, paint: Paint, haze: Haze) {
  const [r, trunk] = [hazed(paint, haze), hazed('bark', haze)];
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.dot(20, 1, 58, 8, r.shade, 0.4);
    a.tube('M0 2V-60', 15, trunk, { gloss: false });
    mass(a, 'M-20 -42C-58 -36 -72 -78 -50 -98C-60 -136 -20 -162 8 -146C44 -152 66 -118 54 -92C72 -66 48 -36 18 -42C6 -36 -8 -36 -20 -42Z', r, 11, () => {
      for (const [hx, hy, hr] of [[-26, -112, 30], [16, -122, 26], [-34, -72, 22], [18, -74, 26]] as const) a.dot(hx, hy, hr, hr, a.radial([[0, r.light, 0.8], [1, r.light, 0]], 0.42, 0.38, 0.6));
    });
  });
}

/** An old windmill far away: a round tower and four Ones that turn in the wind. (x, y) is its foot. */
function windmill(a: Art, x: number, y: number, s: number, haze: Haze) {
  const [wall, cap, sail] = [hazed('snow', haze), hazed('orange', haze), hazed({ light: '#FFFFFF', base: '#FFF3DC', deep: '#D7B99A', shade: '#A5806B' }, haze)];
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    mass(a, 'M-30 4L-21 -92H21L30 4Q0 12 -30 4Z', wall, 7, () => {
      a.flat('M-9 8V-18A9 9 0 0 1 9 -18V8Z', cap.shade);
      a.dot(0, -56, 7, 8, cap.shade, 0.8);
    });
    lump(a, 'M-27 -88C-27 -124 27 -124 27 -88Q0 -80 -27 -88Z', cap, 6);
    a.group('translate(-2 -98) rotate(24)', () => {
      const blade = (turn: number) => `<g transform="rotate(${turn})"><path d="M4 -10H20V-74H4Z" fill="${sail.base}"/><path d="M4 -26H20M4 -42H20M4 -58H20M12 -10V-74" stroke="${sail.deep}" stroke-width="2"/><path d="M2 0V-76" stroke="${cap.shade}" stroke-width="4.4" stroke-linecap="round"/></g>`;
      a.raw([0, 90, 180, 270].map(blade).join(''));
      a.dot(0, 0, 7, 7, cap.deep);
    });
  });
}

/** A watering can that waters the smallest sunflower. (x, y) is the middle of its foot. */
function wateringCan(a: Art, x: number, y: number, s: number, paint: Paint) {
  const r = hazed(paint);
  a.shadow(x + 8 * s, y, 70 * s, 11 * s, 0.4, '#1E6B45');
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.tube('M34 -70C74 -84 82 -30 40 -20', 9, r);
    a.tube('M-24 -78C-20 -112 26 -112 30 -78', 9, r);
    a.tube('M-36 -26C-62 -34 -70 -62 -88 -84', 14, r);
    mass(a, 'M-40 -72H40L46 -6C46 6 -46 6 -46 -6Z', r, 8, () => a.line('M-46 -20Q0 -8 48 -20', r.deep, 4, 0.5));
    a.dot(0, -72, 40, 10, r.deep);
    a.dot(1, -70, 33, 7, r.shade);
    a.group('translate(-92 -88) rotate(-38)', () => {
      lump(a, 'M-7 10L-22 -8H22L7 10Z', r, 3);
      a.dot(0, -8, 22, 7, r.light);
      specks(a, [[-12, -8], [-4, -10], [4, -10], [12, -8], [-6, -6], [6, -6]], 3, r.shade, 0.8);
    });
    a.shine(-22, -48, 6, 14, 6, 0.55);
  });
}

/** Rubber boots of somebody who went home for breakfast. (x, y) is the foot between them. */
function rubberBoots(a: Art, x: number, y: number, s: number, paint: Paint) {
  const r = hazed(paint);
  a.shadow(x + 14 * s, y, 70 * s, 10 * s, 0.4, '#1E6B45');
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    for (const [dx, dy] of [[30, -7], [-22, 0]] as const) {
      a.group(`translate(${dx} ${dy})`, () => {
        mass(a, 'M-20 -84H18L20 -36C40 -34 54 -24 54 -4H-22C-24 -30 -18 -56 -20 -84Z', r, 7);
        a.flat(roundRect(-25, -8, 82, 11, 5), r.shade);
        a.dot(-1, -84, 19.5, 6, r.light);
        a.dot(-0.5, -83.4, 15, 4, r.shade);
        a.shine(-8, -58, 4, 14, 2, 0.6);
      });
    }
  });
}

/** A basket full of apples. (x, y) is the middle of its foot. */
function appleBasket(a: Art, x: number, y: number, s: number) {
  const wicker: Ramp = { light: '#FFE0A8', base: '#D9A05B', deep: '#A8703C', shade: '#6F4328' };
  a.shadow(x + 8 * s, y + 2 * s, 82 * s, 13 * s, 0.45, '#1E6B45');
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.tube('M-54 -56C-50 -138 50 -138 54 -56', 8, wicker);
    for (const [ax, ay, paint] of [[-30, -66, 'red'], [32, -68, 'yellow'], [2, -80, 'red'], [-14, -58, 'leaf'], [20, -56, 'red']] as const) a.ball(ax, ay, 20, 19, paint);
    a.line('M3 -97q2 -8 8 -11M-29 -83q0 -8 5 -12', RAMPS.bark.deep, 4);
    mass(a, 'M-62 -56H62L50 -4C50 4 -50 4 -50 -4Z', wicker, 8, () => {
      const weave = (dy: number, shift: number) => Array.from({ length: 8 }, (_, i) => `M${-66 + shift + i * 19} ${dy}q7 -6 14 0`).join('');
      a.line(weave(-40, 0) + weave(-26, 9) + weave(-12, 0), wicker.deep, 5, 0.65);
    });
    a.tube('M-62 -56H62', 11, wicker);
  });
}

/** Daisies and poppies in one go: `[x, y, size]`. */
function meadowFlowers(a: Art, points: readonly (readonly [number, number, number])[], petal: string, shade: string, heart: string) {
  const ringOf = ([x, y, s]: readonly [number, number, number], k: number, lift: number) => Array.from({ length: 6 }, (_, i) => ellipse(x + cos(i * 1.047 + x) * 7.4 * s, y - lift * s + sin(i * 1.047 + x) * 5.4 * s, 5.6 * s * k, 4.6 * s * k)).join('');
  a.line(points.map(([x, y, s]) => `M${x} ${y}q${round(2 * s)} ${round(10 * s)} 0 ${round(22 * s)}`).join(''), RAMPS.forest.base, 3);
  a.flat(points.map((one) => ringOf(one, 1, -1)).join(''), shade);
  a.flat(points.map((one) => ringOf(one, 0.94, 0.6)).join(''), petal);
  a.flat(points.map(([x, y, s]) => ellipse(x, y - 0.6 * s, 4.6 * s, 3.9 * s)).join(''), heart);
}

const farm = scene('bg-farm', (a) => {
  const dawn = '#FFF2D0';
  const { forest, leaf } = RAMPS;

  // A morning sky, the sun has just come over the hills
  a.flat('M0 0H1600V700H0Z', a.linear([[0, '#74C0F8'], [0.3, '#A9DAFB'], [0.52, '#E0F1F2'], [0.66, '#FFF0C8'], [0.78, '#FFE1A6']]));
  glow(a, 380, 420, 760, 460, '#FFF6D2', 0.95);
  const ray = a.linear([[0, '#FFFBE0', 0.4], [1, '#FFFBE0', 0]], 0);
  for (let i = 0; i < 9; i++) a.group(`translate(380 420) rotate(${-172 + i * 20})`, () => a.flat('M60 -8L760 -58V58L60 8Z', ray));
  glow(a, 380, 420, 190, 190, '#FFF3A8', 0.95);
  a.dot(380, 420, 56, 56, a.linear([[0, '#FFFBE0'], [1, '#FFD968']]));
  cumulus(a, 1190, 176, 0.78, ['#9ADAFF', 0.12]);
  cumulus(a, 700, 120, 0.46, ['#9ADAFF', 0.2], true);
  cumulus(a, 1500, 300, 0.5, ['#BFE6FA', 0.24], true);

  // Blue hills far away, then a long row of trees
  land(a, [[-10, 494], [180, 464], [380, 496], [620, 508], [860, 476], [1080, 496], [1320, 452], [1610, 476]], 700, [[0, '#A9D6D6'], [1, '#E6F1CF']]);
  land(a, [[-10, 520], [240, 500], [520, 520], [800, 514], [1100, 516], [1360, 490], [1610, 508]], 700, [[0, '#B9DFC0'], [1, '#E2F2C2']]);
  canopy(a, [[-60, 526], [200, 512], [420, 530], [640, 534], [860, 524], [1060, 530], [1240, 512], [1440, 504], [1680, 514]], 14, 4, 640, '#93CBB4', '#CDE8BE');

  // Rolling fields: wheat, lavender, green rows and the hill of the barn
  const wheat = [[-10, 560], [180, 536], [380, 552], [560, 590], [740, 650]] as Point[];
  land(a, wheat, 760, [[0, '#FFE58E'], [1, '#F2C65A']], { color: '#FFF6C4', width: 8 }, () => {
    a.line([18, 40, 66, 96].map((dy) => smoothLine(wheat.map(([x, y]): Point => [x, y + dy]))).join(''), '#E2AC45', 5, 0.4);
    a.line(along(wheat, 96).map(([x, y], i) => `M${Math.round(x)} ${Math.round(y + 24 + ((i * 37) % 76))}v-10`).join(''), '#FFF3B4', 4, 0.75);
  });
  const lavender = [[-10, 604], [140, 592], [320, 606], [480, 640], [640, 700]] as Point[];
  land(a, lavender, 780, [[0, '#C5E48A'], [1, '#8DC865']], { color: '#F0FBC2', width: 7 }, () => {
    rows(a, along(lavender, 14).map(([x, y]) => `M${Math.round(x - 60 + (x - 300) * 0.34)} 752L${Math.round(x)} ${Math.round(y + 12)}`), 17, { light: '#E6D5FF', base: '#B79BF2', deep: '#8A6BD6', shade: '#5B459C' }, '#7FB45E');
  });
  land(a, [[980, 640], [1140, 578], [1320, 540], [1480, 532], [1610, 544]], 760, [[0, '#CDE98A'], [1, '#8FCB62']], { color: '#F0FBBE', width: 8 }, () => {
    rows(a, [[1090, 1170, 580], [1170, 1230, 566], [1252, 1290, 556], [1336, 1350, 547], [1422, 1410, 544], [1510, 1470, 543], [1600, 1530, 546]].map(([foot, top, y]) => `M${foot} 730L${top} ${y}`), 19, hazed(leaf, [dawn, 0.18]), '#6DB452');
  });
  windmill(a, 1396, 540, 1.02, [dawn, 0.36]);
  land(a, [[340, 712], [520, 650], [680, 596], [840, 566], [1010, 580], [1180, 640], [1340, 706]], 800, [[0, '#D3EE93'], [1, '#93D06C']], { color: '#F8FFD2', width: 9 }, () => a.line('M620 760C640 690 690 630 752 590M1100 760C1080 690 1040 630 990 590M540 760C570 700 620 650 680 612M1180 760C1160 700 1120 650 1070 610', '#A9DC7C', 14, 0.6));
  roundTree(a, 672, 602, 0.7, forest, [dawn, 0.3]);
  roundTree(a, 1040, 596, 0.78, forest, [dawn, 0.26]);
  roundTree(a, 1098, 616, 0.56, leaf, [dawn, 0.24]);
  a.flat(ellipse(866, 592, 170, 12), '#5FA84C', 0.45);
  barn(a, 806, 588, 1.06, [dawn, 0.18]);
  tufts(a, [[746, 596, 0.5], [762, 598, 0.36], [856, 597, 0.46], [886, 598, 0.36], [934, 597, 0.5], [996, 597, 0.44]], '#6DB452');

  // The level meadow in front, with the lane to the barn
  land(a, [[-10, 700], [240, 690], [520, 700], [800, 708], [1080, 702], [1360, 692], [1610, 698]], 900, [[0, '#C3EA78'], [0.4, '#86D264'], [1, '#46AA55']], { color: '#F6FFC0', width: 11 }, () => glow(a, 560, 750, 620, 80, '#FFFBC4', 0.7));
  const lane = 'M782 591C784 616 742 630 726 656C708 688 764 704 772 734C782 778 700 826 600 910H1010C1010 850 980 790 926 744C884 708 838 692 838 662C838 636 846 616 832 591Z';
  a.clip(lane, () => {
    a.flat(lane, a.linear([[0, '#FFEFC4'], [0.5, '#F8D79C'], [1, '#EDBE80']]));
    a.line('M838 591C850 616 842 636 842 662C842 692 888 708 930 744C984 790 1014 850 1014 910', '#C98F55', 16, 0.5);
    a.line('M796 591C798 622 756 634 744 658C730 690 786 704 798 738C812 784 744 832 668 910M822 591C826 616 806 634 802 660C800 690 846 706 870 740C902 788 908 840 896 910', '#DDA868', 9, 0.55);
    a.line('M780 591C782 616 740 630 724 656C706 688 762 704 770 734C780 778 698 826 598 910', '#FFF8DC', 8, 0.8);
  });
  for (const [x, y, w, h] of [[828, 800, 26, 12], [776, 862, 34, 16], [812, 868, 18, 9], [944, 838, 22, 10]] as const) boulder(a, x, y, w, h, { light: '#FFF6E0', base: '#E9CDA2', deep: '#C49A6C', shade: '#8F6A4B' });

  const wood: Ramp = { light: '#FFF0D2', base: '#E8C795', deep: '#B98A5E', shade: '#855A40' };
  tufts(a, along([[20, 746], [260, 734], [520, 742], [690, 756]], 11).map(([x, y], i) => [Math.round(x + 24), Math.round(y + 4), 0.7 + (i % 3) * 0.14] as const), '#4DB05A');
  tufts(a, along([[1040, 758], [1240, 740], [1420, 732], [1600, 738]], 9).map(([x, y], i) => [Math.round(x + 24), Math.round(y + 4), 0.7 + (i % 3) * 0.14] as const), '#4DB05A');
  railFence(a, [[-20, 742], [260, 730], [520, 738], [690, 752]], 9, 76, 17, wood);
  railFence(a, [[1010, 754], [1220, 736], [1420, 728], [1620, 736]], 9, 76, 17, wood);
  meadowFlowers(a, [[420, 734, 1.1], [446, 746, 0.9], [604, 748, 1], [1176, 748, 1], [1206, 758, 0.8], [1300, 730, 1]], '#FF6B5E', '#D93A48', '#5C2A3C');
  meadowFlowers(a, [[392, 752, 0.8], [472, 736, 0.9], [580, 760, 0.8], [1040, 762, 0.9], [1328, 742, 0.8], [1240, 744, 0.9]], '#FFFFFF', '#CFE0EE', '#FFC22B');

  // The right corner: hay bales and the apples for the day
  hayBale(a, 1510, 846, 96);
  hayBale(a, 1362, 868, 72);
  appleBasket(a, 1250, 880, 0.72);
  rubberBoots(a, 1104, 810, 0.72, 'red');

  // The left corner: sunflowers, and the smallest one gets water
  const head = stamp(a, 'sun', sunflowerHead);
  for (const [x, y, h, lean, w, k, turn] of [[20, 900, 330, 20, 13, 1.5, 8], [236, 906, 216, 26, 10, 1.1, 14], [110, 910, 400, 16, 14, 1.75, 10], [180, 912, 296, 22, 12, 1.4, 16]] as const) {
    const [tx, ty] = sunflowerStem(a, x, y, h, lean, w, forest);
    glow(a, tx + 6, ty + 22 * k, 52 * k, 44 * k, '#0E5A3E', 0.34);
    head(`translate(${tx} ${ty}) rotate(${turn}) scale(${k} ${round(k * 0.96)})`);
  }
  a.shadow(330, 866, 46, 8, 0.35, '#1E6B45');
  a.flat('M286 868C296 846 364 846 374 868Q330 878 286 868Z', a.linear([[0, '#A66B45'], [1, '#6F4330']]));
  a.tube('M330 858Q327 832 332 806', 6, forest, { gloss: false });
  a.flat('M331 838C310 836 300 822 296 812C314 808 328 820 331 838ZM331 830C350 826 360 812 362 800C344 800 332 812 331 830Z', a.linear([[0, forest.light], [1, forest.base]]));
  head('translate(332 796) rotate(-12) scale(.5 .48)');
  wateringCan(a, 452, 872, 0.78, 'turquoise');

  meadowFlowers(a, [[560, 868, 1.4], [596, 884, 1.1], [1052, 880, 1.3], [1160, 872, 1.1]], '#FFFFFF', '#BFD8D0', '#FFC22B');
  tufts(a, [[534, 890, 1.2], [1020, 894, 1.1], [1180, 892, 1.2], [560, 786, 0.6], [1180, 790, 0.6]], '#2E9E5B', 0.8);
});

/* ---------- Winter ---------- */

/** Snow in the evening: white in the light, blue and violet in the shade. */
const SNOW: Ramp = { light: '#FFFFFF', base: '#F1F4FF', deep: '#BDC9F5', shade: '#8E9FE2' };

/** A window with warm light behind it. A round one is a Zero, a tall one a One. */
function warmWindow(a: Art, x: number, y: number, w: number, h: number, frame: string, kind: 'round' | 'arch' = 'arch') {
  const pane = kind === 'round' ? ellipse(x, y, w / 2, w / 2) : `M${round(x - w / 2)} ${round(y + h / 2)}V${round(y - h / 2 + w / 2)}A${round(w / 2)} ${round(w / 2)} 0 0 1 ${round(x + w / 2)} ${round(y - h / 2 + w / 2)}V${round(y + h / 2)}Z`;
  a.line(pane, frame, 7);
  a.flat(pane, a.linear([[0, '#FFFBD6'], [0.5, '#FFE07A'], [1, '#FFB547']]));
  a.line(kind === 'round' ? `M${x - w / 2} ${y}H${x + w / 2}M${x} ${y - w / 2}V${y + w / 2}` : `M${x} ${round(y - h / 2)}V${round(y + h / 2)}M${round(x - w / 2)} ${round(y + h * 0.06)}H${round(x + w / 2)}`, frame, 3.4);
}

/** Smoke of a stove: Zeros that grow while they rise and then fade away. */
function chimneySmoke(a: Art, x: number, y: number, s: number, color: string, opacity: number) {
  const puffs = [[2, -8, 9], [8, -26, 13], [0, -48, 17], [16, -74, 22], [42, -102, 26], [80, -124, 28]] as const;
  const layer = (k: number, dx: number, dy: number) => puffs.map(([px, py, r]) => ellipse(x + (px + dx * r) * s, y + (py + dy * r) * s, r * k * s, r * k * s)).join('');
  a.flat(layer(1, 0, 0), a.linear([[0, color, 0], [0.45, color, opacity * 0.5], [1, color, opacity * 0.85]]));
  a.flat(layer(0.62, -0.16, -0.2), a.linear([[0, color, 0], [0.5, color, opacity * 0.5], [1, color, opacity]]));
}

/** What all houses have in common is drawn once: snow, windows and chimney. Only the colours of wall and door change. */
type Trim = ReturnType<typeof stamp>;
type HousePaint = { wall: Paint; door: Paint; haze?: Haze };

/**
 * Houses with the gable to the front and thick snow on the roof. (x, y) is the middle of
 * the foot of the gable, a second wall runs to the back.
 */
function gableHouses(a: Art, haze: Haze) {
  const [snow, wood] = [hazed(SNOW, haze), hazed('bark', haze)];
  const trim: Trim = stamp(a, 'gable', (b) => {
    lump(b, roundRect(74, -232, 30, 74, 3), wood, 5);
    lump(b, 'M68 -230C68 -248 110 -248 110 -230C110 -222 68 -222 68 -230Z', snow, 4);
    warmWindow(b, 105, -50, 26, 36, mix(snow.base, snow.shade, 0.24));
    mass(b, 'M-6 -204C10 -212 80 -212 94 -200L158 -98C162 -78 138 -74 132 -88C122 -72 104 -70 98 -86C86 -68 68 -70 64 -88L62 -92Z', { ...snow, base: mix(snow.base, snow.deep, 0.42), light: snow.base }, 7);
    warmWindow(b, 0, -124, 26, 26, snow.base, 'round');
    warmWindow(b, -34, -54, 26, 40, snow.base);
    mass(b, neat(`${smoothLine([[-86, -92], [-46, -146], [-10, -200], [0, -208], [10, -200], [46, -146], [86, -92]])}C94 -78 78 -66 66 -78C58 -62 44 -76 46 -98C34 -92 24 -118 24 -132C14 -128 6 -152 0 -166C-6 -146 -14 -138 -22 -138C-26 -112 -34 -104 -44 -108C-46 -78 -58 -76 -66 -86C-74 -66 -94 -78 -86 -92Z`), snow, 6);
    lump(b, 'M-54 -30C-54 -40 -14 -40 -14 -30C-14 -24 -54 -24 -54 -30Z', snow, 3);
    lump(b, 'M-82 10C-78 -10 -60 -16 -44 -10C-28 -18 -6 -12 2 8Q-40 16 -82 10ZM48 8C52 -10 72 -16 88 -9C104 -18 132 -14 154 9Q90 16 48 8Z', snow, 4);
  });
  return (x: number, y: number, s: number, { wall, door, haze: air }: HousePaint) => {
    const [w, d] = [hazed(wall, air), hazed(door, air)];
    a.group(`translate(${x} ${y}) scale(${s})`, () => {
      a.flat('M50 -96H136V4H50Z', a.linear([[0, w.deep], [1, mix(w.deep, w.shade, 0.45)]]));
      mass(a, 'M-62 4V-104L0 -190L62 -104V4Z', w, 6, () => {
        a.line('M-60 -76H60M-60 -48H60M-60 -20H60M-44 -104H44', w.deep, 3, 0.4);
        a.flat('M-70 -96L0 -194L70 -96L62 -80L0 -164L-62 -80Z', w.shade, 0.34);
      });
      a.flat('M4 6V-50A21 21 0 0 1 46 -50V6Z', snow.base);
      a.flat('M9 6V-49A16 16 0 0 1 41 -49V6Z', a.linear([[0, d.light], [0.4, d.base], [1, d.deep]], 40));
      a.dot(35, -28, 2.8, 2.8, '#FFE07A');
    });
    trim(`translate(${x} ${y}) scale(${s})`);
  };
}

/** Long houses with the roof towards us. (x, y) is the middle of the foot. */
function longHouses(a: Art, haze: Haze) {
  const [snow, wood] = [hazed(SNOW, haze), hazed('bark', haze)];
  const roof: Trim = stamp(a, 'roof', (b) => {
    lump(b, roundRect(-82, -216, 32, 70, 3), wood, 5);
    lump(b, 'M-88 -214C-88 -232 -44 -232 -44 -214C-44 -206 -88 -206 -88 -214Z', snow, 4);
    warmWindow(b, -74, -44, 30, 42, snow.base);
    warmWindow(b, 72, -44, 30, 42, snow.base);
    for (const px of [-74, 72]) lump(b, `M${px - 22} -20C${px - 22} -30 ${px + 22} -30 ${px + 22} -20C${px + 22} -14 ${px - 22} -14 ${px - 22} -20Z`, snow, 3);
    mass(b, neat(`M-138 -98C-122 -140 -106 -180 -92 -194C-60 -206 60 -206 92 -194C106 -180 122 -140 138 -98C142 -78 118 -72 108 -86C98 -66 78 -68 70 -86C58 -70 38 -72 30 -88C16 -66 -6 -68 -14 -86C-26 -70 -46 -72 -54 -88C-66 -66 -84 -68 -92 -86C-104 -70 -142 -76 -138 -98Z`), snow, 8);
    lump(b, 'M-134 10C-130 -10 -108 -16 -90 -9C-70 -18 -36 -12 -26 8Q-80 16 -134 10ZM24 8C32 -10 56 -14 74 -8C94 -18 126 -14 134 10Q80 16 24 8Z', snow, 4);
  });
  // A little window in the roof
  const dormer: Trim = stamp(a, 'dormer', (b) => {
    warmWindow(b, 0, -134, 24, 24, snow.base, 'round');
    mass(b, 'M-44 -140C-30 -156 -14 -178 0 -186C14 -178 30 -156 44 -140C48 -128 34 -124 28 -134C18 -128 10 -140 0 -154C-10 -140 -18 -128 -28 -134C-34 -124 -48 -128 -44 -140Z', snow, 5);
  });
  return (x: number, y: number, s: number, { wall, door, haze: air }: HousePaint) => {
    const [w, d] = [hazed(wall, air), hazed(door, air)];
    const at = `translate(${x} ${y}) scale(${s})`;
    a.group(at, () => {
      mass(a, 'M-112 4V-96H112V4Z', w, 6, () => {
        a.line('M-112 -72H112M-112 -46H112M-112 -20H112', w.deep, 3, 0.4);
        a.flat('M-112 -98H112V-76H-112Z', w.shade, 0.34);
      });
      a.flat('M-24 6V-54A23 23 0 0 1 22 -54V6Z', snow.base);
      a.flat('M-18 6V-53A17 17 0 0 1 16 -53V6Z', a.linear([[0, d.light], [0.4, d.base], [1, d.deep]], 40));
      a.dot(10, -30, 2.8, 2.8, '#FFE07A');
    });
    roof(at);
    a.group(at, () => lump(a, 'M-30 -112V-148L0 -172L30 -148V-112Z', w, 4));
    dormer(at);
  };
}

/** One skirt of a fir: a cone with a hem of round tongues. */
function skirt(w: number, y: number, h: number, count: number, drop: number, sag = 0.14): string {
  const hem = Array.from({ length: count + 1 }, (_, i): Point => {
    const x = -w + (2 * w * i) / count;
    return [x, y + sag * w * (1 - (x / w) ** 2)];
  });
  let d = `M${-w} ${y}C${-w * 0.56} ${y - h * 0.24} ${-w * 0.2} ${y - h * 0.62} 0 ${y - h}C${w * 0.2} ${y - h * 0.62} ${w * 0.56} ${y - h * 0.24} ${w} ${y}`;
  for (let i = count - 1; i >= 0; i--) {
    const [[x0, y0], [x1, y1]] = [hem[i], hem[i + 1]];
    const long = drop * (0.82 + ((i * 5) % 3) * 0.16);
    d += `C${x1 - (x1 - x0) * 0.02} ${y1 + long * 1.2} ${x0 + (x1 - x0) * 0.02} ${y0 + long * 1.2} ${x0} ${i ? y0 + drop * 0.2 : y0}`;
  }
  return neat(`${d}Z`);
}

/** A fir with snow on every branch. (0, 0) is its foot, it is 400 high. `bulbs` hangs small lights on it. */
function firTree(b: Art, green: Ramp, snow: Ramp, trunk: Ramp, bulbs = false) {
  b.tube('M0 0V-60', 30, trunk, { gloss: false });
  const colors = ['#FF6B5E', '#FFD54F', '#4FC3F7', '#FF8AD1', '#7BE495'];
  [[-40, 132, 128, 8], [-118, 110, 116, 7], [-192, 86, 104, 6], [-258, 62, 92, 5], [-318, 38, 82, 4]].forEach(([y, w, h, count], tier) => {
    mass(b, skirt(w, y, h, count, 24), green, 8);
    mass(b, skirt(w * 0.82, y - h * 0.24, h * 0.76, count - 1, 17), snow, 6);
    if (!bulbs) return;
    const chain = Array.from({ length: count - 1 }, (_, i): Point => {
      const x = -w * 0.8 + (w * 1.6 * i) / (count - 2);
      return [x, y + 1 + (i % 2) * 4 + 0.13 * w * (1 - (x / w) ** 2)];
    });
    chain.forEach(([x, y0], i) => {
      const color = colors[(i + tier * 2) % 5];
      b.dot(x, y0, 15, 15, b.radial([[0, color, 0.65], [1, color, 0]]));
      b.dot(x, y0, 6, 6.6, color);
      b.dot(x - 1.8, y0 - 2, 2, 2, '#FFFFFF', 0.85);
    });
  });
}

/** A street lamp by the pond: a One that carries a shining Zero. (x, y) is its foot. */
function streetLamp(a: Art, x: number, y: number, s: number, haze?: Haze) {
  const [iron, snow] = [hazed('ink', haze), hazed(SNOW, haze)];
  glow(a, x, y - 128 * s, 110 * s, 110 * s, '#FFE59A', 0.85);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.tube('M0 -10V-104', 8, iron);
    lump(a, 'M-14 2C-14 -14 -8 -20 -6 -26H6C8 -20 14 -14 14 2Z', iron, 3);
    a.dot(0, -124, 19, 20, a.radial([[0, '#FFFFFF'], [0.5, '#FFF3B8'], [1, '#FFCB5C']], 0.45, 0.42, 0.6));
    a.flat('M-13 -106H13L9 -98H-9Z', iron.base);
    lump(a, 'M-20 -138C-18 -154 -8 -158 0 -158C8 -158 18 -154 20 -138C12 -132 -12 -132 -20 -138Z', snow, 3);
  });
}

/** One mountain full of snow: a sunny side, a blue side, and gullies. (0, 0) is the peak, it is 300 high and 440 wide. */
function snowPeak(b: Art, light: string, dark: string, air: string) {
  const down = 'L64 84Q72 100 88 108L128 178Q138 194 154 202L220 300';
  b.flat(`M-220 300L-158 206Q-148 190 -130 182L-94 124Q-86 108 -72 100L-18 12Q0 -16 18 12${down}Z`, b.linear([[0, light], [0.45, mix(light, air, 0.4)], [1, air]]));
  b.flat('M-70 102L-84 146L-66 172L-100 232L-78 214L-88 262L-46 192L-60 160L-52 128ZM-22 60L-34 92L-16 122L-44 176L-26 160L-30 196L-4 140L-18 104Z', b.linear([[0, dark, 0.55], [1, dark, 0]]));
  b.flat(`M2 -3Q10 -2 18 12${down}H36L6 246L40 196L-2 146L30 100L-4 58L10 30Z`, b.linear([[0, dark], [0.4, mix(dark, air, 0.35)], [1, air]]));
  b.flat('M46 78L58 120L46 150L80 206L70 232L112 290L92 214L100 190L66 132ZM112 172L120 204L110 226L142 272L130 218Z', b.linear([[0, light, 0.8], [1, light, 0]]));
}

/** Northern lights: many soft rays side by side on a wavy line. */
function aurora(a: Art, name: string, crest: Point[], count: number, w: number, h: number, color: string, opacity: number) {
  const ray = stamp(a, name, (b) => {
    const light = b.def((id) => `<radialGradient id="${id}" fx=".5" fy=".86"><stop stop-color="${color}" stop-opacity="${opacity}"/><stop offset=".4" stop-color="${color}" stop-opacity="${opacity * 0.5}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`);
    b.dot(0, -h * 0.36, w / 2, h / 2, `url(#${light})`);
  });
  along(crest, count).forEach(([x, y], i) => ray(`translate(${Math.round(x)} ${Math.round(y)}) rotate(${Math.round(6 * sin(i * 0.4))}) scale(1 ${round(0.82 + 0.3 * sin(i * 2.1) * sin(i * 0.7))})`));
}

/** A wooden sledge. (x, y) is the middle of its foot. */
function sledge(a: Art, x: number, y: number, s: number) {
  const wood: Ramp = { light: '#FFE3AE', base: '#E3A65C', deep: '#B0703C', shade: '#744628' };
  glow(a, x + 10 * s, y + 2 * s, 170 * s, 22 * s, '#5C74CF', 0.6);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.tube('M-104 -10H86C122 -10 128 -46 104 -58', 9, { light: wood.base, base: wood.deep, deep: wood.shade, shade: wood.shade }, { gloss: false });
    a.tube('M-60 -6V-44M0 -6V-44M58 -6V-44', 9, wood, { gloss: false });
    a.tube('M-112 0H92C134 0 140 -46 110 -60', 10, RAMPS.red);
    for (const [dy, w] of [[-58, 104], [-49, 108], [-40, 112]] as const) lump(a, roundRect(-w, dy, w * 1.9, 11, 5), wood, 3);
  });
}

/** Skates that wait at the pond, tied together. (x, y) is the foot of the first one. */
function skates(a: Art, x: number, y: number, s: number, paint: Paint) {
  const r = hazed(paint);
  glow(a, x + 26 * s, y + 4 * s, 90 * s, 12 * s, '#5C74CF', 0.6);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    for (const [dx, dy, turn] of [[46, -4, 8], [0, 0, -4]] as const) {
      a.group(`translate(${dx} ${dy}) rotate(${turn})`, () => {
        a.line('M-30 -2H44Q54 -2 54 -12M-16 -4V-20M26 -4V-20', '#8FA3D9', 6);
        a.line('M-30 -4H44', '#F4F8FF', 2.4);
        mass(a, 'M-26 -82H10L12 -52C28 -48 48 -44 48 -18H-24C-28 -40 -20 -58 -26 -82Z', r, 6, () => a.line('M4 -74L16 -78M4 -64L18 -68M6 -54L20 -60M14 -46L24 -54', '#FFFFFF', 3.4, 0.9));
        a.tube('M-28 -82H12', 11, SNOW, { gloss: false });
      });
    }
  });
}

/** A lantern in the snow. (x, y) is the middle of its foot. */
function lantern(a: Art, x: number, y: number, s: number) {
  glow(a, x, y - 4 * s, 170 * s, 34 * s, '#FFD67A', 0.85);
  glow(a, x, y - 46 * s, 110 * s, 110 * s, '#FFE08A', 0.7);
  const iron = RAMPS.ink;
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.line('M-14 -98C-14 -122 14 -122 14 -98', iron.base, 5);
    a.flat('M-24 -10L-21 -76H21L24 -10Z', a.radial([[0, '#FFFFFF'], [0.4, '#FFF0A8'], [1, '#FFB63E']], 0.5, 0.6, 0.62));
    a.flat('M-7 -10V-34Q0 -40 7 -34V-10Z', '#FFFDF2');
    a.flat('M0 -58C8 -48 8 -38 0 -36C-8 -38 -8 -48 0 -58Z', '#FF8A2B');
    a.line('M-24 -10L-21 -76M24 -10L21 -76M0 -76V-70', iron.base, 5);
    lump(a, 'M-26 -74C-22 -90 -10 -96 0 -100C10 -96 22 -90 26 -74Z', iron, 4);
    lump(a, roundRect(-29, -14, 58, 15, 6), iron, 3);
    lump(a, 'M-24 -84C-20 -96 -10 -102 0 -104C10 -102 20 -96 24 -84C14 -88 6 -80 -4 -86C-12 -80 -18 -82 -24 -84Z', SNOW, 3);
  });
}

/** A snowman that somebody will finish tomorrow: two big Zeros, the hat and the carrot wait in the snow. */
function unfinishedSnowman(a: Art, x: number, y: number, s: number) {
  glow(a, x + 26 * s, y + 2 * s, 170 * s, 24 * s, '#5C74CF', 0.65);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.ball(0, -70, 82, 78, SNOW, { shade: 0.12 });
    a.ball(4, -176, 56, 54, SNOW, { shade: 0.12 });
    a.tube('M-46 -140C-24 -122 30 -122 52 -142', 20, 'red');
    a.tube('M34 -130C44 -112 40 -92 48 -74', 18, 'red');
    a.line('M41 -74v12M48 -72v12M55 -74v12', RAMPS.red.deep, 4);
    specks(a, [[2, -96], [2, -66]], 13, RAMPS.ink.base);
  });
  const hat = RAMPS.purple;
  a.group(`translate(${x + 128 * s} ${y + 2 * s}) rotate(-14) scale(${s})`, () => {
    lump(a, 'M-54 0C-54 -14 54 -14 54 0C54 12 -54 12 -54 0Z', hat, 4);
    mass(a, 'M-34 -4L-30 -58C-28 -66 28 -66 30 -58L34 -4Q0 8 -34 -4Z', hat, 6, () => a.flat('M-40 -22Q0 -10 40 -22V0Q0 12 -40 0Z', RAMPS.yellow.base));
  });
  a.group(`translate(${x + 40 * s} ${y + 16 * s}) rotate(8) scale(${s})`, () => lump(a, 'M0 -8C22 -8 44 -2 58 2C44 8 22 12 0 10C-8 8 -8 -6 0 -8Z', RAMPS.orange, 4));
}

const winter = scene('bg-winter', (a) => {
  const dusk = '#B9C3F7';
  const gableHouse = gableHouses(a, [dusk, 0.16]);
  const longHouse = longHouses(a, [dusk, 0.16]);
  const roll = dice(77);
  const { red, orange, turquoise, blue, forest, bark } = RAMPS;

  // Blue hour: the sun has gone, its warmth is still at the horizon
  a.flat('M0 0H1600V720H0Z', a.linear([[0, '#86ABF2'], [0.22, '#9FB2F8'], [0.44, '#C6C0F9'], [0.6, '#EFCDEC'], [0.72, '#FFDCD6'], [0.82, '#FFE9CC']]));
  glow(a, 800, 560, 900, 240, '#FFF1D2', 0.8);
  aurora(a, 'rose', [[-40, 300], [220, 250], [500, 284], [780, 210], [1060, 250], [1340, 170], [1640, 230]], 30, 130, 260, '#FFA6E8', 0.34);
  aurora(a, 'mint', [[-40, 210], [180, 160], [440, 214], [700, 140], [960, 184], [1240, 100], [1640, 150]], 34, 120, 300, '#8CFFDA', 0.46);
  specks(a, Array.from({ length: 24 }, (): Point => [roll(40, 1560), roll(16, 250)]), 4, '#FFFFFF', 0.9);
  specks(a, Array.from({ length: 8 }, (): Point => [roll(40, 1560), roll(16, 200)]), 7, '#FFFFFF', 0.95);
  glow(a, 1190, 150, 170, 170, '#FFFFFF', 0.6);
  a.dot(1190, 150, 46, 46, a.radial([[0, '#FFFFFF'], [0.7, '#FFFBEA'], [1, '#F2E6F6']], 0.4, 0.36, 0.66));
  a.flat(ellipse(1176, 136, 9, 8) + ellipse(1204, 158, 12, 10) + ellipse(1182, 170, 6, 5), '#E3D6F2', 0.8);

  // Mountains, firs and hills far away
  const peak = stamp(a, 'peak', (b) => snowPeak(b, '#FFF6FA', '#A9AEF2', '#E9D3EE'));
  for (const [x, y, w, h, opacity] of [[820, 430, 0.8, 0.62, 0.6], [560, 380, 1, 0.8, 0.75], [1090, 372, 1.05, 0.84, 0.75], [270, 300, 1.4, 1.1, 1], [1400, 270, 1.6, 1.2, 1]] as const) peak(`translate(${x} ${y}) scale(${w} ${h})`, opacity);
  mist(a, 590, 150, '#FFEFE2', 0.75);
  canopy(a, [[-60, 556], [200, 566], [430, 584], [640, 592], [860, 590], [1080, 592], [1300, 568], [1680, 552]], 12, 9, 680, '#A7B0EA', '#C9CDF6');
  land(a, [[-10, 594], [200, 586], [420, 606], [640, 622], [860, 616], [1080, 622], [1320, 592], [1610, 584]], 760, [[0, '#FBF3FF'], [1, '#D3DBFC']], { color: '#FFFFFF', width: 8 });

  // Lights of the next village, and the frozen pond
  glow(a, 830, 600, 260, 70, '#FFE7A6', 0.7);
  chimneySmoke(a, 735, 524, 0.46, '#FFFFFF', 0.95);
  gableHouse(694, 634, 0.46, { wall: orange, door: 'blue', haze: [dusk, 0.3] });
  chimneySmoke(a, 809, 530, 0.42, '#FFFFFF', 0.95);
  longHouse(838, 628, 0.44, { wall: blue, door: 'yellow', haze: [dusk, 0.3] });
  gableHouse(956, 636, 0.48, { wall: red, door: 'forest', haze: [dusk, 0.3] });
  a.flat(ellipse(810, 684, 292, 35), '#FFFFFF');
  const ice = ellipse(810, 686, 278, 29);
  a.clip(ice, () => {
    a.flat(ice, a.linear([[0, '#D9F3FF'], [0.5, '#A9D8F8'], [1, '#8DBBF2']]));
    for (const [x, w] of [[678, 16], [708, 12], [806, 14], [838, 16], [872, 14], [940, 14], [976, 14]] as const) glow(a, x, 676, w, 34, '#FFDB7E', 0.8);
    a.flat('M590 712L664 652H700L640 720ZM880 720L960 652H978L910 720Z', '#FFFFFF', 0.35);
    a.line('M700 694c30 -12 84 -8 76 4s-62 8 -50 -4s70 -14 108 2s70 10 92 -4M850 676c26 -6 60 -2 54 6s-46 4 -36 -4', '#FFFFFF', 3, 0.85);
  });

  // The houses at the sides
  const pine = stamp(a, 'pine', (b) => firTree(b, hazed(forest, ['#7F95EE', 0.42]), hazed(SNOW, [dusk, 0.2]), hazed(bark, ['#7F95EE', 0.4])));
  for (const [x, y, k] of [[196, 672, 0.52], [496, 676, 0.44], [456, 686, 0.32], [1120, 678, 0.46], [1168, 688, 0.32], [1420, 676, 0.58]] as const) pine(`translate(${x} ${y}) scale(${k})`);
  land(a, [[-10, 664], [240, 656], [440, 676], [560, 720], [700, 760]], 860, [[0, '#FFFFFF'], [1, '#C6D1FA']], { color: '#FFFFFF', width: 9 });
  land(a, [[920, 760], [1040, 720], [1160, 680], [1360, 654], [1610, 660]], 860, [[0, '#FFFFFF'], [1, '#C6D1FA']], { color: '#FFFFFF', width: 9 });
  chimneySmoke(a, 272, 462, 0.9, '#FFFFFF', 0.95);
  longHouse(336, 680, 0.98, { wall: turquoise, door: 'red', haze: [dusk, 0.12] });
  chimneySmoke(a, 1326, 452, 0.9, '#FFFFFF', 0.95);
  gableHouse(1240, 684, 0.96, { wall: red, door: 'blue', haze: [dusk, 0.12] });
  glow(a, 336, 690, 170, 26, '#FFDC8C', 0.8);
  glow(a, 1240, 694, 150, 26, '#FFDC8C', 0.8);

  // Level snow in front
  land(a, [[-10, 720], [240, 712], [480, 720], [720, 726], [900, 726], [1120, 720], [1360, 710], [1610, 720]], 900, [[0, '#FFFFFF'], [0.4, '#E1E8FF'], [1, '#A6B7F2']], { color: '#FFFFFF', width: 11 }, () => {
    glow(a, 800, 760, 560, 60, '#FFF3DC', 0.7);
    a.line('M470 862C640 846 700 800 640 768C600 750 560 744 540 716M492 876C672 858 736 800 668 762C636 746 600 738 580 716', '#9DB0F0', 6, 0.42);
    a.flat([[1236, 716], [1222, 728], [1204, 738], [1180, 748], [1152, 756], [1122, 764], [1094, 776]].map(([x, y], i) => ellipse(x + (i % 2 ? 8 : -8), y, 6 + i * 0.7, 3 + i * 0.3)).join(''), '#9DB0F0', 0.6);
  });
  streetLamp(a, 548, 738, 1);
  streetLamp(a, 1066, 738, 1);

  sledge(a, 452, 856, 0.84);
  lantern(a, 312, 862, 0.86);
  skates(a, 922, 856, 0.68, 'pink');
  unfinishedSnowman(a, 1186, 866, 0.76);
  for (const [x, y, w, h] of [[640, 902, 300, 46], [900, 906, 260, 40], [120, 908, 400, 56], [1500, 906, 420, 60]] as const) a.flat(`M${x - w / 2} ${y}C${x - w * 0.36} ${y - h} ${x - w * 0.1} ${y - h * 1.1} ${x} ${y - h * 0.94}C${x + w * 0.2} ${y - h * 1.1} ${x + w * 0.36} ${y - h * 0.7} ${x + w / 2} ${y}Z`, a.linear([[0, '#FFFFFF'], [1, '#B4C3F6']]));

  const fir = stamp(a, 'fir', (b) => firTree(b, hazed(forest, ['#2F4CA0', 0.24]), SNOW, hazed(bark, ['#2F4CA0', 0.3]), true));
  fir('translate(38 912) scale(1.66)');
  fir('translate(1584 916) scale(1.84)');
  specks(a, Array.from({ length: 30 }, (): Point => [roll(20, 1580), roll(230, 860)]), 7, '#FFFFFF', 0.85);
  specks(a, Array.from({ length: 12 }, (): Point => [roll(20, 1580), roll(200, 860)]), 11, '#FFFFFF', 0.7);
});

/* ---------- The land of the dinosaurs ---------- */

/** Clouds of a volcano: big soft Zeros that drift to the right. */
function volcanoSmoke(a: Art, x: number, y: number, s: number, light: string, dark: string) {
  const puffs = [[0, -8, 26], [22, -44, 36], [-14, -74, 34], [40, -96, 46], [96, -120, 50], [34, -146, 46], [150, -154, 56], [92, -178, 50], [218, -176, 52], [282, -196, 40], [336, -206, 26]] as const;
  a.flat(puffs.map(([dx, dy, r]) => ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.94)).join(''), dark);
  const lit = a.radial([[0, light], [0.55, mix(light, dark, 0.3)], [1, dark]], 0.36, 0.3, 0.72);
  for (const [dx, dy, r] of puffs) a.dot(x + dx * s - r * s * 0.04, y + dy * s - r * s * 0.05, r * s * 0.93, r * s * 0.88, lit);
}

/** A volcano far away with a little lava. (x, y) is the middle of its foot, it is 300 high. */
function volcano(a: Art, x: number, y: number, s: number, r: Ramp, lava: string, air: string) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    const cone = 'M-350 10C-220 -36 -130 -170 -66 -288Q0 -306 66 -288C126 -170 220 -40 360 10Z';
    a.clip(cone, () => {
      a.flat(cone, a.linear([[0, mix(r.base, r.light, 0.2)], [0.55, mix(r.base, air, 0.4)], [1, air]]));
      // Gullies run down from the rim, the side away from the sun is darker
      a.flat('M20 -300H80C130 -170 220 -40 360 10H200C136 -40 100 -100 74 -152C54 -194 34 -246 20 -300Z', a.linear([[0, r.deep, 0.75], [1, r.deep, 0]]));
      a.flat('M-44 -292C-50 -240 -78 -196 -92 -150C-108 -90 -150 -40 -210 10H-160C-110 -40 -80 -90 -70 -140C-60 -190 -32 -230 -28 -292ZM58 -286C70 -230 104 -180 118 -132C136 -80 180 -30 230 10H266C200 -40 156 -90 138 -140C120 -190 90 -230 76 -280Z', a.linear([[0, r.deep, 0.6], [1, r.deep, 0]]));
      a.flat('M-62 -292C-80 -230 -110 -180 -150 -120C-190 -60 -250 -20 -310 10H-350V-80L-90 -292Z', a.linear([[0, r.light, 0.85], [1, r.light, 0]]));
      const flow = 'M-34 -300C-28 -262 -20 -250 -24 -222C-26 -200 -12 -198 -10 -218C-6 -236 0 -222 -2 -196C-6 -160 -14 -140 -2 -104C2 -90 14 -92 14 -108C14 -136 8 -150 14 -178C18 -200 28 -196 28 -178C30 -162 42 -164 42 -182C42 -216 30 -240 36 -300Z';
      a.group('translate(5 4)', () => a.flat(flow, r.shade, 0.5));
      a.flat(flow, a.linear([[0, '#FFE98A'], [0.3, '#FFB04A'], [1, lava]]));
    });
    a.flat(ellipse(0, -290, 66, 13), r.deep);
    a.flat(ellipse(0, -287, 53, 9), a.linear([[0, '#FF8A3D'], [1, '#FFE98A']]));
    glow(a, 0, -300, 150, 80, '#FFB56B', 0.6);
  });
}

/** A tree with flat crowns one above the other, as in the time of the dinosaurs. (x, y) is its foot. */
function umbrellaTree(a: Art, x: number, y: number, s: number, green: Ramp, trunk: Ramp) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.tube('M0 0C4 -90 -6 -190 2 -300', 17, trunk);
    a.tube('M0 -150C-26 -170 -50 -176 -72 -196M0 -176C26 -196 52 -204 78 -224M0 -232C-22 -250 -40 -256 -60 -272', 8, trunk, { gloss: false });
    for (const [cx, cy, rx, ry] of [[-76, -204, 62, 20], [82, -232, 66, 21], [-50, -282, 60, 20], [22, -318, 84, 28]] as const) {
      mass(a, neat(`M${cx - rx} ${cy}C${cx - rx} ${cy - ry * 1.2} ${cx - rx * 0.5} ${cy - ry * 1.5} ${cx - rx * 0.2} ${cy - ry * 1.3}C${cx + rx * 0.2} ${cy - ry * 1.9} ${cx + rx * 0.6} ${cy - ry * 1.4} ${cx + rx * 0.7} ${cy - ry * 0.9}C${cx + rx * 1.06} ${cy - ry * 0.9} ${cx + rx * 1.06} ${cy + ry * 0.4} ${cx + rx * 0.7} ${cy + ry * 0.4}C${cx + rx * 0.3} ${cy + ry} ${cx - rx * 0.1} ${cy + ry * 0.4} ${cx - rx * 0.4} ${cy + ry * 0.7}C${cx - rx * 0.8} ${cy + ry} ${cx - rx} ${cy + ry * 0.5} ${cx - rx} ${cy}Z`), green, 7);
    }
  });
}

/** Horsetails: Ones made of rings, with a wreath of needles at every joint. (x, y) is the foot. */
function horsetail(a: Art, x: number, y: number, h: number, w: number, r: Ramp, lean = 0) {
  const joints = Math.round(h / (w * 2.5));
  const at = (t: number): Point => [x + lean * t * t, y - h * t];
  const wreath = (side: number) => Array.from({ length: joints - 1 }, (_, i) => {
    const t = (i + 1) / joints;
    const [px, py] = at(t);
    const reach = w * 2.5 * (1.1 - t * 0.6);
    return [0.4, 0.75, 1].map((k) => `M${round(px)} ${round(py)}q${round(side * reach * k * 0.6)} ${round(-reach * 0.1)} ${round(side * reach * k)} ${round(-reach * (0.9 - k * 0.4))}`).join('');
  }).join('');
  a.line(wreath(1), r.deep, w * 0.3);
  a.tube(neat(smoothLine([0, 0.33, 0.66, 1].map(at))), w, r);
  a.line(wreath(-1), mix(r.base, r.light, 0.4), w * 0.3);
  a.line(Array.from({ length: joints - 1 }, (_, i) => at((i + 1) / joints)).map(([px, py]) => `M${round(px - w * 0.5)} ${round(py)}q${round(w * 0.5)} ${round(w * 0.24)} ${round(w)} 0`).join(''), r.shade, w * 0.24, 0.6);
  const [tx, ty] = at(1);
  a.ball(tx, ty - w * 0.5, w * 0.62, w * 1.05, { light: '#FFE9B0', base: '#E9B45E', deep: '#B97B3A', shade: '#7E4E2A' });
}

/** A footprint with three thick toes that a very big animal has left in the soft ground, 180 long. */
function footprint(b: Art, floor: string, wet = false) {
  const d = 'M0 56C-24 56 -34 42 -30 22C-28 12 -32 2 -38 -10C-46 -24 -52 -40 -50 -54C-50 -62 -52 -70 -56 -80C-44 -76 -34 -68 -28 -56C-22 -44 -18 -34 -14 -34C-10 -36 -12 -46 -14 -58C-16 -76 -12 -94 -6 -104C-4 -110 -2 -116 0 -126C3 -116 6 -110 8 -104C14 -92 18 -76 15 -58C13 -46 12 -36 16 -34C20 -34 24 -44 30 -56C36 -68 46 -76 58 -80C54 -70 52 -62 52 -54C53 -40 48 -24 40 -10C34 2 30 12 32 22C36 42 24 56 0 56Z';
  const shape = b.def((id) => `<path id="${id}" d="${d}"/>`);
  const clip = b.def((id) => `<clipPath id="${id}"><use href="#${shape}"/></clipPath>`);
  b.raw(`<use href="#${shape}" fill="#FFEBC4" opacity=".75" transform="translate(3 9)"/><use href="#${shape}" fill="#80492F"/><g clip-path="url(#${clip})"><use href="#${shape}" fill="${floor}" transform="translate(5 13)"/>`);
  if (wet) b.line('M-16 42Q2 52 20 40M2 -66V-90M-40 -36L-44 -52', '#FFFFFF', 6, 0.8);
  b.raw('</g>');
}

/** Tiny tracks of somebody who has just hatched. */
function tinyTracks(a: Art, points: Point[]) {
  a.line(points.map(([x, y], i) => {
    const [px, py] = [Math.round(x + (i % 2 ? 6 : -6)), Math.round(y)];
    return `M${px} ${py}v-9M${px} ${py}l-6 -5M${px} ${py}l6 -5`;
  }).join(''), '#8C5238', 3.6, 0.75);
}

/** An egg, 74 high, that lies in a nest. */
function spottedEgg(a: Art, x: number, y: number, s: number, turn: number, paint: Paint, spots: string, crack = false) {
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => {
    mass(a, 'M0 -40C20 -40 31 -10 31 8C31 26 18 36 0 36C-18 36 -31 26 -31 8C-31 -10 -20 -40 0 -40Z', paint, 6, () => {
      a.flat(ellipse(-14, -10, 6, 5) + ellipse(6, -24, 5, 4) + ellipse(12, 2, 8, 7) + ellipse(-6, 14, 6, 5) + ellipse(-24, 10, 5, 5) + ellipse(20, 20, 5, 4) + ellipse(24, -10, 4, 5), spots, 0.75);
      if (crack) a.line('M-34 -6L-22 2L-14 -8L-4 4L6 -6L14 4L24 -6L34 2', '#6B4A5A', 3.4);
    });
    a.shine(-11, -20, 5, 9, 20, 0.6);
  });
}

/** The empty shell of an egg: somebody has already left. (x, y) is its foot. */
function emptyShell(a: Art, x: number, y: number, s: number, paint: Paint, spots: string) {
  const r = hazed(paint);
  glow(a, x + 24 * s, y, 80 * s, 13 * s, '#7A4630', 0.55);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.flat('M-31 -34L-20 -44L-8 -34L4 -46L16 -36L31 -36C31 -26 -31 -26 -31 -34Z', r.shade);
    mass(a, 'M-31 -36L-21 -26L-11 -36L0 -25L11 -36L21 -26L31 -36C34 -12 20 2 0 2C-20 2 -34 -12 -31 -36Z', r, 5, () => a.flat(ellipse(-16, -14, 6, 5) + ellipse(8, -8, 7, 6) + ellipse(20, -20, 4, 4), spots, 0.75));
    a.group('translate(66 0) rotate(-24)', () => {
      mass(a, 'M-27 2L-18 -7L-9 2L0 -7L9 2L18 -7L27 2C24 -20 12 -34 0 -34C-12 -34 -24 -20 -27 2Z', r, 5, () => a.flat(ellipse(-8, -18, 5, 4) + ellipse(10, -12, 5, 5), spots, 0.75));
    });
  });
}

/** A nest of twigs, soft leaves and eggs. (x, y) is the middle of its foot. */
function dinoNest(a: Art, x: number, y: number, s: number, green: Ramp) {
  const twig: Ramp = { light: '#F2C78F', base: '#C68B55', deep: '#93603C', shade: '#5E3B2C' };
  const roll = dice(31);
  const sticks = (count: number, dip: (t: number) => number, spread: number) => Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count + roll(-0.04, 0.04);
    const [px, py] = [-150 + 300 * t, dip(t) + roll(-spread, spread)];
    const tilt = roll(-14, 14) + (0.5 - t) * -18;
    const reach = roll(26, 44);
    return `M${Math.round(px - reach)} ${Math.round(py - tilt * 0.5)}Q${Math.round(px)} ${Math.round(py + roll(-4, 8))} ${Math.round(px + reach)} ${Math.round(py + tilt * 0.5)}`;
  }).join('');
  glow(a, x + 14 * s, y + 4 * s, 230 * s, 34 * s, '#7A4630', 0.6);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.flat(ellipse(0, -62, 148, 34), twig.shade);
    a.line(sticks(12, (t) => -66 - 28 * sin(PI * t), 5), twig.deep, 8);
    a.line(sticks(10, (t) => -70 - 28 * sin(PI * t), 5), twig.base, 6);
    a.flat('M-120 -58C-132 -96 -112 -112 -96 -120C-92 -100 -92 -82 -98 -60ZM104 -60C96 -92 108 -112 130 -120C138 -98 134 -76 120 -56Z', a.linear([[0, green.light], [1, green.deep]]));
    spottedEgg(a, -62, -84, 1.16, -12, { light: '#FFFDF2', base: '#FCE9C9', deep: '#E2B78F', shade: '#A97C66' }, '#E58F5B');
    spottedEgg(a, 66, -84, 1.16, 13, { light: '#F1E8FF', base: '#CDB7F7', deep: '#9B7BDB', shade: '#66479E' }, '#8A62CF');
    spottedEgg(a, 2, -92, 1.32, 2, { light: '#E9FFF6', base: '#A5E9D6', deep: '#5FBDB3', shade: '#37848C' }, '#46A7A4', true);
    const leafAt = (px: number, tilt: number, h: number) => {
      const [tx, ty] = [px + tilt, -24 - h];
      return `M${px - 13} -20C${px - 24} ${-24 - h * 0.46} ${tx - 12} ${ty + h * 0.3} ${tx} ${ty}C${tx + 14} ${ty + h * 0.26} ${px + 26} ${-24 - h * 0.4} ${px + 13} -20Z`;
    };
    a.flat([[-104, -20, 40], [-58, -10, 46], [-14, -10, 38], [32, 8, 44], [78, 14, 46], [112, 24, 38]].map(([px, tilt, h]) => leafAt(px, tilt, h)).join(''), a.linear([[0, green.base], [1, green.deep]]));
    a.flat([[-82, -16, 34], [-36, 6, 32], [10, -4, 30], [54, 10, 34], [98, 10, 32]].map(([px, tilt, h]) => leafAt(px, tilt, h)).join(''), a.linear([[0, green.light], [1, green.base]]));
    mass(a, 'M-168 -62C-158 -38 -96 -24 0 -24C96 -24 158 -38 168 -62C184 -20 120 8 0 8C-120 8 -184 -20 -168 -62Z', twig, 9, () => {
      a.line(sticks(15, (t) => -14 - 34 * (2 * t - 1) ** 2, 12), twig.shade, 8, 0.75);
      a.line(sticks(15, (t) => -16 - 34 * (2 * t - 1) ** 2, 13), twig.light, 5, 0.9);
    });
    a.line('M-150 -30L-196 -44M-132 -10L-178 -2M150 -28L194 -46M128 -8L176 2M-160 -50L-186 -72M158 -52L182 -78', twig.deep, 8);
    a.line('M-150 -32L-196 -46M-132 -12L-178 -4M150 -30L194 -48M128 -10L176 0M-160 -52L-186 -74M158 -54L182 -80', twig.base, 5);
  });
}

/** An ammonite in a stone: a Zero that has rolled itself up for a very long sleep. (x, y) is the middle of the foot. */
function fossilStone(a: Art, x: number, y: number, s: number, r: Ramp) {
  glow(a, x + 16 * s, y + 2 * s, 190 * s, 26 * s, '#7A4630', 0.55);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    mass(a, 'M-128 8C-150 -40 -132 -104 -86 -138C-44 -176 40 -178 84 -142C128 -108 146 -44 130 8Q0 26 -128 8Z', r, 13, () => {
      a.line('M-120 -40L-92 -52L-84 -84M96 -110L84 -78L104 -52M70 6L82 -20L112 -26', r.shade, 5, 0.4);
    });
    const shell: Ramp = { light: '#FFF0D0', base: '#EBC48C', deep: '#BC8455', shade: '#7F5038' };
    const turn = (t: number): Point => [-4 + cos(t) * (74 - t * 5.1), -78 + sin(t) * (66 - t * 4.6)];
    a.dot(-1, -74, 82, 74, r.shade, 0.55);
    a.dot(-4, -78, 76, 68, shell.deep);
    const coil = Array.from({ length: 27 }, (_, i) => turn(i * 0.5));
    a.line(neat(smoothLine(coil.map(([px, py]): Point => [px * 0.86, -78 + (py + 78) * 0.86]))), shell.base, 21);
    a.line(neat(smoothLine(coil.map(([px, py]): Point => [px * 0.86 - 2, -80 + (py + 78) * 0.86]))), shell.light, 7, 0.8);
    a.line(Array.from({ length: 30 }, (_, i) => {
      const t = i * 0.42;
      const [k0, k1] = [1, 0.72];
      const [px, py] = turn(t);
      return `M${round((px + 4) * k0 - 4)} ${round(-78 + (py + 78) * k0)}L${round((px + 4) * k1 - 4)} ${round(-78 + (py + 78) * k1)}`;
    }).join(''), shell.deep, 3.4, 0.6);
    a.shine(-44, -124, 14, 6, -34, 0.6);
  });
}

/** The trunk of a tree fern: covered with the marks of old leaves. `d` runs along `line`. */
function fernTrunk(a: Art, line: Point[], w: number, r: Ramp) {
  a.tube(neat(smoothLine(line)), w, r);
  const marks = along(line, Math.round(lengthOf(line) / (w * 0.5))).slice(1, -1);
  a.line(marks.map(([x, y], i) => `M${round(x - w * (i % 2 ? 0.42 : 0.2))} ${round(y - w * 0.1)}q${round(w * 0.16)} ${round(w * 0.24)} ${round(w * 0.32)} 0${i % 2 ? `M${round(x + w * 0.08)} ${round(y - w * 0.1)}q${round(w * 0.16)} ${round(w * 0.24)} ${round(w * 0.32)} 0` : ''}`).join(''), r.shade, w * 0.075, 0.55);
}

const dinosaur = scene('bg-dinosaur', (a) => {
  const heat = '#FFE0AE';
  const { forest, leaf } = RAMPS;
  const olive: Ramp = { light: '#D3E57C', base: '#8DB84C', deep: '#538748', shade: '#2F5C45' };
  const clay: Ramp = { light: '#FFE2B6', base: '#DFA774', deep: '#B27450', shade: '#7A4A3C' };

  // A hot afternoon with a big pale sun
  a.flat('M0 0H1600V760H0Z', a.linear([[0, '#FFC68B'], [0.24, '#FFDCA6'], [0.5, '#FFEFC6'], [0.72, '#FFF4DA'], [1, '#FFE3C0']]));
  glow(a, 480, 300, 620, 420, '#FFF9DC', 0.95);
  a.dot(480, 300, 120, 120, '#FFFBE4', 0.35);
  a.dot(480, 300, 90, 90, a.linear([[0, '#FFFDF0'], [1, '#FFE7A0']]));
  cumulus(a, 640, 150, 0.42, ['#FFDDBC', 0.62]);
  cumulus(a, 1330, 190, 0.6, ['#FFDDBC', 0.56], true);

  // Table mountains and the volcano, all in warm haze
  const mauve: Ramp = { light: '#FBD0BE', base: '#DB9CAA', deep: '#A9719F', shade: '#7D5590' };
  volcanoSmoke(a, 852, 300, 0.9, '#FFF9F0', '#EDC3C2');
  volcano(a, 846, 606, 1.02, mauve, '#F2603A', '#F8DCC4');
  a.flat('M-10 640V452C30 440 90 446 120 456C150 462 158 500 176 520C220 524 270 520 296 536C320 556 330 600 380 640Z', a.linear([[0, '#E3A9AC'], [1, '#F8D9BF']]));
  a.flat('M1610 640V430C1560 418 1500 424 1470 436C1440 446 1436 486 1420 506C1380 510 1340 508 1318 524C1296 548 1290 600 1240 640Z', a.linear([[0, '#E3A9AC'], [1, '#F8D9BF']]));
  mist(a, 590, 130, '#FFF1D2', 0.8);
  canopy(a, [[-60, 548], [160, 566], [360, 586], [560, 600], [760, 606], [940, 606], [1140, 594], [1320, 574], [1500, 556], [1680, 540]], 16, 4, 680, '#A3C48C', '#D9E2A8');

  // A warm lake that mirrors the volcano
  land(a, [[-10, 616], [300, 620], [800, 616], [1300, 620], [1610, 616]], 760, [[0, '#B4F0E0'], [0.35, '#62CFCB'], [1, '#2E9FB0']], { color: '#F6FFF2', width: 6 }, () => {
    glow(a, 480, 644, 260, 44, '#FFFBE0', 0.95);
    a.flat('M560 616C700 640 770 670 800 716H900C930 670 1000 640 1130 616Z', a.linear([[0, '#A79BDB', 0.6], [1, '#A79BDB', 0]]));
    glow(a, 846, 690, 56, 26, '#FFB56B', 0.55);
    a.line('M420 640h120M450 656h70M690 634h90M900 650h130M976 668h60M610 672h90M1130 640h80M250 662h90M790 652h50', '#FFFFFF', 5, 0.6);
    for (const [x, y, w] of [[606, 698, 46], [1040, 694, 54]] as const) a.raw(`<g fill="none" stroke="#F2FFFA" stroke-width="3" opacity=".6"><ellipse cx="${x}" cy="${y}" rx="${w}" ry="${round(w * 0.2)}"/><ellipse cx="${x}" cy="${y}" rx="${round(w * 1.5)}" ry="${round(w * 0.31)}" opacity=".6"/></g>`);
  });
  for (const [x, y, w, h] of [[598, 700, 46, 28], [632, 706, 26, 14], [1034, 696, 52, 32], [1074, 702, 30, 16]] as const) boulder(a, x, y, w, h, hazed(clay, [heat, 0.2]));

  // The shore with old trees
  const frond = stamp(a, 'frond', (b) => fern(b, [0, 0], -30, 200, 58, 96, forest, 12));
  const fresh = stamp(a, 'fresh', (b) => fern(b, [0, 0], -30, 200, 58, 96, { light: '#D8F07F', base: '#7CC65A', deep: '#3D9455', shade: '#1F6E50' }, 12));
  const pale = stamp(a, 'pale', (b) => fern(b, [0, 0], -30, 200, 58, 96, hazed(olive, [heat, 0.26]), 10));
  const crown = (leafOf: typeof frond, x: number, y: number, s: number, turns: readonly (readonly [number, number, number])[]) => {
    for (const [side, turn, k] of turns) leafOf(`translate(${x} ${y}) scale(${round(side * s * k * 10) / 10} ${round(s * k * 10) / 10}) rotate(${turn})`);
  };
  const full = [[-1, -34, 0.8], [1, -38, 0.8], [-1, 34, 0.84], [1, 30, 0.84], [-1, -8, 1], [1, -10, 1], [-1, 14, 0.95], [1, 10, 0.95]] as const;
  const trunk = hazed({ light: '#E7B98C', base: '#B47E5A', deep: '#86563F', shade: '#573730' }, [heat, 0.24]);
  umbrellaTree(a, 440, 712, 0.5, hazed(olive, [heat, 0.42]), hazed('bark', [heat, 0.42]));
  umbrellaTree(a, 1170, 712, 0.56, hazed(olive, [heat, 0.4]), hazed('bark', [heat, 0.4]));
  fernTrunk(a, [[1330, 720], [1318, 600], [1334, 480]], 26, trunk);
  crown(pale, 1334, 476, 0.8, full);
  fernTrunk(a, [[286, 720], [300, 640], [292, 560]], 24, trunk);
  crown(pale, 292, 556, 0.62, full);

  land(a, [[-10, 676], [220, 680], [420, 700], [640, 722], [860, 726], [1080, 712], [1300, 686], [1610, 676]], 900, [[0, '#FBDCA2'], [0.3, '#EFBC7E'], [1, '#C38458']], { color: '#FFF5D4', width: 11 }, () => {
    glow(a, 640, 780, 560, 70, '#FFEFC0', 0.75);
    for (const [x, y, w] of [[1336, 688, 70], [292, 692, 60], [446, 706, 44], [1176, 706, 46]] as const) glow(a, x, y, w, 13, '#8F5234', 0.75);
    a.line('M520 800l60 -8l44 12M620 804l-14 22M1080 770l50 -6l30 10M560 872l70 -10l50 8M1010 842l40 -8M330 760l44 -6l20 8', '#C58A5A', 4, 0.5);
  });

  const track = stamp(a, 'track', (b) => footprint(b, b.linear([[0, '#9C5F40'], [1, '#BC7F56']])));
  const puddle = stamp(a, 'puddle', (b) => footprint(b, b.linear([[0, '#2FA6B2'], [1, '#8CEBDD']]), true));
  puddle('translate(736 756) scale(.44 .27) rotate(-9)');
  track('translate(836 782) scale(.58 .36) rotate(7)');
  track('translate(716 822) scale(.74 .46) rotate(-9)');
  track('translate(868 868) scale(.94 .58) rotate(7)');

  tufts(a, [[470, 716, 0.9], [560, 728, 0.7], [1010, 728, 0.8], [1120, 716, 0.9], [1190, 704, 0.7], [372, 706, 0.8]], olive.deep, 0.9);
  tufts(a, [[466, 714, 0.62], [1118, 713, 0.62], [370, 704, 0.56]], olive.light);

  // The left corner: horsetails, ferns and a very old stone
  horsetail(a, 196, 800, 300, 15, olive, 14);
  horsetail(a, 250, 820, 220, 13, olive, 18);
  horsetail(a, 152, 830, 390, 18, olive, -8);
  fossilStone(a, 366, 868, 0.72, clay);
  crown(fresh, 50, 900, 1.24, [[1, -58, 1], [1, 4, 0.9]]);
  crown(frond, 64, 914, 1.3, [[1, -32, 1.04]]);
  tufts(a, [[480, 874, 1.1], [270, 890, 1.2]], olive.deep);
  for (const [x, y, w, h] of [[520, 884, 30, 14], [548, 888, 18, 9], [1018, 800, 24, 11], [640, 768, 18, 8]] as const) boulder(a, x, y, w, h, clay);

  // Young ferns on the open ground
  const sprout = [[-1, -30, 0.8], [1, -34, 0.84], [-1, 8, 1], [1, 4, 1]] as const;
  for (const [x, y, s] of [[604, 890, 0.3], [1020, 896, 0.34], [566, 760, 0.17], [1016, 756, 0.18]] as const) {
    glow(a, x, y, 190 * s, 22 * s, '#8A4F34', 0.6);
    crown(s > 0.32 ? frond : fresh, x, y, s, sprout);
  }

  // The right corner: the nest between the ferns, and one egg that is empty already
  crown(fresh, 1590, 840, 1.2, [[-1, -62, 1], [-1, -36, 1.05]]);
  dinoNest(a, 1376, 866, 0.86, leaf);
  crown(frond, 1640, 930, 1.2, [[-1, -34, 0.9], [-1, -8, 0.9]]);
  emptyShell(a, 1134, 868, 0.8, { light: '#FFF3EC', base: '#FFCDBB', deep: '#EB9486', shade: '#A95C63' }, '#F0705F');
  tinyTracks(a, [[1110, 838], [1094, 822], [1088, 804], [1096, 786], [1114, 770], [1138, 758], [1164, 748]]);

  // Leaves of a tree that stands right above us
  crown(fresh, -30, 30, 1.66, [[1, 20, 1.05], [1, 78, 0.8]]);
  crown(frond, -34, 44, 1.7, [[1, 48, 1]]);
  crown(fresh, 1634, 0, 1.6, [[-1, 22, 0.96], [-1, 80, 0.8]]);
  crown(frond, 1636, 14, 1.6, [[-1, 50, 1]]);
});

export default [jungle, underwater, farm, winter, dinosaur];
