/**
 * Wild animals.
 * The helpers at the top are shared with the sea animals.
 */
import { object } from '../define.ts';
import { INK, mix, pathBox, polygon, RAMPS, type Art, type Paint, type Ramp } from '../../../art/src/kit.ts';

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

/* ---------- shapes ---------- */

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

function curves(points: Point[], closed: boolean): string {
  const heads = headings(points, closed);
  let d = '';
  for (let i = 0; i < (closed ? points.length : points.length - 1); i++) {
    const j = (i + 1) % points.length;
    const [p, q, from, to] = [points[i], points[j], heads[i], heads[j]];
    const chord = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const along = unit(q[0] - p[0], q[1] - p[1]);
    const [out, into] = [handle(chord, from, along) * (p[2] ?? 1), handle(chord, to, along) * (q[2] ?? 1)];
    const near = chord > 60 ? Math.round : (v: number) => v;
    d += `C${pair(near(p[0] + from[0] * out), near(p[1] + from[1] * out))} ${pair(near(q[0] - to[0] * into), near(q[1] - to[1] * into))} ${pair(q[0], q[1])}`;
  }
  return d;
}

/** A closed outline through points. */
export const outline = (points: Point[]) => `M${pair(points[0][0], points[0][1])}${curves(points, true)}Z`;

/** An open line through points, for mouths, folds and creases. */
export const trace = (points: Point[]) => `M${pair(points[0][0], points[0][1])}${curves(points, false)}`;

/** An outline that is the same on both sides of an upright axis. Give the right half, from top to bottom. */
export const twin = (axis: number, half: Point[]) =>
  outline([...half, ...half.filter(([x]) => x !== axis).reverse().map(([x, y, round]): Point => [axis * 2 - x, y, round])]);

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

/** A body part that follows a curved spine and changes its thickness: necks, trunks, tails, arms, stripes. A half of 0 makes a point. */
export function limb(spine: Joint[]): string {
  const [left, right] = sides(spine);
  const cap = (from: Point, to: Point, dx: number, dy: number, half: number) => {
    if (half < 0.5) return `L${pair(to[0], to[1])}`;
    const [mx, my] = [(from[0] + to[0]) / 2 + dx * half, (from[1] + to[1]) / 2 + dy * half];
    const [sx, sy, k] = [(to[0] - from[0]) * 0.276, (to[1] - from[1]) * 0.276, half * 0.5523];
    return `C${pair(from[0] + dx * k, from[1] + dy * k)} ${pair(mx - sx, my - sy)} ${pair(mx, my)}C${pair(mx + sx, my + sy)} ${pair(to[0] + dx * k, to[1] + dy * k)} ${pair(to[0], to[1])}`;
  };
  const [start, end] = [follow(spine, 0), follow(spine, spine.length - 1)];
  right.reverse();
  return `M${pair(left[0][0], left[0][1])}${curves(left, false)}${cap(left[left.length - 1], right[0], end.dx, end.dy, end.half)}${curves(right, false)}${cap(right[right.length - 1], left[0], -start.dx, -start.dy, start.half)}Z`;
}

/** Bands around a limb, each from one place on its spine to another. `bulge` curves their edges, so that the limb looks round. */
export function bands(spine: Joint[], spans: [from: number, to: number][], bulge = 0.35): string {
  return spans
    .map(([from, to]) => {
      const [left, right] = sides(spine, from, to, 1.08);
      const edge = (t: number, [x, y]: Point) => {
        const { dx, dy, half, x: cx, y: cy } = follow(spine, t);
        return `Q${pair(cx + dx * half * 2 * bulge, cy + dy * half * 2 * bulge)} ${pair(x, y)}`;
      };
      right.reverse();
      return `M${pair(left[0][0], left[0][1])}${curves(left, false)}${edge(to, right[0])}${curves(right, false)}${edge(from, left[0])}Z`;
    })
    .join('');
}

/** The same path somewhere else. Works on the outlines made here, which only hold absolute pairs. */
export const move = (d: string, dx: number, dy: number) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => pair(Number(x) + dx, Number(y) + dy));

/** The same path on the other side of an upright axis. */
export const flip = (d: string, axis = 0) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => pair(axis * 2 - Number(x), Number(y)));

/* ---------- volume ---------- */

/** The three steps of a volume: core shade, half shade, lit side. The caller clips them to the shape. */
function steps(a: Art, d: string, paint: Paint, px: number) {
  const r = rampFor(paint);
  const { x, y, w, h } = pathBox(d);
  a.raw(`<path fill="${r.deep}" d="M${Math.floor(x - 30)} ${Math.floor(y - 30)}h${Math.ceil(w + 60)}v${Math.ceil(h + 60)}h-${Math.ceil(w + 60)}z"/>`);
  if (px > 4) a.flat(move(d, -px * 0.55, -px * 0.63), mix(r.deep, r.base, 0.55));
  a.flat(move(d, -px, -px * 1.15), a.volume(r));
}

/** A volume like the kit's `solid`, but the core shade is given in pixels, so the big and the small parts of one animal match. `marks` lie on it. */
export function form(a: Art, d: string, paint: Paint, px: number, marks?: () => void) {
  a.clip(d, () => {
    steps(a, d, paint, px);
    marks?.();
  });
}

/** A tiny round part: a toe, a claw, a finger. Two ellipses are enough at that size. */
export function bead(a: Art, x: number, y: number, rx: number, ry: number, paint: Paint, turn = 0) {
  a.dot(x, y, rx, ry, rampFor(paint).deep, 1, turn);
  a.dot(x - rx * 0.1, y - ry * 0.1, rx * 0.88, ry * 0.88, a.volume(paint), 1, turn);
}

/** Fur of another colour on a form. It takes the light and the shade of the whole form. Use it among the marks. */
export const coat = (a: Art, d: string, area: string, paint: Paint, px: number) => a.clip(area, () => steps(a, d, paint, px));

/** Paints on several parts at once, for example one shadow over a body and its legs. */
export function over(a: Art, parts: string[], content: () => void) {
  const id = a.def((key) => `<clipPath id="${key}">${parts.map((d) => `<path d="${d}"/>`).join('')}</clipPath>`);
  a.raw(`<g clip-path="url(#${id})">`);
  content();
  a.raw('</g>');
}

/** The shadow that a shape throws on what lies behind it. Use it among the marks of that form, or with `over`. */
export function cast(a: Art, shape: string, color: string, { at = '', dx = 8, dy = 19, opacity = 0.5 } = {}) {
  a.group(
    '',
    () => {
      for (const reach of [0.5, 1]) a.group(`translate(${dx * reach} ${dy * reach}) ${at}`.trim(), () => a.flat(shape, color));
    },
    opacity,
  );
}

/** Soft shade without an edge, for hollows. */
export function haze(a: Art, cx: number, cy: number, rx: number, ry: number, color: string, opacity = 0.5) {
  a.dot(cx, cy, rx, ry, a.radial([[0, color, opacity], [0.5, color, opacity * 0.6], [1, color, 0]]));
}

/** The same fur with less light, for a limb that lies on a body of its own colour. */
export function calm(paint: Paint, light = 0.35): Ramp {
  const r = rampFor(paint);
  return { ...r, light: mix(r.base, r.light, light) };
}

/** The same fur on the side turned away from us. */
export function far(paint: Paint, amount = 0.6): Ramp {
  const r = rampFor(paint);
  return { light: mix(r.base, r.deep, amount * 0.5), base: mix(r.base, r.deep, amount), deep: mix(r.deep, r.shade, amount * 0.6), shade: r.shade };
}

/* ---------- faces ---------- */

/** One eye of the family, for heads that are turned. `turn` below 1 makes the far eye narrower. */
export function eye(a: Art, x: number, y: number, r: number, turn = 1) {
  a.dot(x, y, r * turn, r * 1.25, INK);
  a.dot(x - r * 0.3 * turn, y - r * 0.48, r * 0.36 * turn, r * 0.42, '#FFFFFF');
  a.dot(x + r * 0.3 * turn, y + r * 0.5, r * 0.16 * turn, r * 0.18, '#FFFFFF', 0.7);
}

/** A cheek for green and blue skin, where see-through coral would turn brown or grey. */
export const blush = (a: Art, x: number, y: number, rx: number, ry = rx * 0.68) => a.dot(x, y, rx, ry, '#FF9FAE', 0.92);

/** The nose and the two curls of a mouth below it, as on the cat. */
export function snout(a: Art, x: number, y: number, width: number, color: string, curl = 1) {
  const w = width / 2;
  a.flat(outline([[x - w, y - w * 0.3, 0.6], [x, y - w * 0.62], [x + w, y - w * 0.3, 0.6], [x + w * 0.62, y + w * 0.42], [x, y + w * 0.78, 0.7], [x - w * 0.62, y + w * 0.42]]), color);
  a.shine(x - w * 0.34, y - w * 0.22, w * 0.26, w * 0.13, -14, 0.65);
  const [s, m] = [w * 1.5 * curl, y + w * 0.7];
  const side = (k: number) => `M${pair(x, m)}C${pair(x + k * s * 0.06, m + s * 0.74)} ${pair(x + k * s * 0.8, m + s * 0.82)} ${pair(x + k * s, m + s * 0.42)}`;
  a.line(side(-1) + side(1), INK, Math.max(4.5, w * 0.28));
}

export default [
  object('lion', (a) => {
    const fur: Ramp = { light: '#FFE9A8', base: '#FBC24C', deep: '#E8902E', shade: '#B4601F' };
    const mane: Ramp = { light: '#E88A50', base: '#C4562B', deep: '#96392D', shade: '#6B2530' };
    const inner: Ramp = { light: '#FFB878', base: '#EE8238', deep: '#CC5F2C', shade: '#96392D' };
    const x = 232;
    const at = `translate(${x} 196)`;
    /** A ring of soft locks that fall to the sides. */
    const locks = (rx: number, ry: number, count: number, depth: number) =>
      outline(
        Array.from({ length: count * 2 }, (_, i): Point => {
          const tip = i % 2 === 0;
          const angle = (-90 + (i * 180) / count) * (Math.PI / 180);
          const lean = tip ? 0.025 * Math.cos(angle) : 0;
          const r = tip ? 1 + 0.05 * Math.max(0, Math.sin(angle)) : 1 - depth;
          return [Math.cos(angle + lean) * rx * r, Math.sin(angle + lean) * ry * r, tip ? 0.9 : 0.15];
        }),
      );
    const crown = locks(180, 172, 14, 0.15);
    // Tail with its tuft.
    form(a, limb([[316, 454, 13], [392, 460, 13], [444, 424, 12], [444, 366, 10], [452, 340, 8]]), fur, 5);
    form(a, outline([[454, 374, 0.5], [424, 344], [423, 304], [444, 268], [482, 240, 0], [480, 278], [490, 318], [480, 356]]), mane, 6);
    // Sitting body: chest, thighs with the hind paws, straight front legs.
    const chest = twin(x, [[x, 290], [x + 76, 318], [x + 92, 380], [x + 96, 440], [x + 74, 466, 0.8], [x, 466]]);
    const thighs = [-1, 1].map((side) => oval(x + side * 92, 420, 50, 56, side * -8));
    const legs = [-33, 33].map((dx) => x + dx).map((cx) => outline([[cx - 27, 320], [cx + 27, 320], [cx + 29, 400], [cx + 35, 446], [cx + 28, 480, 0.7], [cx - 28, 480, 0.7], [cx - 35, 446], [cx - 29, 400]]));
    form(a, chest, fur, 10);
    for (const thigh of thighs) form(a, thigh, fur, 9);
    for (const cx of [x - 112, x + 112]) form(a, outline([[cx - 44, 456], [cx, 438], [cx + 44, 456], [cx + 34, 478, 0.8], [cx - 34, 478, 0.8]]), fur, 6);
    for (const leg of legs) form(a, leg, calm(fur), 7);
    for (const cx of [x - 118, x - 33, x + 33, x + 118]) a.line(`M${cx - 9} 463L${cx - 9} 474M${cx + 9} 463L${cx + 9} 474`, fur.shade, 5, 0.55);
    over(a, [chest, ...thighs, ...legs], () => cast(a, crown, fur.deep, { at, dy: 24, opacity: 0.8 }));
    a.group(at, () => {
      form(a, crown, mane, 10);
      for (const side of [-1, 1]) form(a, oval(side * 100, -110, 36, 36), fur, 6, () => a.flat(oval(side * 95, -100, 21, 21), '#F08A52', 0.8));
      form(a, locks(144, 138, 14, 0.13), inner, 8);
      const face = twin(0, [[0, -98], [66, -82], [104, -22], [96, 40], [56, 90], [0, 104]]);
      form(a, face, fur, 11, () => coat(a, face, twin(0, [[0, 26], [30, 16], [66, 40], [62, 82], [30, 110], [0, 112]]), 'cream', 11));
      a.shine(-62, -54, 22, 10, -38, 0.7);
      a.eyes(0, -2, 114, 18);
      a.cheeks(0, 34, 166, 20);
      snout(a, 0, 40, 42, '#B23F55');
    });
  }),

  object('elephant', (a) => {
    const skin: Ramp = { light: '#E1E8FD', base: '#A6B6E2', deep: '#7888C2', shade: '#515E9E' };
    const rose: Ramp = { light: '#FFE3EC', base: '#FFB9CC', deep: '#EE8FAE', shade: '#C7658F' };
    const head = outline([
      [176, 82], [238, 102], [272, 166], [268, 236], [238, 288], [196, 308, 0.5], [174, 344], [134, 384], [80, 396], [36, 368], [24, 318], [44, 286], [70, 292], [70, 326], [90, 336], [108, 310], [106, 262], [90, 224], [84, 176], [108, 112],
    ]);
    const ear = outline([[238, 126], [286, 74], [356, 76], [400, 138], [390, 226], [350, 296], [306, 318, 0.8], [270, 280], [246, 224]]);
    // Tail and far legs.
    form(a, limb([[440, 226, 12], [474, 256, 9], [480, 312, 7]]), far(skin), 4);
    form(a, outline([[480, 298, 0.6], [491, 326], [480, 358, 0], [469, 328]]), 'ink', 4);
    for (const lx of [272, 368]) form(a, outline([[lx - 32, 340], [lx + 32, 340], [lx + 30, 440], [lx + 26, 464, 0.7], [lx - 30, 464, 0.7], [lx - 34, 440]]), far(skin), 7);
    const body = outline([
      [180, 170], [250, 128], [340, 116], [416, 150], [456, 226], [460, 320], [456, 400], [460, 446], [450, 476, 0.7], [386, 476, 0.7], [378, 446], [376, 404], [344, 378],
      [290, 380], [266, 404], [264, 446], [256, 476, 0.7], [192, 476, 0.7], [182, 446], [182, 380], [160, 300],
    ]);
    form(a, body, skin, 16, () => {
      cast(a, head, skin.deep, { dx: 12, dy: 24, opacity: 0.75 });
      cast(a, ear, skin.deep, { dx: 13, dy: 24, opacity: 0.75 });
      for (const fx of [200, 224, 248, 394, 418, 442]) bead(a, fx, 473, 11, 14, 'cream');
    });
    const farEar = outline([[110, 124], [74, 86], [36, 106], [22, 172], [44, 238], [96, 252]]);
    form(a, farEar, far(skin, 0.4), 8, () => a.flat(outline([[116, 150], [76, 110], [50, 126], [40, 174], [58, 222], [110, 240]]), rose.deep, 0.75));
    form(a, limb([[216, 288, 12], [212, 322, 11], [190, 350, 4]]), 'cream', 4);
    form(a, head, skin, 14, () => {
      a.line('M110 290Q138 306 170 304M104 320Q132 334 160 344M88 336Q104 354 120 380M66 336Q62 356 58 378', skin.deep, 5, 0.75);
      blush(a, 222, 237, 20);
    });
    a.line(trace([[186, 280], [208, 282], [228, 264]]), INK, 6);
    form(a, ear, skin, 12, () =>
      a.clip(outline([[258, 146], [294, 106], [346, 108], [376, 154], [366, 222], [334, 274], [308, 288, 0.8], [284, 256], [264, 212]]), () => {
        a.flat(ear, rose.base);
        haze(a, 268, 130, 90, 110, rose.deep, 0.9);
      }),
    );
    a.shine(126, 128, 22, 10, -42, 0.7);
    eye(a, 112, 202, 16, 0.82);
    eye(a, 200, 202, 18.5);
  }),

  object('giraffe', (a) => {
    const fur: Ramp = { light: '#FFF3C4', base: '#FFD76E', deep: '#EFA53F', shade: '#BE7428' };
    const spot: Ramp = { light: '#E39A58', base: '#C76E36', deep: '#9C4E2D', shade: '#6F3427' };
    const mane: Ramp = { light: '#C27A4A', base: '#9C4F2E', deep: '#75382A', shade: '#532622' };
    const pale = RAMPS.cream;
    const at = 'translate(360 110) scale(0.94)';
    const head = outline([[0, -52], [40, -40], [56, -4], [52, 28], [58, 56], [38, 84], [6, 90], [-26, 80], [-40, 54], [-44, 26], [-54, -6], [-38, -40]]);
    /** Cells of a net that is stretched over neck, body and thighs. */
    const patches = (
      [
        [[349, 133], [358, 143], [347, 160], [339, 157], [332, 138]],
        [[381, 176], [354, 166], [366, 147], [375, 147]],
        [[336, 165], [349, 173], [339, 192], [328, 189], [324, 173]],
        [[371, 209], [345, 197], [355, 178], [376, 183]],
        [[326, 197], [340, 205], [327, 226], [313, 217], [313, 205]],
        [[368, 244], [333, 232], [347, 210], [371, 218], [382, 239]],
        [[309, 224], [325, 235], [308, 257], [285, 237]],
        [[346, 272], [337, 272], [321, 258], [332, 240], [362, 251]],
        [[281, 245], [301, 262], [290, 285], [279, 286], [266, 272]],
        [[297, 288], [314, 264], [330, 277], [310, 300]],
        [[259, 276], [272, 291], [263, 309], [242, 312], [233, 285], [237, 275]],
        [[283, 331], [270, 312], [280, 295], [291, 294], [304, 305], [293, 331]],
        [[226, 290], [232, 320], [203, 323], [202, 299]],
        [[246, 349], [242, 320], [263, 317], [276, 336], [267, 350]],
        [[193, 298], [195, 322], [172, 325], [163, 306], [169, 296]],
        [[208, 360], [206, 331], [231, 329], [239, 352], [232, 361]],
        [[156, 310], [165, 330], [158, 341], [140, 342], [123, 310]],
        [[176, 364], [166, 345], [172, 334], [198, 330], [196, 365]],
        [[118, 324], [133, 347], [125, 360], [96, 362], [90, 357], [91, 347]],
        [[132, 365], [141, 351], [158, 349], [169, 368], [160, 382], [139, 380]],
        [[311, 342], [301, 333], [316, 308], [334, 322], [332, 343]],
        [[280, 368], [274, 355], [283, 340], [295, 339], [305, 347], [294, 371]],
        [[243, 385], [238, 367], [245, 358], [266, 359], [272, 371], [262, 388]],
        [[99, 370], [125, 369], [132, 383], [123, 399], [104, 397]],
        [[134, 411], [130, 403], [139, 388], [159, 391], [167, 418]],
        [[269, 392], [279, 376], [297, 383], [284, 408], [275, 405]],
        [[323, 384], [301, 375], [313, 350], [335, 353]],
        [[332, 412], [291, 412], [304, 387], [323, 392]],
      ] as [number, number][][]
    ).map((cell) => polygon(cell, 0.3));
    form(a, limb([[108, 322, 8], [76, 342, 7], [64, 392, 6]]), far(fur), 4);
    form(a, outline([[64, 376, 0.6], [80, 410], [62, 448, 0], [48, 410]]), mane, 5);
    for (const lx of [172, 274]) {
      const leg = outline([[lx - 20, 350], [lx + 24, 350], [lx + 18, 402], [lx + 21, 440], [lx + 18, 466, 0.7], [lx - 20, 466, 0.7], [lx - 23, 440], [lx - 18, 402]]);
      form(a, leg, far(fur), 6, () => coat(a, leg, `M${lx - 40} 450Q${lx} 440 ${lx + 40} 450L${lx + 40} 480L${lx - 40} 480Z`, far(spot), 6));
    }
    form(a, limb([[344, 104, 12], [329, 166, 15], [306, 222, 14], [276, 262, 10], [244, 283, 4]]), mane, 6);
    const body = outline([
      [334, 130], [320, 190], [294, 244], [250, 284], [180, 298], [122, 312], [94, 352], [102, 396], [108, 434], [102, 478, 0.7], [146, 478, 0.7], [147, 434], [154, 404], [180, 388],
      [228, 390], [256, 402], [262, 434], [258, 478, 0.7], [302, 478, 0.7], [304, 434], [308, 400], [324, 356], [336, 300], [352, 226], [376, 140],
    ]);
    form(a, body, fur, 12, () => {
      const hooves = 'M80 460Q124 448 170 460L170 490L80 490ZM236 460Q280 448 326 460L326 490L236 490Z';
      coat(a, body, patches.join('') + hooves, spot, 12);
      cast(a, head, spot.deep, { at, dx: 6, dy: 20, opacity: 0.55 });
    });
    a.group(at, () => {
      for (const side of [-1, 1]) {
        a.tube(`M${side * 18} -40L${side * 24} -74`, 13, fur, { gloss: false });
        form(a, oval(side * 25, -80, 12, 12), mane, 3);
      }
      const ear = outline([[-40, -34, 0.6], [-76, -56], [-108, -42, 0.4], [-86, -18], [-48, -12, 0.6]]);
      const inner = outline([[-52, -30, 0.6], [-76, -44], [-98, -38, 0.4], [-80, -24], [-56, -20, 0.6]]);
      for (const turn of [(d: string) => d, flip]) form(a, turn(ear), fur, 5, () => a.flat(turn(inner), '#F7A9A0', 0.9));
      form(a, head, fur, 9, () => coat(a, head, outline([[-70, 42], [-30, 36], [8, 28], [44, 36], [80, 42], [80, 110], [-70, 110]]), pale, 9));
      a.shine(-28, -34, 12, 6, -36, 0.7);
      eye(a, -26, 0, 14);
      eye(a, 38, 0, 13, 0.88);
      a.dot(-27, 26, 12, 8.5, '#FF6B6B', 0.45);
      a.dot(39, 26, 9, 8.5, '#FF6B6B', 0.45);
      a.dot(-6, 52, 5, 4, spot.base);
      a.dot(26, 52, 5, 4, spot.base);
      a.smile(10, 66, 34);
    });
  }),

  object('monkey', (a) => {
    const fur: Ramp = { light: '#CF9470', base: '#93573F', deep: '#6C3B35', shade: '#48272C' };
    const skin: Ramp = { light: '#FFEBD3', base: '#FACFA3', deep: '#E3A378', shade: '#B87A58' };
    const x = 258;
    const at = `translate(${x} 152)`;
    const head = twin(0, [[0, -92], [66, -76], [100, -10], [84, 58], [0, 90]]);
    form(a, limb([[318, 424, 13], [398, 428, 13], [456, 380, 13], [462, 306, 12], [420, 268, 12], [380, 292, 11], [390, 332, 10], [418, 326, 9]]), fur, 6);
    // One arm waves. It starts behind the body.
    form(a, limb([[x - 30, 288, 24], [x - 118, 296, 20], [x - 164, 226, 18]]), fur, 7);
    for (const [fx, fy, turn] of [[-195, 172, -32], [-177, 157, -8], [-155, 161, 18]] as const) bead(a, x + fx, fy, 10.5, 21, skin, turn);
    bead(a, x - 141, 192, 10, 19, skin, 62);
    form(a, oval(x - 171, 198, 26, 26), skin, 6);
    const body = twin(x, [[x, 226], [x + 58, 262], [x + 82, 344], [x + 76, 416], [x + 40, 456], [x, 462]]);
    const belly = oval(x, 366, 52, 68);
    const arm = limb([[x + 56, 282, 22], [x + 98, 322, 21], [x + 74, 368, 18]]);
    form(a, body, fur, 12, () => {
      coat(a, body, belly, skin, 12);
      cast(a, head, fur.shade, { at, opacity: 0.5 });
    });
    // Legs spread on the ground, soles towards us.
    for (const side of [-1, 1]) {
      const foot = x + side * 136;
      form(a, limb([[x + side * 52, 426, 30], [x + side * 98, 422, 29], [x + side * 122, 446, 24]]), fur, 8);
      for (const [tx, ty, turn] of [[-20, -31, -26], [0, -37, 0], [20, -31, 26]] as const) bead(a, foot + tx, 450 + ty, 11, 14, skin, turn);
      form(a, outline([[foot - 32, 442], [foot, 422], [foot + 32, 442], [foot + 22, 476], [foot, 483], [foot - 22, 476]]), skin, 6, () => a.dot(foot, 458, 16, 14, skin.deep, 0.45));
    }
    // The other arm rests on the belly.
    form(a, arm, calm(fur, 0.5), 7);
    for (const [fx, fy, turn] of [[29, 354, 78], [22, 370, 90], [30, 386, 104]] as const) bead(a, x + fx, fy, 9, 15, skin, turn);
    form(a, oval(x + 53, 372, 24, 24), skin, 6);
    a.group(at, () => {
      for (const side of [-1, 1]) form(a, oval(side * 104, 6, 38, 38), fur, 7, () => a.flat(oval(side * 101, 10, 23, 23), skin.base));
      form(a, outline([[-30, -76], [-46, -98], [-34, -114], [-16, -102, 0], [-12, -122], [4, -130], [14, -118], [12, -104, 0], [30, -112], [40, -98], [28, -76]]), fur, 5);
      form(a, head, fur, 12, () => coat(a, head, twin(0, [[0, -26, 0.4], [38, -48], [70, -16], [74, 40], [46, 78], [0, 88]]), skin, 12));
      a.shine(-58, -58, 18, 8, -38, 0.55);
      a.eyes(0, -4, 78, 16);
      a.cheeks(0, 30, 118, 17);
      a.dot(-6, 22, 3.6, 3, fur.deep);
      a.dot(6, 22, 3.6, 3, fur.deep);
      a.smile(0, 38, 56, { open: true });
    });
  }),

  object('zebra', (a) =>
    a.group('translate(-25 0)', () => {
      const white = RAMPS.snow;
      const dark: Ramp = { light: '#56629F', base: '#2E376F', deep: '#212955', shade: '#161C40' };
      const at = 'translate(146 146)';
      const head = outline([[14, -70], [56, -52], [72, -6], [56, 42], [20, 80], [-8, 110], [-48, 110], [-68, 80], [-60, 40], [-54, 0], [-42, -44], [-14, -68]]);
      const stripes = (list: Joint[][]) => list.map(limb).join('');
      // Tail.
      const tail: Joint[] = [[426, 252, 9], [462, 276, 9], [474, 332, 7]];
      const tailShape = limb(tail);
      form(a, tailShape, white, 4, () => coat(a, tailShape, bands(tail, [[0.75, 1], [1.3, 1.55]]), dark, 4));
      form(a, outline([[474, 314, 0.6], [490, 350], [474, 396, 0], [460, 352]]), dark, 5);
      // Far legs.
      const shy = far(white, 0.8);
      for (const lx of [272, 348]) {
        const leg = outline([[lx - 24, 330], [lx + 26, 330], [lx + 21, 400], [lx + 23, 440], [lx + 20, 466, 0.7], [lx - 23, 466, 0.7], [lx - 26, 440], [lx - 21, 400]]);
        form(a, leg, shy, 6, () => {
          const marks = stripes([[[lx - 40, 392, 0], [lx, 396, 7], [lx + 40, 390, 0]], [[lx - 40, 424, 0], [lx, 428, 7], [lx + 40, 422, 0]]]);
          coat(a, leg, `${marks}M${lx - 40} 450L${lx + 40} 450L${lx + 40} 480L${lx - 40} 480Z`, far(dark, 0.3), 6);
        });
      }
      // A short upright mane that carries the stripes on.
      const mane: Joint[] = [[180, 78, 12], [222, 94, 24], [260, 136, 26], [287, 182, 24], [306, 220, 12]];
      const maneShape = limb(mane);
      form(a, maneShape, white, 6, () => coat(a, maneShape, bands(mane, [[0, 0.55], [0.95, 1.45], [1.85, 2.3], [2.7, 3.15], [3.55, 4]], 0.1), dark, 6));
      const body = outline([
        [218, 104], [254, 152], [290, 208], [350, 220], [404, 230], [440, 266], [446, 320], [432, 366], [430, 404], [434, 444], [430, 478, 0.7], [380, 478, 0.7], [376, 444], [378, 408], [362, 374],
        [320, 370], [272, 374], [250, 394], [246, 440], [246, 478, 0.7], [196, 478, 0.7], [192, 440], [188, 390], [170, 330], [158, 276], [152, 214], [160, 150],
      ]);
      form(a, body, white, 12, () => {
        cast(a, head, white.shade, { at, dx: 9, dy: 21, opacity: 0.55 });
        const marks = stripes([
          [[262, 122, 0], [232, 146, 10], [180, 150, 0]],
          [[282, 166, 0], [240, 188, 11], [190, 190, 9], [140, 180, 0]],
          [[306, 200, 0], [262, 226, 11], [210, 236, 10], [140, 224, 0]],
          [[322, 206, 0], [298, 256, 12], [238, 284, 10], [150, 270, 0]],
          [[340, 210, 0], [332, 268, 12], [302, 318, 9], [276, 342, 0]],
          [[378, 212, 0], [374, 278, 12], [348, 330, 9], [330, 384, 0]],
          [[422, 222, 0], [410, 280, 12], [384, 328, 9], [366, 344, 0]],
          [[458, 286, 0], [432, 312, 11], [398, 352, 0]],
          [[458, 338, 0], [426, 358, 10], [382, 380, 0]],
          [[450, 394, 0], [410, 400, 9], [366, 390, 0]],
          [[450, 430, 0], [410, 436, 8], [366, 426, 0]],
          [[156, 318, 0], [204, 328, 11], [252, 312, 0]],
          [[170, 362, 0], [214, 370, 10], [262, 356, 0]],
          [[180, 402, 0], [218, 408, 9], [260, 398, 0]],
          [[180, 436, 0], [218, 442, 8], [260, 432, 0]],
        ]);
        coat(a, body, `${marks}M170 460L270 460L270 490L170 490ZM360 460L450 460L450 490L360 490Z`, dark, 12);
      });
      a.group(at, () => {
        const ear = outline([[22, -56, 0.6], [26, -96], [50, -120, 0.4], [68, -88], [58, -42, 0.6]]);
        const farEar = outline([[-8, -60, 0.6], [-28, -96], [-20, -122, 0.4], [10, -102], [18, -60, 0.6]]);
        form(a, farEar, shy, 5, () => coat(a, farEar, 'M-40 -130L30 -130L30 -104L-40 -100Z', far(dark, 0.3), 5));
        form(a, ear, white, 5, () => {
          a.flat(outline([[34, -58, 0.6], [36, -88], [49, -104, 0.4], [58, -84], [52, -52, 0.6]]), '#F9B4C4');
          coat(a, ear, 'M10 -130L80 -130L80 -100L10 -104Z', dark, 5);
        });
        form(a, head, white, 10, () => {
          coat(a, head, outline([[-90, 58], [-40, 56], [2, 70], [44, 88], [20, 130], [-70, 130]]), dark, 10);
          const marks = stripes([
            [[2, -80, 7], [-2, -46, 6], [-8, -12, 0]],
            [[30, -76, 7], [22, -48, 6], [10, -20, 0]],
            [[-26, -76, 7], [-24, -46, 6], [-24, -24, 0]],
            [[94, -40, 0], [72, -24, 6.5], [54, -27, 0]],
            [[92, 8, 0], [68, 22, 7.5], [46, 21, 0]],
          ]);
          coat(a, head, marks, dark, 10);
          a.dot(18, 33, 17, 11.5, '#FF6B6B', 0.35);
        });
        eye(a, 26, -2, 15.5);
        eye(a, -36, -4, 13.5, 0.8);
        a.dot(-46, 78, 6, 5, '#141A3C');
        a.dot(-16, 84, 6, 5, '#141A3C');
        a.line('M-44 96Q-22 108 2 94', '#A9B3E6', 4.5);
      });
    }),
  ),

  object('tiger', (a) => {
    const fur: Ramp = { light: '#FFC98F', base: '#FF8D33', deep: '#E0621F', shade: '#A83C22' };
    const dark: Ramp = { light: '#4E4A8C', base: '#332E66', deep: '#241F4C', shade: '#191538' };
    const pale = RAMPS.cream;
    const at = 'translate(152 190) rotate(-4)';
    const head = twin(0, [[0, -96], [70, -78], [108, -20], [126, 36, 0.5], [104, 60, 0.8], [60, 88], [0, 100]]);
    for (const dx of [0, 68]) form(a, outline([[262 + dx, 340], [318 + dx, 340], [306 + dx, 400], [304 + dx, 440], [298 + dx, 463, 0.7], [246 + dx, 463, 0.7], [238 + dx, 446], [252 + dx, 430], [256 + dx, 396]]), far(fur), 7);
    const tail: Joint[] = [[408, 262, 17], [450, 254, 17], [472, 212, 16], [460, 164, 16], [466, 116, 15]];
    const tailShape = limb(tail);
    form(a, tailShape, fur, 7, () => coat(a, tailShape, bands(tail, [[0.9, 1.25], [1.75, 2.1], [2.6, 2.95], [3.4, 4]]), dark, 7));
    const body = outline([
      [190, 210], [256, 204], [330, 208], [392, 222], [426, 256], [438, 308], [434, 356], [442, 400], [440, 446], [434, 474, 0.7], [372, 474, 0.7], [362, 458], [378, 440], [392, 424], [386, 392], [354, 364],
      [300, 370], [242, 364], [228, 384], [222, 424], [226, 452], [218, 474, 0.7], [152, 474, 0.7], [142, 458], [158, 440], [172, 424], [168, 384], [148, 330], [146, 264],
    ]);
    form(a, body, fur, 13, () => {
      cast(a, head, fur.deep, { at, opacity: 0.8 });
      const bib = outline([[120, 250], [180, 262], [204, 298], [184, 344], [150, 366], [110, 340]]);
      coat(a, body, bib + outline([[222, 384], [240, 350], [300, 342], [348, 346], [384, 380], [330, 400]]), pale, 13);
      a.clip(bib, () => cast(a, head, pale.shade, { at, opacity: 0.55 }));
      const stripes = ([
        [[250, 190, 0], [260, 226, 11], [254, 270, 9], [264, 302, 0]],
        [[298, 190, 0], [310, 230, 12], [304, 280, 10], [316, 318, 0]],
        [[348, 196, 0], [360, 236, 12], [356, 286, 10], [370, 326, 0]],
        [[402, 212, 0], [408, 250, 11], [400, 296, 9], [410, 330, 0]],
        [[278, 384, 0], [284, 352, 8], [278, 328, 0]],
        [[330, 384, 0], [336, 352, 8], [332, 330, 0]],
        [[456, 336, 0], [424, 348, 8], [396, 344, 0]],
        [[456, 386, 0], [430, 392, 8], [404, 384, 0]],
        [[240, 398, 0], [212, 402, 8], [188, 392, 0]],
      ] as Joint[][]).map(limb);
      coat(a, body, stripes.join(''), dark, 13);
    });
    a.line([168, 188, 388, 408].map((x) => `M${x} 458L${x} 469`).join(''), fur.shade, 5, 0.6);
    a.group(at, () => {
      for (const side of [-1, 1]) form(a, oval(side * 78, -78, 36, 36), fur, 6, () => a.flat(oval(side * 74, -68, 21, 21), '#FFD9C2'));
      form(a, head, fur, 12, () => {
        const ruff = outline([[140, 6], [98, 30], [72, 60], [80, 110], [150, 100]]);
        coat(a, head, twin(0, [[0, 22], [30, 14], [62, 36], [60, 80], [30, 108], [0, 110]]) + ruff + flip(ruff), pale, 12);
        const half = [limb([[132, -2, 0], [98, 6, 9], [76, 0, 0]]), limb([[136, 40, 0], [114, 42, 7], [98, 36, 0]]), limb([[44, -106, 0], [36, -76, 8], [22, -54, 0]])];
        coat(a, head, half.join('') + half.map((d) => flip(d)).join('') + limb([[0, -110, 9], [0, -76, 9], [0, -44, 0]]), dark, 12);
        for (const side of [-1, 1]) a.dot(side * 50, -34, 22, 14, pale.base, 0.95, side * 14);
      });
      a.shine(-70, -56, 16, 7, -44, 0.6);
      a.eyes(0, 0, 106, 18);
      a.cheeks(0, 36, 150, 19);
      snout(a, 0, 36, 40, '#E0455A');
    });
  }),

  object('bear', (a) => {
    const fur: Ramp = { light: '#E3AC79', base: '#B06F43', deep: '#844C35', shade: '#57312B' };
    const pale: Ramp = { light: '#FFEFD6', base: '#F5D3A6', deep: '#DBA672', shade: '#A87450' };
    const x = 256;
    const at = `translate(${x} 138) rotate(3)`;
    const head = twin(0, [[0, -92], [70, -74], [112, -4], [96, 62], [48, 92], [0, 98]]);
    // One arm waves, the other one hangs.
    form(a, limb([[190, 262, 34], [114, 256, 33], [78, 182, 41]]), fur, 9);
    a.dot(76, 192, 18, 14, '#7B4037');
    for (const [px, py, turn] of [[52, 172, -40], [66, 160, -12], [84, 159, 12], [99, 170, 40]] as const) a.dot(px, py, 6, 8, '#7B4037', 1, turn);
    form(a, limb([[326, 262, 34], [388, 306, 33], [410, 368, 32]]), fur, 9, () => {
      for (const t of [-18, 0, 18]) bead(a, 410 + t, 396, 7, 10, 'cream', t * -0.6);
    });
    const body = twin(x, [[x, 190], [x + 74, 214], [x + 120, 296], [x + 126, 372], [x + 120, 446], [x + 106, 480, 0.7], [x + 40, 480, 0.7], [x + 24, 458], [x, 440]]);
    form(a, body, fur, 14, () => {
      coat(a, body, oval(x, 342, 74, 76), pale, 14);
      cast(a, head, fur.shade, { at, dy: 22, opacity: 0.42 });
      for (const side of [-1, 1]) for (const t of [-24, 0, 24]) bead(a, x + side * 76 + t, 473, 9.5, 12, 'cream');
    });
    a.group(at, () => {
      for (const side of [-1, 1]) form(a, oval(side * 84, -68, 35, 35), fur, 6, () => a.flat(oval(side * 80, -60, 20, 20), pale.deep));
      form(a, head, fur, 13);
      form(a, twin(0, [[0, 6], [40, 16], [60, 48], [42, 78], [0, 87]]), pale, 8);
      a.shine(-66, -52, 20, 9, -38, 0.6);
      a.eyes(0, -6, 114, 17.5);
      a.cheeks(0, 32, 166, 19);
      form(a, twin(0, [[0, 12], [22, 16], [25, 28], [8, 43], [0, 45]]), 'ink', 4);
      a.shine(-8, 21, 7, 3.5, -12, 0.8);
      a.line('M0 45C-2 61 -20 65 -28 55M0 45C2 61 20 65 28 55', INK, 5.5);
    });
  }),

  object('crocodile', (a) => {
    const skin: Ramp = { light: '#B4E57F', base: '#4FB562', deep: '#2C8A5C', shade: '#1B6656' };
    const pale: Ramp = { light: '#FDFCD8', base: '#EAF2A8', deep: '#BCD579', shade: '#7FA65C' };
    const ridge: Ramp = { light: '#6CC488', base: '#2A8F64', deep: '#1D6D5B', shade: '#145149' };
    const spine: Joint[] = [[216, 278, 48], [288, 282, 74], [362, 298, 66], [420, 296, 44], [458, 246, 29], [462, 178, 18], [430, 122, 4]];
    const jaw = outline([[284, 216], [274, 174], [238, 156], [210, 180], [182, 160], [150, 176], [136, 214], [98, 234], [64, 226], [30, 226], [10, 256], [28, 290, 0.7], [96, 300], [176, 304], [254, 294], [290, 258]]);
    const chin = outline([[40, 286], [50, 316], [110, 338], [204, 336], [274, 306], [270, 276], [150, 284]]);
    // A row of low scutes, from the neck to the tail.
    const scutes = ([[0.8, 17], [1.12, 18], [1.44, 18], [1.76, 18], [2.1, 17], [2.44, 16], [2.8, 14], [4.1, 12], [4.42, 12], [4.74, 11], [5.06, 10], [5.38, 9]] as const).map(([t, r]) => {
      const { x, y, dx, dy, half } = follow(spine, t);
      const at = (along: number, up: number, round = 0.5): Point => [x + dy * (half + up) + dx * along, y - dx * (half + up) + dy * along, round];
      return outline([at(-r, -10, 0), at(-r * 0.7, 2), at(r * 0.1, r * 0.8, 0.8), at(r * 0.7, 2), at(r, -10, 0)]);
    });
    form(a, scutes.join(''), ridge, 4);
    const leg = (x: number, y: number, paint: Paint) => {
      form(a, outline([[x - 26, y - 74], [x + 6, y - 88], [x + 38, y - 70], [x + 30, y - 30], [x + 36, y - 6], [x + 22, y, 0.8], [x - 46, y, 0.8], [x - 58, y - 13], [x - 34, y - 30]]), paint, 7, () => cast(a, chin, skin.shade, { opacity: 0.35 }));
      for (const toe of [-48, -26, -4]) bead(a, x + toe, y - 7, 13, 10, paint);
    };
    leg(296, 392, far(skin));
    leg(410, 390, far(skin));
    const body = limb(spine);
    form(a, body, skin, 13, () => {
      const belly = limb([[180, 370, 48], [290, 384, 52], [362, 384, 42], [430, 356, 28], [478, 288, 14], [490, 200, 0]]);
      coat(a, body, belly, pale, 13);
      a.clip(belly, () => a.line([310, 402, 426, 450].map((x) => `M${x} 300Q${x + 12} 340 ${x + 4} 380`).join(''), pale.shade, 5, 0.4));
      cast(a, jaw + chin, skin.shade, { dx: 16, dy: 14, opacity: 0.35 });
    });
    leg(246, 416, calm(skin, 0.6));
    leg(368, 414, calm(skin, 0.6));
    // The lower jaw, the teeth, then the long upper jaw with the eyes on top.
    form(a, chin, pale, 8);
    for (const x of [58, 90, 122, 154, 186]) bead(a, x, 298, 9.5, 14, 'snow');
    form(a, jaw, skin, 11);
    a.line(trace([[28, 288], [96, 300], [176, 304], [252, 292], [280, 266]]), INK, 6);
    a.dot(38, 246, 6, 5, skin.shade);
    a.dot(68, 246, 6, 5, skin.shade);
    eye(a, 242, 194, 17);
    eye(a, 180, 194, 15, 0.85);
    blush(a, 244, 247, 22);
  }),

  object('camel', (a) => {
    const fur: Ramp = { light: '#FFE9C2', base: '#EFBE79', deep: '#CC8A4A', shade: '#93603A' };
    const wool: Ramp = { light: '#D99A62', base: '#B0703F', deep: '#885034', shade: '#5E352B' };
    const at = 'translate(398 118)';
    const head = outline([[-14, -56], [24, -50], [46, -24], [62, 0], [84, 18], [92, 44], [78, 68], [44, 76], [10, 70], [-22, 50], [-48, 22], [-52, -18], [-40, -46]]);
    form(a, limb([[84, 252, 9], [54, 282, 8], [46, 332, 6]]), far(fur), 4);
    form(a, outline([[46, 316, 0.6], [60, 346], [44, 384, 0], [31, 348]]), wool, 4);
    for (const lx of [168, 262]) form(a, outline([[lx - 24, 320], [lx + 26, 320], [lx + 17, 382], [lx + 23, 406], [lx + 17, 440], [lx + 24, 466, 0.7], [lx - 28, 466, 0.7], [lx - 20, 440], [lx - 26, 406], [lx - 18, 382]]), far(fur), 7);
    const body = outline([
      [362, 146], [354, 198], [330, 230], [300, 210], [272, 150], [222, 104], [164, 156], [130, 218], [92, 242], [70, 290], [78, 342], [96, 374], [84, 410], [90, 444], [78, 478, 0.7], [142, 478, 0.7], [138, 444], [140, 410], [152, 374],
      [190, 358], [242, 360], [264, 378], [258, 410], [266, 444], [256, 478, 0.7], [320, 478, 0.7], [314, 444], [318, 410], [322, 368], [356, 328], [398, 286], [422, 230], [428, 150],
    ]);
    form(a, body, fur, 13, () => {
      coat(a, body, polygon([[120, 60], [320, 60], [290, 136], [268, 128], [262, 150], [244, 130], [232, 160], [214, 132], [200, 156], [186, 130], [172, 150], [150, 130]], 0.24), { light: '#F0C48F', base: '#CF9358', deep: '#A86C41', shade: '#7C4A33' }, 13);
      cast(a, head, fur.deep, { at, dx: 6, dy: 22, opacity: 0.7 });
    });
    a.group(at, () => {
      const ear = outline([[-34, -26, 0.6], [-54, -50], [-80, -50, 0.4], [-74, -26], [-46, -8, 0.6]]);
      form(a, move(flip(ear), -2, -8), far(fur), 4);
      form(a, head, fur, 9, () => coat(a, head, outline([[110, -10], [66, 6], [36, 16], [14, 40], [6, 90], [110, 100]]), 'cream', 9));
      form(a, ear, fur, 4, () => a.flat(outline([[-42, -26, 0.6], [-56, -42], [-72, -43, 0.4], [-66, -28], [-50, -16, 0.6]]), '#F7A9A0', 0.9));
      form(a, outline([[-36, -36], [-42, -62], [-24, -70, 0.8], [-16, -60, 0.2], [-10, -86], [10, -88, 0.8], [10, -66, 0.2], [30, -72], [38, -54, 0.8], [26, -36], [12, -42, 0.3], [-2, -30], [-16, -38, 0.3]]), wool, 4);
      eye(a, -16, -4, 14.5);
      eye(a, 36, -6, 12.5, 0.8);
      a.dot(54, 26, 5.5, 4, wool.base, 1, 24);
      a.dot(76, 26, 5, 4, wool.base, 1, 24);
      a.line('M70 36Q70 46 68 50M28 56C40 66 58 60 68 50C74 58 82 56 86 50', INK, 5);
      a.dot(-20, 24, 17, 11, '#FF6B6B', 0.35);
    });
  }),

  object('fox', (a) =>
    a.group('translate(-38 0)', () => {
      const fur: Ramp = { light: '#FFB27A', base: '#F26B32', deep: '#CC4726', shade: '#922F2C' };
      const pale = RAMPS.cream;
      const sock: Ramp = { light: '#8F6470', base: '#5F384C', deep: '#42243A', shade: '#2C172B' };
      const at = 'translate(214 184) rotate(-3)';
      const head = twin(0, [[0, -80], [62, -66], [98, -16], [128, 34, 0.25], [86, 62], [42, 88], [0, 101]]);
      const tail = limb([[300, 440, 18], [368, 450, 40], [434, 400, 54], [448, 310, 50], [420, 236, 28], [424, 186, 0]]);
      form(a, tail, fur, 12, () => coat(a, tail, polygon([[360, 160], [520, 160], [520, 326], [492, 290], [474, 332], [450, 290], [430, 326], [412, 284], [392, 306], [370, 260]], 0.2), pale, 12));
      const body = outline([[290, 230], [320, 290], [346, 360], [350, 430], [322, 460, 0.5], [206, 460, 0.5], [166, 424], [160, 330], [180, 240]]);
      form(a, body, fur, 12, () => cast(a, head, fur.deep, { at, opacity: 0.8 }));
      form(a, oval(298, 414, 56, 58), fur, 9);
      form(a, outline([[236, 458], [270, 444], [320, 450], [334, 468], [312, 479, 0.8], [246, 479, 0.8]]), sock, 5);
      for (const lx of [188, 240]) {
        const leg = outline([[lx - 14, 330], [lx + 20, 330], [lx + 18, 400], [lx + 23, 450], [lx + 18, 479, 0.7], [lx - 24, 479, 0.7], [lx - 30, 456], [lx - 18, 400]]);
        form(a, leg, fur, 7, () => coat(a, leg, outline([[lx - 40, 424], [lx, 410], [lx + 40, 424], [lx + 40, 490, 0], [lx - 40, 490, 0]]), sock, 7));
      }
      // Chest.
      form(a, outline([[160, 226], [284, 226], [294, 280], [286, 330, 0.3], [268, 362, 0.15], [252, 342, 0.2], [236, 384, 0.15], [216, 350, 0.2], [198, 376, 0.15], [182, 340, 0.2], [166, 350, 0.15], [152, 296]]), pale, 8, () => cast(a, head, pale.shade, { at, opacity: 0.55 }));
      a.group(at, () => {
        const ear = outline([[-96, -34, 0.6], [-108, -100], [-94, -150, 0.2], [-52, -120], [-18, -74, 0.6]]);
        const inner = outline([[-82, -48, 0.6], [-90, -94], [-83, -116, 0.3], [-58, -98], [-34, -70, 0.6]]);
        for (const turn of [(d: string) => d, flip]) {
          const d = turn(ear);
          form(a, d, fur, 7, () => {
            coat(a, d, turn(outline([[-130, -170, 0], [-30, -170, 0], [-52, -112, 0.4], [-84, -124], [-118, -98, 0.4]])), sock, 7);
            a.flat(turn(inner), '#FFD9CE');
          });
        }
        form(a, head, fur, 12, () => {
          coat(a, head, twin(0, [[0, 66, 0], [12, 42], [32, 21], [66, 18], [104, 34], [150, 16, 0], [130, 90, 0], [0, 130]]), pale, 12);
        });
        a.shine(-60, -46, 18, 8, -38, 0.6);
        a.eyes(0, 0, 110, 17);
        a.cheeks(0, 38, 152, 18);
        form(a, twin(0, [[0, 46], [19, 50], [19, 62], [6, 73], [0, 74]]), 'ink', 3);
        a.shine(-6, 53, 6, 3, -12, 0.8);
        a.line('M0 74C-2 86 -15 88 -21 80M0 74C2 86 15 88 21 80', INK, 5);
      });
    }),
  ),

  object('snake', (a) => {
    const skin: Ramp = { light: '#F2F8AE', base: '#ABDB50', deep: '#6DB341', shade: '#3F8640' };
    const mark: Ramp = { light: '#7DE8DA', base: '#1FAE93', deep: '#128579', shade: '#0B6064' };
    const pale = RAMPS.cream;
    const at = 'translate(194 142)';
    const head = outline([[4, -76], [68, -56], [90, -4], [70, 46], [10, 66], [-62, 60], [-98, 26], [-90, -22], [-52, -62]]);
    // Tip of the tail, then two coils that lie on each other.
    const tail: Joint[] = [[380, 440, 34], [446, 420, 28], [480, 360, 18], [470, 300, 4]];
    const tailShape = limb(tail);
    form(a, tailShape, skin, 8, () => coat(a, tailShape, bands(tail, [[0.95, 1.3], [1.8, 2.1]], -0.3), mark, 8));
    const coil = (cx: number, cy: number, rx: number, ry: number, spans: [number, number][]) => {
      const path = oval(cx, cy, rx, ry);
      const front: Joint[] = [-90, -60, -30, 0, 30, 60, 90].map((t) => {
        const r = (t * Math.PI) / 180;
        return [cx + Math.sin(r) * rx * 0.8, cy - ry * 0.36 + Math.cos(r) * ry * 0.72, ry * 0.62];
      });
      form(a, path, skin, 12, () => coat(a, path, bands(front, spans, -0.35), mark, 12));
    };
    coil(246, 404, 208, 78, [[0.55, 0.95], [1.7, 2.1], [2.8, 3.2], [3.9, 4.3], [5.05, 5.45]]);
    coil(256, 330, 150, 70, [[0.6, 1.05], [1.8, 2.25], [3.05, 3.5], [4.3, 4.75], [5.4, 5.8]]);
    a.flat(oval(262, 300, 96, 28), skin.shade);
    const neck: Joint[] = [[272, 340, 40], [306, 276, 38], [312, 216, 37], [276, 164, 38], [216, 146, 42]];
    const neckShape = limb(neck);
    a.clip('M150 40L420 40L420 300L358 300C358 315 315 328 262 328C209 328 166 315 166 300L150 300Z', () =>
      form(a, neckShape, skin, 10, () => {
        coat(a, neckShape, bands(neck, [[0.9, 1.3], [1.95, 2.35], [2.95, 3.3]], -0.3), mark, 10);
        haze(a, 280, 326, 90, 40, skin.shade, 0.9);
        cast(a, head, skin.shade, { at, dx: 10, dy: 17, opacity: 0.4 });
      }),
    );
    a.group(at, () => {
      form(a, head, skin, 11, () => coat(a, head, outline([[-120, 16], [-60, 32], [20, 30], [100, 14], [80, 90], [-120, 90]]), pale, 11));
      a.shine(-44, -44, 20, 9, -34, 0.8);
      eye(a, 20, -10, 18);
      eye(a, -56, -10, 16, 0.85);
      a.dot(-28, 14, 4, 3.4, skin.shade);
      a.dot(-10, 14, 4, 3.4, skin.shade);
      a.line('M-22 50L-24 78M-24 76L-36 94M-24 76L-12 94', '#E0455A', 7);
      a.smile(-20, 32, 50);
      blush(a, 50, 18, 19);
      blush(a, -80, 17, 11, 10);
    });
  }),

  object('penguin', (a) => {
    const back: Ramp = { light: '#8093E0', base: '#38489A', deep: '#273374', shade: '#1A2250' };
    const white = RAMPS.snow;
    const x = 256;
    form(a, twin(x, [[x, 420], [x + 30, 440], [x + 14, 474, 0.6], [x, 480]]), back, 5);
    for (const side of [-1, 1]) {
      const cx = x + side * 58;
      form(a, outline([[cx - 20, 436], [cx + 20, 436], [cx + 46, 462], [cx + 38, 478], [cx + 22, 472, 0.4], [cx, 484], [cx - 22, 472, 0.4], [cx - 38, 478], [cx - 46, 462]]), 'orange', 6);
    }
    form(a, outline([[158, 184], [164, 262], [116, 324], [64, 372], [42, 366], [44, 334], [76, 264], [120, 204]]), back, 8);
    form(a, outline([[354, 184], [404, 196], [428, 166], [446, 122], [466, 112], [480, 150], [466, 220], [414, 270], [348, 274]]), back, 8);
    const body = twin(x, [[x, 32], [x + 76, 54], [x + 114, 130], [x + 126, 236], [x + 134, 350], [x + 90, 440], [x, 464]]);
    form(a, body, back, 15, () => {
      coat(a, body, twin(x, [[x, 112, 0.3], [x + 44, 84], [x + 88, 116], [x + 86, 178], [x + 60, 218], [x + 92, 280], [x + 98, 380], [x + 60, 452], [x, 472]]), white, 15);
      for (const side of [-1, 1]) coat(a, body, limb([[x + side * 97, 164, 0], [x + side * 92, 194, 14], [x + side * 72, 224, 15], [x + side * 80, 264, 0]]), { light: '#FFE9A8', base: '#FFC83D', deep: '#F59A2A', shade: '#C9620F' }, 15);
    });
    a.shine(x - 56, 66, 20, 9, -34, 0.6);
    a.eyes(x, 140, 94, 17.5);
    a.cheeks(x, 174, 136, 19);
    form(a, twin(x, [[x, 148], [x + 25, 157], [x + 29, 170, 0.6], [x + 12, 187], [x, 193]]), 'orange', 4);
    a.line(`M${x - 24} 168Q${x} 179 ${x + 24} 168`, RAMPS.orange.shade, 4);
  }),
];
