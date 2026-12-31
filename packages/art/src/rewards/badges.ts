/**
 * The badges and trophies that children earn.
 *
 * Every badge is a chunky enamel medal around the Zero: a thick plate with an outline of its own,
 * the glossy ring, a hollow of enamel behind it, and a small sculpture that comes out of the hollow.
 * The ring always has the same size and the same light, so that all of them are one family.
 */
import { blob, draw, ellipse, mix, RAMPS, star, type Art, type Paint, type Ramp } from '../kit.ts';
import { hand } from '../mascots/parts.ts';

type Point = [x: number, y: number];

/* ---------- materials ---------- */

const GOLD: Ramp = { light: '#FFF0B0', base: '#FFC936', deep: '#EF9420', shade: '#C0650F' };
const STEEL: Ramp = { light: '#FFFFFF', base: '#D5DEF5', deep: '#9CABDA', shade: '#56639A' };
const IVORY: Ramp = { light: '#FFFFFF', base: '#FFF4DE', deep: '#F0CE9B', shade: '#C9925A' };

/* ---------- paths ---------- */

const round = (value: number) => Math.round(value * 10) / 10;
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const rampFor = (paint: Paint): Ramp => (typeof paint === 'string' ? RAMPS[paint] : paint);

/** Moves a path made of absolute M, L, C, Q and Z commands. Its points move, so the light still falls from the upper left. */
function put(d: string, x: number, y: number, angle = 0, scale = 1, flip = 1): string {
  const cos = Math.cos(rad(angle)) * scale;
  const sin = Math.sin(rad(angle)) * scale;
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px, py) => `${round(x + px * flip * cos - py * sin)} ${round(y + px * flip * sin + py * cos)}`);
}

/** The middle of the ring, its outer radius, its thickness and the radius of the hollow. */
const [CX, CY, R, T, HOLLOW] = [250, 248, 170, 46, 124];

/** A place around the middle of the badge. 0 is right, 90 is down. */
const polar = (r: number, turn: number, cx = CX, cy = CY): Point => [round(cx + r * Math.cos(rad(turn))), round(cy + r * Math.sin(rad(turn)))];
const at = (r: number, turn: number, cx = CX, cy = CY) => polar(r, turn, cx, cy).join(' ');

/** The same path on the other side of the badge. */
const mirrored = (d: string) => put(d, 2 * CX, 0, 0, 1, -1);

/** Part of a circle as an open line. */
const arc = (r: number, from: number, to: number, cx = CX, cy = CY) => `M${at(r, from, cx, cy)}A${r} ${r} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${at(r, to, cx, cy)}`;

/** A circle made of curves, for `put`. `way` -1 runs backwards, which cuts a hole into the shape before it. */
function disc(cx: number, cy: number, r: number, way = 1): string {
  const [k, v] = [r * 0.5523, r * way];
  return `M${round(cx - r)} ${cy}C${round(cx - r)} ${round(cy - k * way)} ${round(cx - k)} ${round(cy - v)} ${cx} ${round(cy - v)}C${round(cx + k)} ${round(cy - v)} ${round(cx + r)} ${round(cy - k * way)} ${round(cx + r)} ${cy}C${round(cx + r)} ${round(cy + k * way)} ${round(cx + k)} ${round(cy + v)} ${cx} ${round(cy + v)}C${round(cx - k)} ${round(cy + v)} ${round(cx - r)} ${round(cy + k * way)} ${round(cx - r)} ${cy}Z`;
}

/** A polygon with its own rounding for every corner: [x, y, length of the cut]. */
function facet(corners: [x: number, y: number, cut: number][]): string {
  const count = corners.length;
  const toward = ([x, y]: number[], [tx, ty]: number[], cut: number) => {
    const share = Math.min(0.5, cut / Math.hypot(tx - x, ty - y));
    return `${round(x + (tx - x) * share)} ${round(y + (ty - y) * share)}`;
  };
  return `${corners
    .map((corner, i) => {
      const [x, y, cut] = corner;
      return `${i ? 'L' : 'M'}${toward(corner, corners[(i + count - 1) % count], cut)}Q${round(x)} ${round(y)} ${toward(corner, corners[(i + 1) % count], cut)}`;
    })
    .join('')}Z`;
}

/** A bar with round corners, for `put`. */
const bar = (x: number, y: number, w: number, h: number, r = Math.min(w, h) / 2) => {
  const c = Math.min(r, w / 2, h / 2);
  const k = c * 0.4477;
  const [x1, y1] = [x + w, y + h];
  const p = (...v: number[]) => v.map(round).join(' ');
  return `M${p(x + c, y)}L${p(x1 - c, y)}C${p(x1 - k, y)} ${p(x1, y + k)} ${p(x1, y + c)}L${p(x1, y1 - c)}C${p(x1, y1 - k)} ${p(x1 - k, y1)} ${p(x1 - c, y1)}L${p(x + c, y1)}C${p(x + k, y1)} ${p(x, y1 - k)} ${p(x, y1 - c)}L${p(x, y + c)}C${p(x, y + k)} ${p(x + k, y)} ${p(x + c, y)}Z`;
};

/** A toothed wheel. `shape` is half the width of a tooth at its foot and at its tip, as a share of the pitch. */
function cog(cx: number, cy: number, r: number, root: number, teeth: number, turn = 0, shape: Point = [0.31, 0.2], cut: Point = [10, 13]): string {
  const corners: [number, number, number][] = [];
  for (let i = 0; i < teeth; i++)
    for (const [share, radius, soft] of [[-shape[0], root, cut[0]], [-shape[1], r, cut[1]], [shape[1], r, cut[1]], [shape[0], root, cut[0]]]) corners.push([...polar(radius, turn + ((i + share) / teeth) * 360, cx, cy), soft]);
  return facet(corners);
}

/* ---------- volumes ---------- */

const stores = new WeakMap<Art, Map<string, string>>();

/** Stores an outline once per drawing, however often it is painted. This keeps rich drawings small. */
function outline(a: Art, d: string): string {
  const store = stores.get(a) ?? new Map<string, string>();
  stores.set(a, store);
  const id = store.get(d) ?? a.def((key) => `<path id="${key}" d="${d}"/>`);
  store.set(d, id);
  return id;
}

/** Paints a stored outline. */
const layer = (id: string, fill: string, dx = 0, dy = 0, opacity = 1) =>
  `<use href="#${id}"${dx ? ` x="${round(dx)}"` : ''}${dy ? ` y="${round(dy)}"` : ''} fill="${fill}"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`;

interface MassOptions {
  /** Drawn on the shape and clipped to it. */
  inside?: () => void;
  /** Width of a thin lit edge along the side of the sun. */
  bevel?: number;
  /** Instead of the soft volume of the paint. */
  fill?: string;
}

/** The kit's `solid` for shapes of any size: the core shade is `px` wide, so that big and small parts match. */
function mass(a: Art, d: string, paint: Paint, px: number, options: MassOptions | (() => void) = {}) {
  const { inside, bevel = 0, fill }: MassOptions = typeof options === 'function' ? { inside: options } : options;
  const r = rampFor(paint);
  const id = outline(a, d);
  const clip = a.def((key) => `<clipPath id="${key}"><use href="#${id}"/></clipPath>`);
  a.raw(`<g clip-path="url(#${clip})">${layer(id, r.deep)}${layer(id, mix(r.deep, r.base, 0.55), -px * 0.55, -px * 0.63)}${layer(id, fill ?? a.volume(r), -px, -px * 1.15)}`);
  inside?.();
  if (bevel) a.raw(`<use href="#${id}" x="${round(bevel * 0.5)}" y="${round(bevel * 0.6)}" fill="none" stroke="${mix(r.light, '#FFFFFF', 0.5)}" stroke-width="${bevel}" opacity=".7"/>`);
  a.raw('</g>');
}

/** The thickness of a plate: copies of its outline that reach away from the sun. Draw the plate on top. */
function depth(a: Art, d: string, paint: Paint, [dx, dy]: Point = [9, 13]) {
  const r = rampFor(paint);
  const id = outline(a, d);
  const side = a.linear([[0, mix(r.deep, r.base, 0.25)], [0.45, r.deep], [1, r.shade]], 35);
  const steps = Math.ceil(Math.hypot(dx, dy) / 2.6);
  a.raw(Array.from({ length: steps }, (_, i) => 1 - i / steps).map((t) => layer(id, side, dx * t, dy * t)).join(''));
}

/** What a thing throws on the ground behind it. */
const cast = (a: Art, d: string, color: string, opacity = 0.42, [dx, dy]: Point = [7, 11]) => a.raw(layer(outline(a, d), color, dx, dy, opacity));

/* ---------- the medal ---------- */

/** The plate behind the ring gives a badge its silhouette. */
function plate(a: Art, d: string, paint: Paint, options: { side?: Paint; px?: number; bevel?: number; inside?: () => void } = {}) {
  depth(a, d, options.side ?? paint);
  mass(a, d, paint, options.px ?? 7, {
    bevel: options.bevel ?? 5,
    inside: () => {
      options.inside?.();
      a.dot(CX + 7, CY + 10, R + 1, R + 1, rampFor(paint).shade, 0.45);
    },
  });
}

/** The hollow of enamel inside the ring: dark under its upper edge, with engraved rays and a sheen like glass. */
function hollow(a: Art, paint: Paint, options: { rays?: number; inside?: () => void } = {}) {
  const r = rampFor(paint);
  const { rays = 20, inside } = options;
  a.dot(CX, CY, HOLLOW + 4, HOLLOW + 4, mix(r.deep, r.shade, 0.6));
  a.clip(ellipse(CX, CY, HOLLOW + 4, HOLLOW + 4), () => {
    a.dot(CX + 7, CY + 10, HOLLOW + 3, HOLLOW + 3, a.radial([[0, mix(r.base, r.light, 0.5)], [0.5, r.base], [1, mix(r.base, r.deep, 0.7)]], 0.56, 0.6, 0.6));
    if (rays) {
      const wedges = Array.from({ length: rays }, (_, i) => `M${CX} ${CY}L${at(HOLLOW + 16, ((i - 0.25) * 360) / rays)}L${at(HOLLOW + 16, ((i + 0.25) * 360) / rays)}Z`).join('');
      a.flat(wedges, a.radial([[0, r.light, 0.5], [0.5, r.light, 0.24], [1, r.light, 0.06]]));
    }
    inside?.();
  });
}

/** The Zero itself: a thick glossy ring with a thin lip of metal along the hollow. `to` lets the colour flow, as on ZERO. */
function zero(a: Art, from: Paint, options: { to?: Paint; lip?: Ramp } = {}) {
  const [p, q, lip] = [rampFor(from), rampFor(options.to ?? from), options.lip ?? GOLD];
  const [m, s] = [R - T / 2, T * 0.1];
  const clip = a.def((key) => `<clipPath id="${key}"><path clip-rule="evenodd" d="${ellipse(CX, CY, R, R)}${ellipse(CX, CY, R - T, R - T)}"/></clipPath>`);
  const hoop = (paint: string, shift: number, width: number, opacity = 1) =>
    `<circle cx="${round(CX - s * shift)}" cy="${round(CY - s * shift * 1.25)}" r="${m}" fill="none" stroke="${paint}" stroke-width="${round(width)}"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`;
  a.raw(
    `<circle cx="${CX}" cy="${CY}" r="${R - T - 3}" fill="none" stroke="${a.linear([[0, lip.shade], [0.4, lip.deep], [0.62, lip.base], [1, lip.light]], 52)}" stroke-width="9"/>` +
      `<g clip-path="url(#${clip})">` +
      hoop(a.linear([[0, p.deep], [0.5, mix(p.deep, q.deep, 0.5)], [1, mix(q.deep, q.shade, 0.35)]], 58), 0, T + 2) +
      hoop(a.linear([[0, mix(p.deep, p.base, 0.55)], [1, mix(q.deep, q.base, 0.45)]], 58), 0.6, T * 0.97) +
      hoop(a.linear([[0, mix(p.base, p.light, 0.14)], [0.36, p.base], [1, q.base]], 58), 1, T * 0.9) +
      hoop(a.linear([[0, p.light, 1], [0.34, p.light, 0.42], [0.6, p.light, 0]], 54), 1.2, T * 0.64, 0.5) +
      hoop(a.linear([[0, p.light, 1], [0.34, p.light, 0.42], [0.6, p.light, 0]], 54), 1.4, T * 0.42, 0.65) +
      hoop(a.linear([[0.52, q.light, 0], [0.95, mix(q.light, '#FFFFFF', 0.25), 0.85]], 58), 0.3, T * 0.36, 0.4) +
      hoop(a.linear([[0.52, q.light, 0], [0.95, mix(q.light, '#FFFFFF', 0.25), 0.85]], 58), 0.3, T * 0.17, 0.6) +
      '</g>',
  );
  a.line(arc(R - 14, 199, 240), '#FFFFFF', 11, 0.85);
  a.line(arc(R - 14, 248, 249), '#FFFFFF', 11, 0.75);
}

/* ---------- outlines of the plates ---------- */

/** Round petals. `valley` is the radius where two of them meet. */
function scallops(count: number, valley: number, bulge: number, turn = 0): string {
  const step = 360 / count;
  const r = round(valley * Math.sin(rad(step / 2)) * bulge);
  return `M${at(valley, turn)}${Array.from({ length: count }, (_, i) => `A${r} ${r} 0 0 1 ${at(valley, turn + (i + 1) * step)}`).join('')}Z`;
}

/** Puffs of cloud: [direction, distance, size]. */
const puffs = (list: [number, number, number][]) => list.map(([turn, r, size]) => disc(...polar(r, turn), size)).join('');

/** Waves that roll around the badge. Every one has a crest that falls over. */
function surf(count: number, low: number, high: number) {
  const step = 360 / count;
  const wave = (i: number) => (u: number, v: number) => at(low + (high - low) * v, (i + u) * step);
  const each = (make: (p: ReturnType<typeof wave>, i: number) => string) => Array.from({ length: count }, (_, i) => make(wave(i), i)).join('');
  return {
    outline: `${each((p, i) => `${i ? '' : `M${p(0, 0)}`}C${p(0.26, 0)} ${p(0.34, 0.62)} ${p(0.56, 0.9)}C${p(0.7, 1.06)} ${p(0.98, 1.02)} ${p(1.06, 0.72)}C${p(1.08, 0.6)} ${p(1, 0.56)} ${p(0.94, 0.64)}C${p(0.84, 0.74)} ${p(0.74, 0.56)} ${p(0.78, 0.3)}C${p(0.81, 0.1)} ${p(0.9, 0)} ${p(1, 0)}`)}Z`,
    foam: each((p) => `M${p(0.5, 0.78)}C${p(0.66, 0.98)} ${p(0.92, 0.98)} ${p(1.02, 0.72)}`),
  };
}

/** The grooves between the strands of a rope that lies around the badge. */
const twist = (count: number, low: number, high: number, turn: number, lean: number) =>
  Array.from({ length: count }, (_, i) => {
    const p = (r: number, share: number) => at(low + (high - low) * r, turn + ((i + share * lean) * 360) / count);
    return `M${p(1, 0)}C${p(0.86, 0.34)} ${p(0.62, 0.36)} ${p(0.5, 0.5)}C${p(0.38, 0.64)} ${p(0.14, 0.66)} ${p(0, 1)}`;
  }).join('');

/* ---------- small sculptures ---------- */

/** A print of the right foot, about 110 wide and 170 high, around its middle. */
const SOLE = 'M-34 -20C-32 -40 -14 -46 2 -44C24 -42 36 -26 34 -2C33 18 27 30 26 46C25 66 14 78 -2 78C-18 78 -27 66 -25 48C-24 34 -16 24 -18 10C-20 0 -35 -4 -34 -20Z';
const TOES: [number, number, number][] = [[-29, -65, 15.5], [-2, -75, 10.5], [19, -70, 9.5], [36, -58, 8.5], [48, -42, 7.5]];

/** A jigsaw piece around (0, 0). Knobs: 1 is out, -1 is in. */
function jigsaw(size: number, knobs: [number, number, number, number]): string {
  const [h, c] = [size / 2, size * 0.1];
  const p = (turn: number, u: number, v: number) => put(`M${u * size} ${-h - v * size}`, 0, 0, turn).slice(1);
  return `${knobs.map((k, i) => {
    const q = (u: number, v: number) => p(i * 90, u, v * k);
    const start = `${i ? 'L' : 'M'}${p(i * 90, -0.5 + c / size, 0)}`;
    return `${start}L${q(-0.15, 0)}C${q(-0.07, 0)} ${q(-0.08, 0.05)} ${q(-0.11, 0.1)}C${q(-0.18, 0.2)} ${q(-0.1, 0.3)} ${q(0, 0.3)}C${q(0.1, 0.3)} ${q(0.18, 0.2)} ${q(0.11, 0.1)}C${q(0.08, 0.05)} ${q(0.07, 0)} ${q(0.15, 0)}L${p(i * 90, 0.5 - c / size, 0)}Q${p(i * 90, 0.5, 0)} ${p(i * 90, 0.5, -c / size)}`;
  }).join('')}Z`;
}

/** The knob of a big jigsaw piece as a stretch of its upper edge, from left to right around (0, 0). */
const KNOB = 'L-24 0C-13 0 -14 -7 -20 -14C-36 -34 -20 -52 0 -52C20 -52 36 -34 20 -14C14 -7 13 0 24 0';

const SPANNER = `M-70 -15L54 -15C64 -15 66 -22 72 -29C86 -46 112 -50 131 -37C139 -31 143 -26 141 -20C140 -16 137 -15 133 -15L110 -15C97 -15 91 -8 91 0C91 8 97 15 110 15L133 15C137 15 140 16 141 20C143 26 139 31 131 37C112 50 86 46 72 29C66 22 64 15 54 15L-70 15C-74 28 -86 37 -101 37C-121 37 -138 21 -138 0C-138 -21 -121 -37 -101 -37C-86 -37 -74 -28 -70 -15Z`;

const HEART = 'M0 62C-10 62 -72 18 -72 -22C-72 -46 -54 -62 -34 -62C-18 -62 -6 -54 0 -42C6 -54 18 -62 34 -62C54 -62 72 -46 72 -22C72 18 10 62 0 62Z';
const SHIELD = 'M0 -112C20 -97 48 -90 80 -90C89 -90 94 -85 94 -76C95 5 75 75 9 109C3 112 -3 112 -9 109C-75 75 -95 5 -94 -76C-94 -85 -89 -90 -80 -90C-48 -90 -20 -97 0 -112Z';

/** A feather along a curve from `root` over `bend` to `tip`, as wide as `width` in the middle. */
function plume(root: Point, bend: Point, tip: Point, width: number): string {
  const spot = (t: number, side: number): Point => {
    const along = (i: 0 | 1) => (1 - t) ** 2 * root[i] + 2 * t * (1 - t) * bend[i] + t * t * tip[i];
    const slope = (i: 0 | 1) => 2 * (1 - t) * (bend[i] - root[i]) + 2 * t * (tip[i] - bend[i]);
    const [dx, dy] = [slope(0), slope(1)];
    const out = (side * width * (t > 0.9 ? 0.31 : 0.5 - 0.1 * (1 - t))) / Math.hypot(dx, dy);
    return [along(0) - dy * out, along(1) + dx * out];
  };
  return blob([spot(0, -1), spot(0.36, -1), spot(0.72, -1), spot(0.93, -1), tip, spot(0.93, 1), spot(0.72, 1), spot(0.36, 1), spot(0, 1)], 1);
}

/** A leaf from (0, 0) to (100, 0). */
const LEAF = 'M0 0C6 -30 44 -44 94 -7C100 -1 100 4 96 9C70 34 20 30 0 0Z';
const LEAF_LOW = 'M0 0C30 -6 66 -6 96 2C99 5 98 7 96 9C70 34 20 30 0 0Z';

/** A leaf at (x, y). Its lower half lies in the shade. */
function leaf(a: Art, x: number, y: number, length: number, turn: number, paint: Paint, flip = 1) {
  const place = (d: string) => put(d, x, y, turn * flip, length / 100, flip);
  mass(a, place(LEAF), paint, length * 0.05, () => a.flat(place(LEAF_LOW), rampFor(paint).deep, 0.5));
}

/** A tree is a One with a Zero on it. It stands on (x, y). */
function tree(a: Art, x: number, y: number, h: number, r: number, crown: Paint) {
  mass(a, bar(x - r * 0.19, y - h + r * 0.7, r * 0.38, h - r * 0.6, 5), 'bark', 3);
  mass(a, ellipse(x, y - h, r, r), crown, r * 0.14, () => {
    a.dot(x + r * 0.34, y - h + r * 0.4, r * 0.34, r * 0.3, rampFor(crown).deep, 0.35);
    a.dot(x - r * 0.4, y - h + r * 0.3, r * 0.2, r * 0.17, rampFor(crown).deep, 0.25);
  });
  a.shine(x - r * 0.36, y - h - r * 0.44, r * 0.24, r * 0.12, -36, 0.75);
}

/** A mountain of rock with a cap of snow. */
function peak(a: Art, outline: string, dark: string, cap: string, paint: Ramp, px: number) {
  mass(a, outline, paint, px, () => {
    a.flat(dark, paint.deep, 0.55);
    a.flat(put(cap, 2, 6), paint.shade, 0.35);
    a.flat(cap, a.linear([[0, '#FFFFFF'], [1, '#E9F1FF']]));
    a.clip(cap, () => a.flat(dark, '#B4C6F0'));
  });
}

/* ---------- cups ---------- */

const BRONZE: Ramp = { light: '#FFE0C2', base: '#E0935C', deep: '#AE5A38', shade: '#6E3029' };
const SILVER: Ramp = { light: '#FFFFFF', base: '#D3DDF6', deep: '#8FA0D6', shade: '#4C5B98' };

const MID = 256;
/** How flat the mouth of a cup looks. */
const FLAT = 0.2;

/** A shape that was turned on a lathe: the right half from the top to the bottom, as curves [x, y, x, y, radius, height]. */
function lathe(r0: number, y0: number, curves: number[][]): string {
  const ends = [[r0, y0], ...curves.map((c) => [c[4], c[5]])];
  const [r1, y1] = ends[curves.length];
  const right = curves.map(([a, b, c, d, r, y]) => `C${MID + a} ${b} ${MID + c} ${d} ${MID + r} ${y}`).join('');
  const left = curves.map(([a, b, c, d], i) => `C${MID - c} ${d} ${MID - a} ${b} ${MID - ends[i][0]} ${ends[i][1]}`).reverse().join('');
  return `M${MID + r0} ${y0}${right}A${r1} ${round(r1 * FLAT)} 0 0 1 ${MID - r1} ${y1}${left}A${r0} ${round(r0 * FLAT)} 0 0 1 ${MID + r0} ${y0}Z`;
}

/** Polished metal: a band of light on the left, dark on the right, and a glow at the very edge. */
function turned(a: Art, d: string, m: Ramp, inside?: () => void, under = 0.5) {
  const id = outline(a, d);
  const clip = a.def((key) => `<clipPath id="${key}"><use href="#${id}"/></clipPath>`);
  const sheen = a.linear([[0, mix(m.base, m.deep, 0.7)], [0.07, m.base], [0.22, m.light], [0.36, m.base], [0.62, mix(m.base, m.deep, 0.25)], [0.83, m.deep], [0.94, mix(m.deep, m.shade, 0.6)], [1, mix(m.deep, m.base, 0.5)]], 0);
  a.raw(`<g clip-path="url(#${clip})">${layer(id, sheen)}${layer(id, a.linear([[0, m.light, 0.3], [0.3, m.light, 0], [0.5, m.shade, 0], [1, m.shade, under]]))}`);
  inside?.();
  a.raw('</g>');
}

/** A round step of a foot: its side and the face you look down on. */
function step(a: Art, r: number, y: number, h: number, m: Ramp, inside?: () => void) {
  turned(a, lathe(r, y, [[r + 5, y + h * 0.3, r + 5, y + h * 0.7, r, y + h]]), m, inside);
  a.dot(MID, y, r, r * FLAT, a.linear([[0, mix(m.base, m.light, 0.75)], [0.5, mix(m.base, m.light, 0.3)], [1, mix(m.base, m.deep, 0.35)]], 0));
  a.line(`M${MID - r + 2} ${y + 1}A${r} ${round(r * FLAT)} 0 0 0 ${MID + r - 2} ${y + 1}`, a.linear([[0, '#FFFFFF', 0.9], [0.5, m.light, 0.7], [1, m.light, 0.1]], 0), 4);
}

/** The foot of a cup: a slim neck that opens like a bell. `y` is its lower edge. */
function bell(a: Art, neck: number, top: number, r: number, y: number, m: Ramp) {
  const h = y - top;
  turned(a, lathe(neck, top, [[neck * 0.7, top + h * 0.3, neck * 0.95, top + h * 0.5, neck * 1.7, top + h * 0.6], [r * 0.86, top + h * 0.72, r, top + h * 0.74, r, y]]), m, () => {
    a.line(`M${MID - r} ${y - 5}A${r} ${round(r * FLAT)} 0 0 0 ${MID + r} ${y - 5}`, m.shade, 5, 0.35);
  }, 0.22);
}

/** The mouth of a cup with its rolled lip. */
function mouth(a: Art, r: number, y: number, m: Ramp, thick = 17) {
  a.dot(MID, y, r, r * FLAT, a.linear([[0, m.shade], [0.5, mix(m.shade, m.deep, 0.5)], [1, mix(m.deep, m.base, 0.55)]], 0));
  a.dot(MID - 4, y + r * FLAT * 0.5, r * 0.9, r * FLAT * 0.6, m.light, 0.14);
  a.ring(MID, y, r + thick * 0.4, r * FLAT + thick * 0.5, thick, m);
}

/** What stands in a cup is hidden behind the front of its lip. */
const inCup = (a: Art, r: number, y: number, content: () => void) => a.clip(`M0 0L512 0L512 ${y}L${MID + r} ${y}A${r} ${round(r * FLAT)} 0 0 1 ${MID - r} ${y}L0 ${y}Z`, content);

/** A place on the side of a cup: `turn` 0 is the front, 90 the right edge. */
const onCup = (r: number, y: number, turn: number): Point => [round(MID + r * Math.sin(rad(turn))), round(y + r * FLAT * Math.cos(rad(turn)))];

/** Zeros and Ones, engraved around a cup. */
function frieze(a: Art, r: number, y: number, h: number, count: number, m: Ramp, reach = 62) {
  const marks = Array.from({ length: count }, (_, i) => {
    const turn = -reach + (2 * reach * i) / (count - 1);
    const [x, on] = onCup(r, y, turn);
    return i % 2 ? `M${x} ${on - h / 2}L${x} ${on + h / 2}` : ellipse(x, on, h * 0.4 * Math.cos(rad(turn)), h / 2);
  }).join('');
  a.group('translate(1.5 2.5)', () => a.line(marks, m.light, 5.5, 0.8));
  a.line(marks, mix(m.deep, m.shade, 0.45), 5.5, 0.9);
}

/** Round lobes around the lower part of a cup, along one curve of its outline: from [radius, height] over the curve. */
function flutes(a: Art, [r0, y0]: Point, [x1, y1, x2, y2, r3, y3]: number[], count: number, m: Ramp) {
  const paint = a.linear([[0, m.light, 0.95], [0.4, m.light, 0.12], [0.6, m.shade, 0.04], [1, m.shade, 0.6]], 0);
  for (let i = 0; i < count; i++) {
    const [from, to] = [-90 + (180 * i) / count, -90 + (180 * (i + 1)) / count];
    const p = (r: number, y: number, turn: number) => onCup(r, y, turn).join(' ');
    const wide = (onCup(r0, y0, to)[0] - onCup(r0, y0, from)[0]) / 2;
    a.flat(`M${p(r3, y3, from)}C${p(x2, y2, from)} ${p(x1, y1, from)} ${p(r0, y0, from)}A${round(wide)} ${round(Math.max(wide, 12) * 0.8)} 0 0 1 ${p(r0, y0, to)}C${p(x1, y1, to)} ${p(x2, y2, to)} ${p(r3, y3, to)}Z`, paint);
  }
}

/** The signature highlight of the house: a white One and a white dot. */
const gleam = (a: Art, d: string, [x, y]: Point, width = 12) => a.line(d, '#FFFFFF', width, 0.85).line(`M${x} ${y}L${x} ${y + 0.5}`, '#FFFFFF', width, 0.75);

/** A round plate of enamel in a frame of metal, on the front of a cup. */
function medallion(a: Art, x: number, y: number, r: number, m: Ramp, paint: Ramp) {
  a.dot(x + 5, y + 8, r, r, m.shade, 0.5);
  a.dot(x, y, r, r, a.linear([[0, mix(m.light, '#FFFFFF', 0.4)], [0.45, m.base], [1, m.shade]], 52));
  a.dot(x, y, r - 10, r - 10, paint.shade);
  a.dot(x + 1.5, y + 3, r - 11, r - 12, a.volume(paint));
}

const CROWN = 'M-37 18L-42 -16C-43 -22 -36 -25 -32 -20L-18 -3L-5 -29C-3 -34 3 -34 5 -29L18 -3L32 -20C36 -25 43 -22 42 -16L37 18C36 25 32 28 26 28L-26 28C-32 28 -36 25 -37 18Z';

export default {
  'badge-first-steps': () =>
    draw('reward-badge-first-steps', (a) => {
      const { coral, blue } = RAMPS;
      // The ribbon hangs from a One and holds a Zero.
      mass(a, 'M162 36L350 36L350 92L290 178L222 178L162 92Z', blue, 7, () => {
        a.flat('M192 30L222 30L222 190L192 190ZM290 30L320 30L320 190L290 190Z', a.linear([[0, '#FFFFFF'], [1, '#D3E0FF']]));
        a.flat('M150 36L362 36L362 74L150 74Z', a.linear([[0, blue.shade, 0.75], [1, blue.shade, 0]]));
      });
      mass(a, bar(146, 14, 220, 38, 19), GOLD, 7);
      a.shine(196, 25, 27, 5, 0, 0.9);
      a.group('translate(41 106) scale(.86)', () => {
        a.ring(CX, 47, 38, 36, 15, GOLD);
        plate(a, ellipse(CX, CY, 190, 190), GOLD);
        hollow(a, { light: '#FF9C8F', base: '#EF5560', deep: '#C93452', shade: '#8E1F4C' });
        zero(a, coral);
        const print: Ramp = { light: '#FFFFFF', base: '#FFF1D6', deep: '#F0B67E', shade: '#C9765C' };
        for (const [dx, dy, side] of [[-48, 32, -1], [43, -18, 1]] as const) {
          const place = (d: string) => put(d, CX + dx, CY + dy, 9, 0.98, side);
          const toes = TOES.map(([tx, ty, r]) => place(disc(tx, ty, r)));
          cast(a, place(SOLE) + toes.join(''), '#7E1240');
          mass(a, place(SOLE), print, 6);
          mass(a, toes[0], print, 4);
          mass(a, toes.slice(1).join(''), print, 3);
        }
      });
    }),

  'badge-explorer': () =>
    draw('reward-badge-explorer', (a) => {
      const { blue, turquoise, red } = RAMPS;
      const sea = surf(10, 178, 222);
      plate(a, sea.outline, { ...turquoise, light: '#9BF3E6' }, { bevel: 0, inside: () => a.line(sea.foam, '#FFFFFF', 13, 0.95) });
      hollow(a, IVORY, { rays: 0, inside: () => {
        const ray = (turn: number, reach: number, half: number, color: string) => {
          a.flat(put(`M0 0L${half} ${-half}L${reach} 0Z`, CX, CY, turn), color, 0.55);
          a.flat(put(`M0 0L${half} ${half}L${reach} 0Z`, CX, CY, turn), color, 0.95);
        };
        for (const turn of [45, 135, 225, 315]) ray(turn, 66, 13, '#F0D3A2');
        for (const turn of [0, 90, 180, 270]) ray(turn, 88, 17, '#EBC48A');
        a.line(Array.from({ length: 16 }, (_, i) => (i % 4 ? `M${at(103, i * 22.5)}L${at(109, i * 22.5)}` : '')).join(''), '#C9925A', 6);
        a.line([0, 90, 180].map((turn) => `M${at(100, turn)}L${at(109, turn)}`).join(''), blue.deep, 13);
        a.line(`M${at(100, 270)}L${at(109, 270)}`, red.base, 13);
      } });
      zero(a, blue);
      const needle = (d: string) => put(d, CX, CY, -52);
      const outline = needle(facet([[-112, 0, 24], [0, -32, 16], [112, 0, 24], [0, 32, 16]]));
      cast(a, outline, '#7F4A33', 0.4, [6, 11]);
      a.clip(outline, () => {
        a.flat(needle('M-120 -40L0 -40L0 0L-120 0Z'), mix(blue.base, blue.light, 0.42));
        a.flat(needle('M-120 0L0 0L0 40L-120 40Z'), blue.deep);
        a.flat(needle('M0 -40L120 -40L120 0L0 0Z'), mix(red.base, red.light, 0.45));
        a.flat(needle('M0 0L120 0L120 40L0 40Z'), mix(red.base, red.deep, 0.55));
      });
      cast(a, ellipse(CX, CY, 20, 20), '#5E1230', 0.4, [3, 5]);
      a.ball(CX, CY, 20, 20, GOLD, { shade: 0.12 });
    }),

  'badge-counting': () =>
    draw('reward-badge-counting', (a) => {
      const { purple, yellow, pink, turquoise, wood } = RAMPS;
      const bead = (paint: Ramp) => a.def((id) => `<g id="${id}"><circle r="27" fill="${paint.deep}"/><circle cx="-1.6" cy="-2" r="25" fill="${mix(paint.deep, paint.base, 0.55)}"/><circle cx="-3" cy="-3.6" r="23" fill="${a.volume(paint)}"/><ellipse cx="-10" cy="-12" rx="7" ry="4" fill="#fff" opacity=".85" transform="rotate(-38 -10 -12)"/></g>`);
      const beads = [bead(yellow), bead({ ...purple, light: '#E6DAFF', base: '#A98BFA', deep: '#7A4FE6' }), bead(pink)];
      for (let i = 0; i < 21; i++) {
        const [x, y] = polar(189, (i * 360) / 21 - 90);
        a.raw(`<use href="#${beads[i % 3]}" x="${x}" y="${y}"/>`);
      }
      depth(a, ellipse(CX, CY, R, R), { ...purple, deep: '#5A2FC4' }, [6, 9]);
      hollow(a, { light: '#B79BFA', base: '#6D3FD9', deep: '#4B26A6', shade: '#2F1670' });
      zero(a, purple);
      // One, two, three: rings on three poles.
      const stacks: [number, number, Ramp][] = [[-66, 1, pink], [0, 2, yellow], [66, 3, turquoise]];
      const foot = CY + 66;
      const parts = [bar(CX - 104, foot, 208, 32, 16), ...stacks.map(([x, count]) => bar(CX + x - 31, foot - count * 42, 62, count * 42, 20))].join('');
      cast(a, parts, '#251058', 0.5);
      for (const [x, count, paint] of stacks) {
        mass(a, bar(CX + x - 8, foot - count * 42 - 20, 16, 50 + count * 40, 8), IVORY, 3);
        for (let i = 0; i < count; i++) {
          mass(a, bar(CX + x - 31, foot - (i + 1) * 42 + 1, 62, 41, 20), paint, 5);
          a.shine(CX + x - 13, foot - (i + 1) * 42 + 12, 9, 3.6, -8, 0.85);
        }
      }
      mass(a, bar(CX - 104, foot, 208, 32, 16), wood, 5);
      a.shine(CX - 66, foot + 9, 20, 3.4, 0, 0.8);
    }),

  'badge-words': () =>
    draw('reward-badge-words', (a) => {
      const { leaf: green, coral, yellow } = RAMPS;
      // The badge itself is a speech bubble.
      const r = 196;
      a.group('translate(4 -8)', () => {
        plate(a, `M${at(r, 150)}A${r} ${r} 0 1 1 ${at(r, 116)}C${round(CX - 104)} ${CY + 204} ${CX - 146} ${CY + 222} ${CX - 178} ${CY + 218}C${CX - 188} ${CY + 216} ${CX - 188} ${CY + 208} ${CX - 182} ${CY + 200}C${CX - 166} ${CY + 180} ${CX - 164} ${CY + 140} ${at(r, 150)}Z`, yellow);
        hollow(a, { light: '#A6E27A', base: '#3FA860', deep: '#1F7F55', shade: '#0F5148' });
        zero(a, green);
        const [x, y] = [CX, CY + 30];
        const half = (side: number, w: number, top: number, low: number) =>
          `M${x} ${y - top}C${x + side * w * 0.28} ${y - top - 20} ${x + side * w * 0.66} ${y - top - 24} ${x + side * w} ${y - top - 16}L${x + side * (w + 5)} ${y + low - 16}C${x + side * w * 0.68} ${y + low - 22} ${x + side * w * 0.28} ${y + low - 18} ${x} ${y + low}Z`;
        const cover = half(-1, 116, 34, 78) + half(1, 116, 34, 78);
        cast(a, cover, '#0B3F3A', 0.5);
        mass(a, cover, coral, 6);
        for (const side of [-1, 1]) {
          a.flat(half(side, 105, 36, 67), '#D9AE7C');
          a.flat(half(side, 104, 41, 61), side < 0 ? a.linear([[0, '#FFFFFF'], [0.6, '#FFF9EC'], [1, '#E2C59B']], 0) : a.linear([[0, '#E8CFA8'], [0.35, '#FFF9EC'], [1, '#FFFDF6']], 0));
        }
        a.line([0, 20, 40].map((d) => `M${x - 86} ${y - 36 + d}C${x - 64} ${y - 40 + d} ${x - 46} ${y - 38 + d} ${x - 24} ${y - 30 + d}M${x + 86} ${y - 36 + d}C${x + 64} ${y - 40 + d} ${x + 46} ${y - 38 + d} ${x + 24} ${y - 30 + d}`).join(''), '#A3B1E6', 7.5);
        // What comes out of a book.
        a.ring(x - 58, y - 100, 24, 28, 13, 'yellow');
        mass(a, bar(x - 11, y - 142, 18, 58, 9), IVORY, 3);
        mass(a, star(x + 58, y - 100, 35, 17, 5, -80, 0.32), yellow, 4);
      });
    }),

  'badge-logic': () =>
    draw('reward-badge-logic', (a) => {
      const { turquoise, purple, yellow } = RAMPS;
      // Four pieces of a jigsaw, with knobs that turn like a windmill.
      const h = 178;
      const quarter = `M0 0L-${h} 0L-${h} -${h - 54}Q-${h} -${h} -${h - 54} -${h}${put(KNOB, -h / 2, -h)}L0 -${h}Z`;
      const pieces = [0, 1, 2, 3].map((i) => put(quarter, CX, CY, i * 90));
      const lilac: Ramp = { light: '#EFE6FF', base: '#B79BFA', deep: '#8A63EE', shade: '#5B32C2' };
      depth(a, pieces.join(''), purple);
      pieces.forEach((piece, i) => mass(a, piece, i % 2 ? lilac : purple, 7, { bevel: 5 }));
      a.clip(pieces.join(''), () => a.dot(CX + 7, CY + 10, R + 1, R + 1, purple.shade, 0.45));
      hollow(a, { light: '#7DE8DA', base: '#0F9C93', deep: '#0A6F74', shade: '#074B57' });
      zero(a, turquoise);
      const piece = put(jigsaw(122, [1, -1, -1, 1]), CX + 4, CY + 10, -12);
      cast(a, piece, '#053B47', 0.5, [9, 13]);
      depth(a, piece, yellow, [5, 8]);
      mass(a, piece, yellow, 6, { bevel: 5 });
    }),

  'badge-coder': () =>
    draw('reward-badge-coder', (a) => {
      const { turquoise, yellow } = RAMPS;
      const indigo: Ramp = { light: '#B3A8FF', base: '#5B49E0', deep: '#3C2BB4', shade: '#251A78' };
      const [rx, ry, lean] = [226, 150, -24];
      const spot = (t: number) => put(`M${round(rx * Math.cos(rad(t)))} ${round(ry * Math.sin(rad(t)))}`, CX, CY, lean).slice(1).split(' ').map(Number) as Point;
      const orbit = `M${spot(0).join(' ')}A${rx} ${ry} ${lean} 0 1 ${spot(180).join(' ')}A${rx} ${ry} ${lean} 0 1 ${spot(0).join(' ')}Z`;
      a.tube(orbit, 26, turquoise);
      plate(a, ellipse(CX, CY, 181, 181), { light: '#8E9BE6', base: '#4A58A8', deep: '#34408A', shade: '#232C66' });
      hollow(a, { light: '#8B7BFF', base: '#2C2676', deep: '#1D1857', shade: '#120E3B' }, { rays: 0, inside: () => {
        for (const [x, y, r] of [[-96, -30, 3], [-60, -96, 4], [98, -44, 3.4], [94, 62, 4], [-100, 40, 3.6], [10, 112, 3], [30, -112, 3]] as const) a.dot(CX + x, CY + y, r, r, '#FFFFFF', 0.8);
      } });
      zero(a, indigo);
      a.clip(put('M-300 0L300 0L300 300L-300 300Z', CX, CY, lean), () => {
        a.clip(ellipse(CX, CY, 181, 181), () => a.group('translate(5 11)', () => a.line(orbit, '#150E50', 24, 0.45)));
        a.tube(orbit, 26, turquoise);
      });
      for (const [t, digit] of [[22, 0], [56, 1], [92, 0], [128, 1], [160, 0]] as const) {
        const [x, y] = spot(t);
        if (digit) mass(a, bar(x - 10, y - 25, 20, 50, 10), yellow, 4);
        else a.ring(x, y, 19, 23, 13, 'yellow');
      }
      // A little program: up, right, down, and there is the star.
      const tile = (x: number, y: number, paint: Paint, mark: (x: number, y: number) => void) => {
        const d = bar(CX + x - 41, CY + y - 41, 82, 82, 20);
        cast(a, d, '#0B0830', 0.5, [6, 14]);
        depth(a, d, paint, [0, 10]);
        mass(a, d, paint, 5, { bevel: 4 });
        mark(CX + x, CY + y);
      };
      const arrow = 'M0 -25C3 -25 5 -24 7 -22L24 -5C28 -1 26 5 20 5L10 5L10 19C10 23 8 25 4 25L-4 25C-8 25 -10 23 -10 19L-10 5L-20 5C-26 5 -28 -1 -24 -5L-7 -22C-5 -24 -3 -25 0 -25Z';
      const go = (turn: number) => (x: number, y: number) => {
        a.flat(put(arrow, x + 2, y + 3, turn), '#0B6470', 0.55);
        a.flat(put(arrow, x, y, turn), '#FFFFFF');
      };
      tile(-44, -50, turquoise, go(90));
      tile(44, -50, turquoise, go(180));
      tile(-44, 40, turquoise, go(0));
      tile(44, 40, { ...yellow, light: '#FFF0B0' }, (x, y) => {
        a.flat(star(x + 2, y + 5, 30, 15, 5, -90, 0.3), yellow.shade, 0.55);
        a.flat(star(x, y + 2, 30, 15, 5, -90, 0.3), '#FFFFFF');
      });
    }),

  'badge-scientist': () =>
    draw('reward-badge-scientist', (a) => {
      const { orange, turquoise, lime } = RAMPS;
      const green: Ramp = { light: '#D3F28C', base: '#7CCB3F', deep: '#4A9E3C', shade: '#2A7444' };
      // A molecule: six Zeros, held together by six Ones.
      const corner = (i: number) => polar(191, i * 60 - 90);
      const bonds = Array.from({ length: 6 }, (_, i) => {
        const [[x0, y0], [x1, y1]] = [corner(i), corner(i + 1)];
        return put(bar(0, -17, Math.hypot(x1 - x0, y1 - y0), 34, 17), x0, y0, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI);
      }).join('');
      depth(a, bonds, turquoise);
      mass(a, bonds, turquoise, 6, { bevel: 4 });
      for (let i = 0; i < 6; i++) {
        const [x, y] = corner(i);
        a.dot(x + 8, y + 11, 32, 32, orange.shade);
        mass(a, ellipse(x, y, 33, 33), orange, 6);
        a.shine(x - 12, y - 15, 9, 5, -36, 0.85);
      }
      depth(a, ellipse(CX, CY, R, R), { ...green, deep: '#2F7F4E' }, [6, 9]);
      hollow(a, { light: '#5FD8CC', base: '#12867F', deep: '#0B5F68', shade: '#07424F' });
      zero(a, green);
      const [x, y] = [CX, CY + 8];
      const body = (k: number) => put('M-24 -96L24 -96L24 -36C24 -26 26 -20 30 -13L82 66C94 86 84 104 62 104L-62 104C-84 104 -94 86 -82 66L-30 -13C-26 -20 -24 -26 -24 -36Z', x, y + 4 * (1 - k), 0, k);
      cast(a, body(1) + bar(x - 36, y - 114, 72, 24, 12), '#053B47', 0.5);
      const glass: Ramp = { light: '#FFFFFF', base: '#D3EEF6', deep: '#8CC4DB', shade: '#5FA3C4' };
      mass(a, body(1), glass, 6);
      a.clip(body(0.86), () => {
        mass(a, `M${x - 110} ${y + 14}C${x - 60} ${y + 2} ${x - 30} ${y + 28} ${x + 14} ${y + 16}C${x + 50} ${y + 6} ${x + 70} ${y + 14} ${x + 110} ${y + 18}L${x + 110} ${y + 110}L${x - 110} ${y + 110}Z`, orange, 6);
        for (const [bx, by, r] of [[-36, 62, 11], [6, 44, 8], [34, 70, 13], [-4, 78, 6], [-54, 82, 6]] as const) {
          a.dot(x + bx, y + by, r, r, lime.light, 0.75);
          a.shine(x + bx - r * 0.3, y + by - r * 0.35, r * 0.34, r * 0.24, -34, 0.95);
        }
      });
      a.line(`M${x - 13} ${y - 82}L${x - 13} ${y - 40}M${x - 26} ${y - 2}L${x - 54} ${y + 42}`, '#FFFFFF', 8, 0.95);
      mass(a, bar(x - 36, y - 114, 72, 24, 12), glass, 5);
      for (const [bx, by, r] of [[-10, -142, 13], [22, -160, 17], [-14, -182, 10]] as const) a.ball(x + bx, y + by, r, r, { ...orange, light: '#FFE3A8', base: '#FFB04A' });
    }),

  'badge-artist': () =>
    draw('reward-badge-artist', (a) => {
      const { pink, wood, turquoise, yellow, coral, blue } = RAMPS;
      // The plate is a palette with a hole for the thumb.
      const thumb: [number, number, number] = [CX + 166, CY + 128, 24];
      const board = `M${CX - 40} ${CY - 206}C${CX + 60} ${CY - 226} ${CX + 170} ${CY - 170} ${CX + 206} ${CY - 70}C${CX + 226} ${CY - 10} ${CX + 226} ${CY + 60} ${CX + 218} ${CY + 122}C${CX + 212} ${CY + 176} ${CX + 172} ${CY + 200} ${CX + 128} ${CY + 184}C${CX + 96} ${CY + 172} ${CX + 78} ${CY + 186} ${CX + 40} ${CY + 200}C${CX - 60} ${CY + 226} ${CX - 176} ${CY + 176} ${CX - 210} ${CY + 70}C${CX - 242} ${CY - 60} ${CX - 160} ${CY - 184} ${CX - 40} ${CY - 206}Z`;
      plate(a, board + disc(...thumb, -1), wood);
      const paints: [number, number, string, string, string][] = [[176, 189, '#FF8B80', '#EB2A35', '#B9173B'], [206, 191, '#FFC48A', '#FF8412', '#E05A0C'], [235, 190, '#FFF0A0', '#FFD41F', '#F2A90A'], [264, 188, '#9BE58A', '#33B548', '#1B8A49'], [292, 189, '#D9AEFF', '#9238E6', '#6C1FB8'], [347, 192, '#8DF0E2', '#12B9A8', '#0C857F']];
      for (const [turn, r, light, base, deep] of paints) {
        const [x, y] = polar(r, turn);
        a.dot(x + 4, y + 6, 22, 21, wood.shade, 0.45);
        mass(a, ellipse(x, y, 22, 21), { light, base, deep, shade: deep }, 4);
        a.shine(x - 8, y - 9, 7, 4, -36, 0.9);
      }
      hollow(a, { light: '#FFFFFF', base: '#FFF6E8', deep: '#F2CFAE', shade: '#C98A7C' }, { rays: 0 });
      zero(a, { ...pink, base: '#FF7DB3', deep: '#DE4A90' });
      // A rainbow, and the brush that is just finishing it.
      const [x, y] = [CX - 8, CY + 62];
      for (const [r, paint, to] of [[39, turquoise, 360], [67, yellow, 360], [95, coral, 306]] as const) {
        a.line(arc(r, 180, to, x + 3, y + 5), '#C98A7C', 27, 0.35);
        a.tube(arc(r, 180, to, x, y), 27, paint);
      }
      const brush = (d: string) => put(d, x + 62, y - 92, -47, 1.04);
      const handle = 'M44 -15C60 -23 78 -24 98 -18C122 -11 146 -10 168 -11C184 -11 184 11 168 11C146 10 122 11 98 18C78 24 60 23 44 15Z';
      const ferrule = 'M46 -16C43 -6 43 6 46 16L2 20C-3 7 -3 -7 2 -20Z';
      const tuft = 'M-44 14C-46 2 -36 -28 -12 -28C-5 -27 1 -24 6 -20L6 20C-2 25 -10 28 -20 27C-32 26 -42 22 -44 14Z';
      a.clip(board, () => cast(a, brush(handle + ferrule + tuft), '#8E3A6A', 0.4, [7, 11]));
      mass(a, brush(handle), blue, 6);
      a.line(brush('M68 -11C88 -14 106 -9 128 -5'), '#FFFFFF', 5, 0.75);
      mass(a, brush(tuft), { ...coral, base: '#FF5C62' }, 5);
      a.shine(...(brush('M-20 -15').slice(1).split(' ').map(Number) as Point), 9, 4, -66, 0.85);
      mass(a, brush(ferrule), STEEL, 5, () => a.line(brush('M18 -26C14 -8 14 8 18 26'), STEEL.shade, 4, 0.6));
    }),

  'badge-traveller': () =>
    draw('reward-badge-traveller', (a) => {
      const { orange, leaf: green, coral } = RAMPS;
      // High up between the clouds.
      const cloud: Ramp = { light: '#FFFFFF', base: '#EEF5FF', deep: '#A9C3F2', shade: '#7C97D6' };
      const far = puffs([[4, 178, 46], [42, 184, 40], [76, 178, 48], [112, 184, 38], [146, 180, 46], [184, 184, 42], [218, 180, 46], [252, 184, 40], [288, 180, 48], [328, 184, 40]]);
      depth(a, far, { ...cloud, base: '#C4D8FA', deep: '#93AEE8' }, [6, 10]);
      mass(a, far, { ...cloud, base: '#DCE9FF' }, 8);
      const near = puffs([[20, 176, 32], [58, 176, 30], [96, 176, 32], [128, 176, 30], [166, 176, 32], [202, 176, 30], [236, 176, 32], [270, 176, 30], [308, 176, 32], [348, 176, 28]]);
      mass(a, near, cloud, 6);
      a.dot(CX + 5, CY + 8, R + 1, R + 1, '#5B7BC8', 0.4);
      hollow(a, { light: '#FFFFFF', base: '#BFE6FF', deep: '#7DBDEB', shade: '#4A83BE' }, { rays: 0 });
      zero(a, orange);
      const ocean: Ramp = { light: '#8FD0FF', base: '#2F86EE', deep: '#1C52C4', shade: '#1E2F86' };
      const [x, y, r] = [CX - 4, CY + 10, 92];
      cast(a, ellipse(x, y, r, r), '#2C5F96', 0.45);
      const land = [
        'M-34 -86C-20 -94 6 -92 14 -84C8 -78 -4 -80 -8 -72C-18 -66 -36 -74 -34 -86Z',
        'M-22 -28C-14 -46 8 -52 26 -46C38 -44 42 -34 50 -24C58 -16 70 -18 66 -8C58 6 46 12 44 28C42 46 32 66 20 68C8 66 6 48 2 34C-2 20 -20 14 -28 2C-32 -8 -28 -18 -22 -28Z',
        'M6 -58C12 -72 30 -78 44 -72C58 -66 72 -52 78 -38C70 -34 58 -42 48 -46C34 -50 14 -48 6 -58Z',
        'M-96 -10C-84 -20 -70 -12 -62 2C-56 14 -64 22 -68 36C-72 48 -80 54 -90 46C-98 32 -104 6 -96 -10Z',
      ].map((d) => put(d, x, y, 8)).join('');
      mass(a, ellipse(x, y, r, r), ocean, 9, () => {
        a.flat(put(land, 3, 5), ocean.shade, 0.35);
        a.clip(land, () => a.dot(x, y, r, r, a.volume(green)));
      });
      a.shine(x - 40, y - 48, 18, 9, -40, 0.85);
      // The way of the plane, and the plane itself.
      a.raw(`<path d="M${x - 104} ${y + 62}C${x - 60} ${y + 112} ${x + 60} ${y + 116} ${x + 108} ${y + 30}C${x + 122} ${y} ${x + 122} ${y - 30} ${x + 112} ${y - 62}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-dasharray="4 19"/>`);
      const plane = (d: string) => put(d, x + 96, y - 98, -112, 0.98);
      const wing = 'M-8 -10L-30 -66C-32 -73 -26 -76 -20 -72L26 -14Z';
      const other = 'M-8 10L-30 66C-32 73 -26 76 -20 72L26 14Z';
      const body = 'M-66 -6C-66 -14 -50 -16 -30 -16L30 -17C52 -16 72 -8 72 0C72 8 52 16 30 17L-30 16C-50 16 -66 14 -66 6Z';
      const tail = 'M-62 -8L-74 -34C-75 -39 -69 -41 -65 -38L-42 -12ZM-62 8L-74 34C-75 39 -69 41 -65 38L-42 12Z';
      cast(a, plane(wing + other + body + tail), '#7A3A2A', 0.36, [6, 10]);
      mass(a, plane(tail), coral, 3);
      mass(a, plane(wing + other), coral, 4);
      mass(a, plane(body), { light: '#FFFFFF', base: '#F6F9FF', deep: '#B9C8EE', shade: '#8FA3D8' }, 5);
      a.flat(plane('M44 -11C54 -9 60 -5 60 0C60 5 54 9 44 11C40 6 40 -6 44 -11Z'), '#3A4890');
    }),

  'badge-helper': () =>
    draw('reward-badge-helper', (a) => {
      const { yellow, red } = RAMPS;
      const sky: Ramp = { light: '#C5EBFF', base: '#4FB3F6', deep: '#2585DD', shade: '#1D5BB0' };
      plate(a, scallops(12, 188, 1.03, 15), yellow);
      hollow(a, { light: '#9CD8FF', base: '#2B7FE0', deep: '#1B59B8', shade: '#173A86' });
      zero(a, sky);
      // ZERO's hand and ONE's hand carry the heart together.
      const heart = put(HEART, CX, CY - 26, 0, 1.26);
      cast(a, heart, '#12306F', 0.45);
      mass(a, heart, red, 9);
      a.shine(CX - 50, CY - 66, 11, 23, 38, 0.85);
      a.shine(CX - 66, CY - 32, 5, 7, 20, 0.7);
      for (const side of [1, -1] as const) {
        a.dot(CX - side * 44 + 4, CY + 82, 54, 30, '#12306F', 0.38);
        a.group(`translate(${CX - side * 58} ${CY + 60}) scale(1.02)`, () => hand(a, side > 0 ? 'zero' : 'one', 'show', side));
      }
    }),

  'badge-engineer': () =>
    draw('reward-badge-engineer', (a) => {
      const { orange, turquoise } = RAMPS;
      plate(a, cog(CX, CY, 212, 180, 12, 15, [0.33, 0.21], [9, 12]), { ...STEEL, base: '#B9C6E8', deep: '#7F8DC0', shade: '#4A5690' });
      hollow(a, { light: '#8B9AE0', base: '#46549E', deep: '#303C7C', shade: '#1B2455' });
      zero(a, orange, { lip: STEEL });
      const wheel = cog(CX - 2, CY, 100, 78, 8, 12, [0.33, 0.21], [8, 9]) + disc(CX - 2, CY, 30, -1);
      cast(a, wheel, '#141B45', 0.5);
      depth(a, wheel, turquoise, [4, 6]);
      mass(a, wheel, turquoise, 6, { bevel: 4 });
      const spanner = put(SPANNER, CX, CY, -45, 1.06) + put(disc(-101, 0, 18, -1), CX, CY, -45, 1.06);
      cast(a, spanner, '#0A3F4C', 0.5, [8, 12]);
      depth(a, spanner, STEEL, [4, 6]);
      mass(a, spanner, STEEL, 5, () => a.line(put('M-58 0L48 0', CX, CY, -45, 1.06), STEEL.deep, 10, 0.6));
      a.line(put('M-56 -8L10 -8', CX, CY, -45, 1.06), '#FFFFFF', 4, 0.9);
    }),

  'badge-digital-hero': () =>
    draw('reward-badge-digital-hero', (a) => {
      const { blue, purple } = RAMPS;
      const feather: Ramp = { light: '#FBFDFF', base: '#DEE8FF', deep: '#93AAE8', shade: '#6577C2' };
      a.group('translate(36 46) scale(.88)', () => {
        // Wings, from the lowest feather to the highest.
        const feathers: [Point, Point, Point, number][] = [
          [[120, 92], [172, 112], [220, 94], 50],
          [[120, 62], [198, 80], [250, 38], 54],
          [[120, 26], [212, 36], [265, -30], 58],
          [[120, -12], [216, -12], [267, -108], 62],
          [[104, -56], [200, -64], [250, -190], 66],
        ];
        const wings = feathers.map(([root, bend, tip, width]) => {
          const d = put(plume(root, bend, tip, width), CX, CY);
          return d + mirrored(d);
        });
        depth(a, wings.join(''), feather, [6, 10]);
        for (const d of wings) {
          cast(a, d, '#5B6BB8', 0.35, [2, 10]);
          mass(a, d, feather, 6);
        }
        plate(a, ellipse(CX, CY, 183, 183), purple);
        hollow(a, { light: '#9D8BFF', base: '#4534B8', deep: '#2F2290', shade: '#1D1566' });
        zero(a, blue, { to: { ...purple, base: '#6A55F2' } });
        const crest = (k: number) => put(SHIELD, CX, CY - 4, 0, k);
        cast(a, crest(1.14), '#120B45', 0.5, [8, 13]);
        depth(a, crest(1.14), STEEL, [5, 8]);
        mass(a, crest(1.14), STEEL, 6);
        a.flat(put(crest(0.95), 1.5, 3), STEEL.shade);
        mass(a, crest(0.93), blue, 6, () => a.clip(`M${CX} 0L512 0L512 512L${CX} 512Z`, () => mass(a, crest(0.93), purple, 6)));
        const badge = star(CX, CY - 8, 66, 32, 5, -90, 0.32);
        cast(a, badge, '#141C5E', 0.45, [4, 7]);
        mass(a, badge, GOLD, 6);
        a.shine(CX - 15, CY - 33, 5, 12, 22, 0.85);
        a.line(`M${CX - 74} ${CY - 68}C${CX - 74} ${CY - 28} ${CX - 66} ${CY + 6} ${CX - 50} ${CY + 34}`, '#FFFFFF', 7, 0.5);
      });
    }),

  'badge-games': () =>
    draw('reward-badge-games', (a) => {
      const { coral, yellow, orange } = RAMPS;
      const green: Ramp = { light: '#C6F29A', base: '#6CCB62', deep: '#33A45C', shade: '#15694E' };
      const cream: Ramp = { light: '#FFFFFF', base: '#FFF3D9', deep: '#EBCB98', shade: '#B98F5E' };
      // A tower of the chess board, seen from above: twelve battlements in the two colours of the squares.
      const slice = (i: number, r: number, from: number, to: number) => `L${at(r, (i + from) * 30)}L${at(r, (i + to) * 30)}`;
      const wall = `M${Array.from({ length: 12 }, (_, i) => slice(i, 226, 0.06, 0.62) + slice(i, 196, 0.68, 1)).join('').slice(1)}Z`;
      plate(a, wall, green, { px: 6, inside: () => {
        for (let i = 0; i < 12; i += 2) a.flat(`M${CX} ${CY}${slice(i, 260, -0.16, 0.84)}Z`, a.linear([[0, cream.light], [0.5, cream.base], [1, cream.deep]], 55));
      } });
      hollow(a, { light: '#8BE7A8', base: '#1E9A6B', deep: '#0F7159', shade: '#094C45' });
      zero(a, coral);
      const foot = (d: string, paint: Paint, px: number) => {
        cast(a, d, '#053B33', 0.5, [8, 12]);
        mass(a, d, paint, px, { bevel: 3 });
      };
      // Two draughtsmen and the crowned One.
      for (const [x, y, paint] of [[-50, 58, 'snow'], [54, 66, 'coral']] as const) {
        foot(`M${CX + x - 34} ${CY + y - 10}V${CY + y + 6}A34 15 0 0 0 ${CX + x + 34} ${CY + y + 6}V${CY + y - 10}Z`, paint, 5);
        a.dot(CX + x, CY + y - 10, 34, 15, rampFor(paint).light).dot(CX + x, CY + y - 10, 22, 9, rampFor(paint).deep, 0.55).dot(CX + x, CY + y - 8.5, 21, 8, rampFor(paint).base);
      }
      foot(put('M-44 92C-48 70 -36 62 -24 58C-15 40 -17 6 -20 -26L20 -26C17 6 15 40 24 58C36 62 48 70 44 92Q0 104 -44 92Z', CX + 2, CY), yellow, 8);
      a.shine(CX - 10, CY + 10, 4.5, 24, 4, 0.7);
      mass(a, bar(CX - 28, CY - 34, 60, 17, 8), orange, 4);
      foot(put('M-27 -36L-42 -80C-43 -86 -37 -88 -33 -84L-17 -66L-5 -96C-3 -101 3 -101 5 -96L17 -66L33 -84C37 -88 43 -86 42 -80L27 -36Z', CX + 2, CY), yellow, 5);
      for (const [x, y] of [[-42, -86], [0, -102], [42, -86]] as const) a.ball(CX + 2 + x, CY + y, 8.5, 8.5, 'coral');
    }),

  'badge-never-give-up': () =>
    draw('reward-badge-never-give-up', (a) => {
      const { red, turquoise, bark } = RAMPS;
      // The rope of a climber.
      const cord: Ramp = { light: '#FFF1CF', base: '#F3C684', deep: '#CB8D4C', shade: '#8A5432' };
      const strands = scallops(30, 204, 1.12);
      depth(a, strands, cord, [7, 11]);
      mass(a, strands, cord, 5, () => {
        a.line(twist(30, 160, 208, 0, 1.7), '#A9683A', 7);
        a.line(twist(30, 160, 208, -4.4, 1.7), cord.light, 6, 0.9);
        a.dot(CX + 5, CY + 8, R + 2, R + 2, '#7F4A33', 0.4);
      });
      hollow(a, { light: '#FFF0B8', base: '#FFC46B', deep: '#F5874F', shade: '#B54A4A' }, { rays: 16 });
      zero(a, red);
      a.clip(`M0 0L512 0L512 ${CY}L${CX + HOLLOW + 2} ${CY}A${HOLLOW + 2} ${HOLLOW + 2} 0 0 1 ${CX - HOLLOW - 2} ${CY}L0 ${CY}Z`, () => {
        const near: Ramp = { light: '#C6D0F0', base: '#7D8CC6', deep: '#5563A0', shade: '#39447C' };
        const far: Ramp = { light: '#DDE4FA', base: '#A7B2DE', deep: '#8390C4', shade: '#56639A' };
        peak(a, `M${CX - 140} ${CY + 130}L${CX - 74} ${CY + 6}Q${CX - 62} ${CY - 12} ${CX - 50} ${CY + 6}L${CX + 20} ${CY + 130}Z`, `M${CX - 60} ${CY - 20}L${CX - 48} ${CY + 40}L${CX - 60} ${CY + 80}L${CX - 40} ${CY + 140}L${CX + 60} ${CY + 140}Z`, `M${CX - 62} ${CY - 30}L${CX - 24} ${CY + 48}L${CX - 44} ${CY + 38}L${CX - 58} ${CY + 54}L${CX - 74} ${CY + 40}L${CX - 98} ${CY + 52}Z`, far, 5);
        peak(a, `M${CX - 86} ${CY + 130}L${CX + 8} ${CY - 56}Q${CX + 20} ${CY - 76} ${CX + 32} ${CY - 56}L${CX + 140} ${CY + 130}Z`, `M${CX + 22} ${CY - 80}L${CX + 36} ${CY - 6}L${CX + 18} ${CY + 30}L${CX + 46} ${CY + 78}L${CX + 30} ${CY + 140}L${CX + 170} ${CY + 140}Z`, `M${CX + 20} ${CY - 90}L${CX + 74} ${CY + 22}L${CX + 54} ${CY + 10}L${CX + 38} ${CY + 32}L${CX + 20} ${CY + 4}L${CX + 2} ${CY + 32}L${CX - 14} ${CY + 12}L${CX - 40} ${CY + 26}Z`, near, 7);
      });
      // The flag on the summit.
      const [x, y] = [CX + 20, CY - 66];
      const flag = `M${x + 3} ${y - 104}C${x + 34} ${y - 122} ${x + 52} ${y - 88} ${x + 98} ${y - 102}C${x + 105} ${y - 104} ${x + 108} ${y - 97} ${x + 103} ${y - 92}L${x + 88} ${y - 72}L${x + 101} ${y - 51}C${x + 104} ${y - 44} ${x + 99} ${y - 41} ${x + 92} ${y - 41}C${x + 52} ${y - 32} ${x + 34} ${y - 66} ${x + 3} ${y - 48}Z`;
      cast(a, flag, '#5E1230', 0.4);
      a.line(`M${x + 6} ${y + 4}L${x + 6} ${y - 90}`, '#5E1230', 12, 0.35);
      a.tube(`M${x} ${y + 4}L${x} ${y - 104}`, 13, bark);
      mass(a, flag, turquoise, 6);
      a.line(`M${x + 14} ${y - 97}C${x + 32} ${y - 103} ${x + 42} ${y - 92} ${x + 56} ${y - 90}`, '#FFFFFF', 6, 0.75);
      a.ball(x, y - 110, 11, 11, GOLD);
    }),

  'badge-growing': () =>
    draw('reward-badge-growing', (a) => {
      const { leaf: green, forest, lime, coral } = RAMPS;
      // Two branches of laurel: dark leaves behind, bright leaves in front.
      const branch = (count: number, r: number, from: number, to: number, lean: number, size: number) => {
        const right = Array.from({ length: count }, (_, i) => {
          const turn = from + ((to - from) * i) / (count - 1);
          return put(LEAF, ...polar(r, turn), turn - lean, (size * (1 - 0.2 * (i / count))) / 100);
        }).join('');
        return right + mirrored(right);
      };
      const back = branch(8, 164, 76, -60, 42, 78);
      const front = branch(9, 160, 88, -66, 62, 72);
      depth(a, back, forest, [5, 8]);
      mass(a, back, forest, 5, () => a.flat(put(front, 4, 8), forest.shade, 0.5));
      mass(a, front, green, 5);
      depth(a, ellipse(CX, CY, R, R), { ...lime, deep: '#5E9C38', shade: '#2B6A3C' }, [6, 9]);
      hollow(a, { light: '#FFFFFF', base: '#BFE9FF', deep: '#86C8EE', shade: '#4A8FC4' }, { rays: 16 });
      zero(a, lime);
      // From a sprout to a tree.
      const ground = CY + 78;
      a.clip(ellipse(CX, CY, HOLLOW + 2, HOLLOW + 2), () => mass(a, `M${CX - 140} ${ground + 6}C${CX - 60} ${ground - 12} ${CX + 40} ${ground - 12} ${CX + 140} ${ground + 6}L${CX + 140} ${ground + 80}L${CX - 140} ${ground + 80}Z`, green, 6));
      a.tube(`M${CX - 82} ${ground + 4}L${CX - 82} ${ground - 24}`, 8, forest, { gloss: false });
      leaf(a, CX - 82, ground - 20, 34, -38, green);
      leaf(a, CX - 82, ground - 20, 34, -38, green, -1);
      tree(a, CX - 26, ground, 78, 31, green);
      tree(a, CX + 52, ground + 2, 140, 58, green);
      for (const [x, y] of [[26, -36], [66, -78], [80, -32], [47, -14]]) a.ball(CX + x, CY + y, 10, 10, coral, { shade: 0.14 });
    }),

  'badge-curious': () =>
    draw('reward-badge-curious', (a) => {
      const { yellow, orange, coral, turquoise } = RAMPS;
      plate(a, star(CX, CY, 220, 188, 16, -90, 0.3), orange);
      hollow(a, { light: '#C58BFF', base: '#6B34B8', deep: '#4A2090', shade: '#2C1160' });
      zero(a, yellow);
      const [x, y, r] = [CX - 20, CY - 20, 92];
      const grip = put(bar(14, -21, 120, 42, 21), x + 62, y + 62, 45);
      cast(a, ellipse(x, y, r, r) + grip, '#1F0A4A', 0.5, [8, 13]);
      mass(a, put(bar(-6, -15, 34, 30, 6), x + 62, y + 62, 45), STEEL, 4);
      mass(a, grip, coral, 7);
      a.line(put('M34 -11L74 -11', x + 62, y + 62, 45), '#FFFFFF', 6, 0.75);
      // Somebody looks through it, and wonders.
      a.dot(x, y, r - 10, r - 10, a.radial([[0, '#FFFFFF'], [0.72, '#F4FAFF'], [1, '#B4D6F5']], 0.45, 0.42, 0.6));
      mass(a, ellipse(x + 7, y + 6, 55, 55), turquoise, 6, () => a.dot(x + 8, y + 36, 40, 26, turquoise.light, 0.4));
      a.dot(x + 7, y + 6, 36, 36, '#1E2A5A');
      a.shine(x - 11, y - 15, 17, 20, -24, 1);
      a.shine(x + 25, y + 26, 8, 8, 0, 0.95);
      a.ring(x, y, r, r, 21, STEEL);
    }),

  /* A stout pot that carries one star. */
  'trophy-bronze': () =>
    draw('reward-trophy-bronze', (a) => {
      const wood: Ramp = { light: '#C98A5E', base: '#8E5236', deep: '#653528', shade: '#41201F' };
      a.group('translate(0 -20)', () => {
        step(a, 126, 440, 40, wood);
        bell(a, 38, 366, 100, 436, BRONZE);
        a.ball(MID, 374, 47, 14, RAMPS.turquoise);
        for (const side of [-1, 1]) a.ring(MID + side * 170, 222, 58, 66, 29, BRONZE);
        turned(a, lathe(144, 128, [[164, 172, 174, 226, 152, 280], [134, 326, 92, 366, 38, 374]]), BRONZE, () => frieze(a, 158, 152, 24, 13, BRONZE));
        const [x, y] = [MID, 276];
        medallion(a, x, y, 74, BRONZE, RAMPS.turquoise);
        const one = star(x, y - 1, 52, 26, 5, -90, 0.32);
        cast(a, one, '#063F48', 0.5, [4, 7]);
        mass(a, one, { light: '#FFFFFF', base: '#FFE9CF', deep: '#F0B27E', shade: '#C9765C' }, 6, { bevel: 3 });
        mouth(a, 146, 128, BRONZE, 19);
        gleam(a, 'M116 208C114 234 118 258 126 280', [133, 302]);
      });
    }),

  /* A slim amphora with a lid. One star on its belly, one on its lid. */
  'trophy-silver': () =>
    draw('reward-trophy-silver', (a) => {
      const { blue } = RAMPS;
      step(a, 110, 448, 32, blue);
      bell(a, 27, 380, 84, 444, SILVER);
      a.ball(MID, 384, 34, 12, blue);
      for (const side of [-1, 1]) {
        const x = (v: number) => MID + side * v;
        a.tube(`M${x(98)} 268C${x(170)} 252 ${x(184)} 180 ${x(148)} 140C${x(122)} 112 ${x(84)} 112 ${x(44)} 134`, 21, SILVER);
        a.ball(x(153), 128, 14, 14, blue);
      }
      const belly = [[112, 296, 66, 350, 30, 378]];
      turned(a, lathe(50, 104, [[44, 120, 42, 134, 58, 146], [82, 164, 118, 184, 118, 224], ...belly]), SILVER, () => {
        flutes(a, [108, 280], [92, 316, 60, 356, 30, 378], 9, SILVER);
        turned(a, `M${MID - 130} 188A130 26 0 0 0 ${MID + 130} 188L${MID + 130} 262A130 26 0 0 1 ${MID - 130} 262Z`, blue);
        a.line(`M${MID - 130} 188A130 26 0 0 0 ${MID + 130} 188M${MID - 130} 262A130 26 0 0 0 ${MID + 130} 262`, SILVER.light, 6, 0.95);
      });
      const two = star(MID, 250, 38, 19, 5, -90, 0.32);
      cast(a, two, '#0D1F66', 0.5, [4, 6]);
      mass(a, two, SILVER, 5);
      mouth(a, 58, 104, SILVER, 14);
      turned(a, lathe(12, 60, [[36, 62, 58, 80, 60, 102]]), SILVER);
      a.ball(MID, 60, 16, 10, SILVER);
      mass(a, star(MID, 34, 27, 13.5, 5, -90, 0.3), 'yellow', 3.5);
      gleam(a, 'M149 216C148 226 149 236 151 244', [155, 260], 10);
    }),

  /* The grand cup. Three stars jump out of it. */
  'trophy-gold': () =>
    draw('reward-trophy-gold', (a) => {
      const { purple, turquoise } = RAMPS;
      step(a, 132, 444, 38, purple);
      bell(a, 33, 376, 104, 440, GOLD);
      a.ball(MID, 381, 41, 14, purple);
      for (const side of [-1, 1]) {
        const x = (v: number) => MID + side * v;
        a.tube(`M${x(128)} 206C${x(170)} 156 ${x(236)} 182 ${x(224)} 242C${x(212)} 298 ${x(146)} 304 ${x(84)} 336`, 27, GOLD);
      }
      const low = [98, 344, 68, 368, 34, 376];
      turned(a, lathe(142, 172, [[146, 230, 140, 270, 118, 308], low]), GOLD, () => flutes(a, [118, 304], low, 9, GOLD));
      mouth(a, 142, 172, GOLD, 20);
      inCup(a, 136, 172, () => {
        for (const [x, y, r, turn, paint] of [[-82, 122, 47, -112, turquoise], [82, 122, 47, -68, turquoise], [0, 84, 70, -90, { ...GOLD, base: '#FFD23F' }]] as const) {
          mass(a, star(MID + x, y, r, r * 0.5, 5, turn, 0.32), paint, 6, { bevel: 4 });
          a.shine(MID + x - r * 0.24, y - r * 0.32, r * 0.08, r * 0.2, 24, 0.9);
        }
      });
      medallion(a, MID, 250, 54, GOLD, purple);
      const crown = put(CROWN, MID, 254, 0, 0.84) + [[-33, -19], [0, -28], [33, -19]].map(([x, y]) => disc(MID + x, 254 + y, 6.5)).join('');
      cast(a, crown, '#2B1066', 0.5, [3, 5]);
      mass(a, crown, GOLD, 4, () => a.line(`M${MID - 26} 270L${MID + 26} 270`, GOLD.deep, 5));
      gleam(a, 'M127 212C128 230 130 246 134 260', [140, 279]);
    }),

  /* The cup of all worlds: a sea in a golden bowl, and an island that floats above it. */
  'trophy-worlds': () =>
    draw('reward-trophy-worlds', (a) => {
      const { turquoise, leaf: green, forest, coral, purple, bark } = RAMPS;
      const night: Ramp = { light: '#8E9BFF', base: '#3E3FC4', deep: '#2A2A94', shade: '#1B1A66' };
      step(a, 136, 446, 33, night);
      // One jewel for every colour of the map.
      const jewel = a.def((id) => `<g id="${id}"><ellipse cx="1" cy="2" rx="14" ry="13" fill="${night.shade}"/><ellipse rx="11" ry="10.5"/><ellipse cx="-3.5" cy="-4" rx="4" ry="3" fill="#fff" opacity=".9"/></g>`);
      ['#FF6B6B', '#FF9640', '#FBBF24', '#5CC45A', '#2CCBB9', '#8FD3FF', '#FF8FBC'].forEach((color, i) => {
        const turn = -66 + i * 22;
        a.raw(`<use href="#${jewel}" transform="translate(${onCup(139, 463, turn).join(' ')}) scale(${round(Math.cos(rad(turn)))} 1)" fill="${color}"/>`);
      });
      bell(a, 30, 388, 106, 443, GOLD);
      a.ball(MID, 393, 38, 13, night);
      // The handles frame the island like a lyre.
      for (const side of [-1, 1]) {
        const x = (v: number) => MID + side * v;
        a.tube(`M${x(84)} 362C${x(170)} 366 ${x(238)} 312 ${x(221)} 236C${x(210)} 190 ${x(158)} 196 ${x(168)} 238`, 23, GOLD);
        a.ball(x(169), 241, 17, 17, turquoise);
      }
      const low = [108, 358, 72, 380, 32, 388];
      turned(a, lathe(132, 310, [[134, 322, 130, 330, 124, 340], low]), GOLD, () => flutes(a, [128, 334], low, 11, GOLD));
      a.dot(MID, 310, 132, 26, a.linear([[0, '#0B6470'], [0.5, '#18B5BE'], [1, '#7CEBE4']], 0));
      a.dot(MID + 14, 314, 66, 11, '#0B6470', 0.45);
      a.line(`M${MID + 48} 325C${MID + 68} 323 ${MID + 84} 320 ${MID + 98} 315`, '#FFFFFF', 4, 0.6);
      a.ring(MID, 310, 139, 34, 17, GOLD);
      a.group('translate(-33.3 -6) scale(1.13)', () => {
        const [x, y] = [MID, 182];
        const rock = `M${x - 112} ${y}C${x - 108} ${y + 34} ${x - 84} ${y + 38} ${x - 66} ${y + 54}C${x - 50} ${y + 68} ${x - 40} ${y + 66} ${x - 26} ${y + 80}C${x - 14} ${y + 95} ${x + 10} ${y + 95} ${x + 22} ${y + 80}C${x + 32} ${y + 68} ${x + 48} ${y + 72} ${x + 62} ${y + 54}C${x + 78} ${y + 38} ${x + 106} ${y + 34} ${x + 112} ${y}Z`;
        mass(a, rock, { light: '#FFE9C2', base: '#D99A5B', deep: '#A8693F', shade: '#7F4A33' }, 9, () => a.line(`M${x - 120} ${y + 34}C${x - 60} ${y + 58} ${x + 60} ${y + 58} ${x + 120} ${y + 34}M${x - 60} ${y + 68}C${x - 20} ${y + 80} ${x + 20} ${y + 78} ${x + 60} ${y + 64}`, bark.base, 8, 0.4));
        // Its water falls into the cup and vanishes behind the front lip.
        a.clip('M0 0L512 0L512 279.6L364 279.6A108 16 0 0 1 148 279.6L0 279.6Z', () => {
          mass(a, `M${x - 66} ${y + 12}L${x - 24} ${y + 18}C${x - 22} ${y + 48} ${x - 24} ${y + 80} ${x - 22} ${y + 104}L${x - 70} ${y + 102}C${x - 68} ${y + 78} ${x - 64} ${y + 48} ${x - 66} ${y + 12}Z`, { light: '#E9FFFF', base: '#8BE6F0', deep: '#3FBFD6', shade: '#1D93B4' }, 5, () => a.line(`M${x - 56} ${y + 20}L${x - 58} ${y + 98}M${x - 41} ${y + 26}L${x - 43} ${y + 84}`, '#FFFFFF', 5, 0.85));
          a.flat([[-78, 100, 7], [-65, 103, 10], [-47, 104, 12], [-29, 104, 10], [-15, 102, 7]].map(([dx, dy, r]) => disc(x + dx, y + dy, r)).join(''), '#FFFFFF', 0.96);
        });
        const lip = Array.from({ length: 10 }, (_, i) => `A12 ${i % 2 ? 15 : 11} 0 0 0 ${round(x + 118 * Math.cos(rad(162 - i * 18)))} ${round(y + 30 * Math.sin(rad(162 - i * 18)) + 10)}`).join('');
        mass(a, `M${x - 118} ${y}L${x - 118} ${y + 10}${lip}L${x + 118} ${y}A118 30 0 0 0 ${x - 118} ${y}Z`, green, 6);
        a.dot(x, y, 118, 30, a.linear([[0, '#B7E77B'], [0.55, '#7BD463'], [1, '#4FB85A']], 25));
        // A mountain, a castle and two trees.
        peak(a, `M${x - 98} ${y + 8}L${x - 54} ${y - 88}Q${x - 44} ${y - 106} ${x - 34} ${y - 88}L${x + 18} ${y + 8}Q${x - 40} ${y + 22} ${x - 98} ${y + 8}Z`, `M${x - 42} ${y - 110}L${x - 30} ${y - 40}L${x - 44} ${y - 10}L${x - 26} ${y + 30}L${x + 34} ${y + 30}Z`, `M${x - 44} ${y - 120}L${x - 10} ${y - 40}L${x - 26} ${y - 48}L${x - 36} ${y - 34}L${x - 48} ${y - 50}L${x - 60} ${y - 36}L${x - 86} ${y - 40}Z`, forest, 5);
        mass(a, bar(x + 2, y - 88, 44, 104, 6), { light: '#FFFFFF', base: '#EFE6FF', deep: '#B79CF0', shade: '#7E5AD0' }, 5);
        a.flat(`M${x + 2} ${y - 78}L${x + 46} ${y - 78}L${x + 46} ${y - 62}L${x + 2} ${y - 70}Z`, '#9A7BE0', 0.5);
        mass(a, `M${x - 6} ${y - 80}L${x + 20} ${y - 130}Q${x + 24} ${y - 137} ${x + 28} ${y - 130}L${x + 54} ${y - 80}Q${x + 56} ${y - 74} ${x + 50} ${y - 74}L${x - 2} ${y - 74}Q${x - 8} ${y - 74} ${x - 6} ${y - 80}Z`, purple, 5);
        a.shine(x + 14, y - 100, 3, 10, 26, 0.7);
        a.tube(`M${x + 24} ${y - 132}L${x + 24} ${y - 162}`, 5, 'yellow', { gloss: false });
        mass(a, `M${x + 25} ${y - 164}C${x + 40} ${y - 172} ${x + 48} ${y - 156} ${x + 66} ${y - 162}L${x + 60} ${y - 150}L${x + 66} ${y - 138}C${x + 48} ${y - 132} ${x + 40} ${y - 148} ${x + 25} ${y - 140}Z`, coral, 3);
        a.dot(x + 24, y - 46, 9, 11, '#C9A8FF').dot(x + 24, y - 46, 6, 8, '#FFC936');
        a.flat(`M${x + 13} ${y + 16}L${x + 13} ${y - 8}A11 12 0 0 1 ${x + 35} ${y - 8}L${x + 35} ${y + 17}Z`, bark.deep);
        tree(a, x + 78, y + 12, 58, 27, green);
        tree(a, x - 16, y + 22, 34, 16, 'lime');
      });
    }),
} satisfies Record<string, () => string>;
