/**
 * MY ZERO1 HOME: everything a child can earn and put into the own room.
 *
 * One design language runs through all of it, so that a room full of things looks
 * designed and not chaotic: legs are wooden Ones that were dipped into paint, handles
 * are golden Zeros, and there are four paints only: turquoise, coral, sunshine yellow
 * and purple, next to honey wood and linen.
 *
 * Things are seen from the front and slightly from above. Everything on the floor ends at
 * y 484, the rug too, so that one anchor fits them all. What hangs on the wall is centred. Paths are written with absolute pairs, so that `put` can
 * turn them while the light stays in the upper left.
 */
import { draw, ellipse, INK, mix, RAMPS, roundRect, star, type Art, type Paint, type Ramp } from '../kit.ts';

type Pt = [x: number, y: number];
/** A point of an outline. The third value says how round the curve is there: 1 is smooth, 0 a corner. */
type Knot = [x: number, y: number, round?: number];
/** A joint of something that bends, and half of the thickness there. */
type Joint = [x: number, y: number, half: number];

/* ---------- the paints of the house ---------- */

const WOOD: Ramp = { light: '#FFE3B3', base: '#F0BA72', deep: '#CC8A4C', shade: '#8E5A34' };
const TEAL: Ramp = { light: '#9CF0E4', base: '#2BC5B4', deep: '#10988E', shade: '#0B6470' };
const CORAL: Ramp = { light: '#FFC0B3', base: '#FF756B', deep: '#E24A5D', shade: '#A92B55' };
const SUN: Ramp = { light: '#FFEDA8', base: '#FFC93C', deep: '#F49A24', shade: '#C9620F' };
const PLUM: Ramp = { light: '#D6C4FF', base: '#9670F8', deep: '#6E42DD', shade: '#47249E' };
const LINEN: Ramp = { light: '#FFFFFF', base: '#FFF6E6', deep: '#F0D8B4', shade: '#CFA577' };
const GOLD: Ramp = { light: '#FFF3BC', base: '#FFCB3D', deep: '#EF9420', shade: '#B9610F' };
const STEEL: Ramp = { light: '#FFFFFF', base: '#D5DEF5', deep: '#9CABDA', shade: '#56639A' };
const NIGHT: Ramp = { light: '#7483C9', base: '#3A4890', deep: '#27326E', shade: '#171F48' };

/* ---------- small tools ---------- */

const K = 0.5523;
const fix = (value: number) => Math.round(value * 10) / 10;
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const list = (...values: number[]) => values.map(fix).join(' ');
const rampFor = (paint: Paint): Ramp => (typeof paint === 'string' ? RAMPS[paint] : paint);

/** The same paint on a side that is turned away from the light. */
function far(paint: Paint, amount = 0.6): Ramp {
  const r = rampFor(paint);
  return { light: mix(r.base, r.deep, amount * 0.5), base: mix(r.base, r.deep, amount), deep: mix(r.deep, r.shade, amount * 0.6), shade: r.shade };
}

/** The same paint on a side that faces the sky. */
function lit(paint: Paint, amount = 0.45): Ramp {
  const r = rampFor(paint);
  return { light: mix(r.light, '#FFFFFF', amount * 0.6), base: mix(r.base, r.light, amount), deep: mix(r.deep, r.base, amount), shade: r.deep };
}

/** Turns, scales and moves a path made of absolute pairs. The points move, so the light stays where it is. */
function put(d: string, x: number, y: number, angle = 0, scale = 1, flip = 1): string {
  const [cos, sin] = [Math.cos(rad(angle)) * scale, Math.sin(rad(angle)) * scale];
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px, py) => `${fix(x + px * flip * cos - py * sin)} ${fix(y + px * flip * sin + py * cos)}`);
}
const move = (d: string, dx: number, dy: number) => put(d, dx, dy);
/** The mirror image on the other side of an upright axis. */
const mirror = (d: string, axis = 256) => put(d, axis * 2, 0, 0, 1, -1);

/** Every form is written down once per drawing. Its layers, its clip and its coats of paint point to it. */
const forms = new WeakMap<Art, Map<string, string>>();
function form(a: Art, kind: 'path' | 'clip', d: string): string {
  const known = forms.get(a) ?? new Map<string, string>();
  forms.set(a, known);
  const key = kind + d;
  let id = known.get(key);
  if (!id) {
    const shape = kind === 'clip' ? form(a, 'path', d) : '';
    id = a.def((name) => (shape ? `<clipPath id="${name}"><use href="#${shape}"/></clipPath>` : `<path id="${name}" d="${d}"/>`));
    known.set(key, id);
  }
  return id;
}

/** The three layers of the house volume: shade, the way out of it, and the light. */
function layers(a: Art, d: string, paint: Paint, px: number) {
  const r = rampFor(paint);
  const id = form(a, 'path', d);
  const layer = (fill: string, share: number) => `<use href="#${id}"${share ? ` x="${fix(-px * share)}" y="${fix(-px * 1.15 * share)}"` : ''} fill="${fill}"/>`;
  a.raw(layer(r.deep, 0) + layer(mix(r.deep, r.base, 0.55), 0.55) + layer(a.volume(r), 1));
}

/** A solid whose core shade is `px` wide, so that the big and the small parts of one thing match. */
function mass(a: Art, d: string, paint: Paint, px: number, inside?: () => void) {
  a.raw(`<g clip-path="url(#${form(a, 'clip', d)})">`);
  layers(a, d, paint, px);
  inside?.();
  a.raw('</g>');
}

/** Paint of a second colour on the form `d`. It takes the light and the shade of the whole form. Use it inside that mass. */
function coat(a: Art, d: string, area: string, paint: Paint, px: number, inside?: () => void) {
  a.clip(area, () => {
    layers(a, d, paint, px);
    inside?.();
  });
}

/** The shadow that `d` throws on the mass behind it. Use it inside that mass. */
function cast(a: Art, d: string, color: string, dx = 6, dy = 14, opacity = 0.22) {
  for (const reach of [0.5, 1]) a.flat(move(d, dx * reach, dy * reach), color, opacity);
}

/** What lies deeper than its frame gets the shadow of that frame along its upper and left edge. */
function sunk(a: Art, d: string, color: string, opacity = 0.3, dx = 6, dy = 9) {
  a.raw(`<path fill="${color}" fill-rule="evenodd" opacity="${opacity}" transform="translate(${dx} ${dy})" d="M-99 -99H700V700H-99Z${d}"/>`);
}

/** Soft light or shade without a hard edge. */
const glow = (a: Art, color: string, opacity: number) => a.radial([[0, color, opacity], [0.5, color, opacity * 0.55], [1, color, 0]]);

/* ---------- outlines ---------- */

/** An ellipse, turned if needed. */
function oval(cx: number, cy: number, rx: number, ry = rx, turn = 0): string {
  const d = `M${-rx} 0C${list(-rx, -ry * K, -rx * K, -ry, 0, -ry)}C${list(rx * K, -ry, rx, -ry * K, rx, 0)}C${list(rx, ry * K, rx * K, ry, 0, ry)}C${list(-rx * K, ry, -rx, ry * K, -rx, 0)}Z`;
  return put(d, cx, cy, turn);
}

/** A bar with round corners. Without `r` its ends are round: a One. */
function bar(x: number, y: number, w: number, h: number, r = Math.min(w, h) / 2): string {
  const c = Math.min(r, w / 2, h / 2);
  const k = c * (1 - K);
  const [right, low] = [x + w, y + h];
  return `M${list(x + c, y)}L${list(right - c, y)}C${list(right - k, y, right, y + k, right, y + c)}L${list(right, low - c)}C${list(right, low - k, right - k, low, right - c, low)}L${list(x + c, low)}C${list(x + k, low, x, low - k, x, low - c)}L${list(x, y + c)}C${list(x, y + k, x + k, y, x + c, y)}Z`;
}

/** A polygon with its own rounding for every corner: [x, y, length of the cut]. */
function facet(corners: [x: number, y: number, cut: number][]): string {
  const count = corners.length;
  const toward = ([x, y]: number[], [tx, ty]: number[], cut: number) => {
    const share = Math.min(0.5, cut / (Math.hypot(tx - x, ty - y) || 1));
    return list(x + (tx - x) * share, y + (ty - y) * share);
  };
  return `${corners.map((corner, i) => `${i ? 'L' : 'M'}${toward(corner, corners[(i + count - 1) % count], corner[2])}Q${list(corner[0], corner[1])} ${toward(corner, corners[(i + 1) % count], corner[2])}`).join('')}Z`;
}

const unit = (x: number, y: number): Pt => {
  const length = Math.hypot(x, y) || 1;
  return [x / length, y / length];
};

/** Where a smooth curve through the points is heading at each of them. */
function headings(points: readonly Knot[], closed: boolean): Pt[] {
  const last = points.length - 1;
  const at = (i: number) => (closed ? points[(i + last + 1) % (last + 1)] : points[Math.min(last, Math.max(0, i))]);
  const found = points.map(([x, y], i): Pt => {
    const [[ax, ay], [bx, by]] = [at(i - 1), at(i + 1)];
    const [before, after] = [Math.hypot(x - ax, y - ay), Math.hypot(bx - x, by - y)];
    const [u, v] = [unit(x - ax, y - ay), unit(bx - x, by - y)];
    return unit(u[0] * after + v[0] * before, u[1] * after + v[1] * before);
  });
  // An open end leaves as if its curve were part of a circle.
  if (!closed)
    for (const [end, next] of [[0, 1], [last, last - 1]]) {
      const low = Math.min(end, next);
      const [cx, cy] = unit(points[low + 1][0] - points[low][0], points[low + 1][1] - points[low][1]);
      const along = found[next][0] * cx + found[next][1] * cy;
      found[end] = last === 1 ? [cx, cy] : [2 * along * cx - found[next][0], 2 * along * cy - found[next][1]];
    }
  return found;
}

function curve(points: readonly Knot[], closed: boolean): string {
  const heads = headings(points, closed);
  let d = `M${list(points[0][0], points[0][1])}`;
  for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
    const j = (i + 1) % points.length;
    const [p, q, from, to] = [points[i], points[j], heads[i], heads[j]];
    const chord = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const along = unit(q[0] - p[0], q[1] - p[1]);
    // With this length, four points on a circle give a perfect circle.
    const reach = (h: Pt, round = 1) => (round * chord * 2) / (3 * (1 + Math.max(0, h[0] * along[0] + h[1] * along[1])));
    const [out, into] = [reach(from, p[2]), reach(to, q[2])];
    d += `C${list(p[0] + from[0] * out, p[1] + from[1] * out, q[0] - to[0] * into, q[1] - to[1] * into, q[0], q[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** A closed smooth outline through points. */
const outline = (points: readonly Knot[]) => curve(points, true);
/** An outline that is the same on both sides of an upright axis. Give the right half, from top to bottom. */
const twin = (axis: number, half: Knot[]) => outline([...half, ...half.filter(([x]) => x !== axis).reverse().map(([x, y, round]): Knot => [axis * 2 - x, y, round])]);

/** Something that follows a bent spine and changes its thickness: tails, arms, stems. A half below 1 makes a point. */
function limb(spine: Joint[]): string {
  const heads = headings(spine.map(([x, y]): Knot => [x, y]), false);
  const side = (way: number) => spine.map(([x, y, half], i): Knot => [x - heads[i][1] * half * way, y + heads[i][0] * half * way]);
  const cap = (i: number, way: number): Knot[] => {
    const [x, y, half] = spine[i];
    const [ux, uy] = heads[i];
    if (half < 1) return [[x, y, 0.2]];
    return [-1, 0, 1].map((k) => {
      const [ahead, aside] = k ? [0.71, 0.71 * k * way] : [1, 0];
      return [x + (ux * way * ahead - uy * aside) * half, y + (uy * way * ahead + ux * aside) * half];
    });
  };
  const last = spine.length - 1;
  const trim = (points: Knot[]) => points.filter((_, i) => spine[i][2] >= 1);
  return outline([...cap(0, -1), ...trim(side(-1)), ...cap(last, 1), ...trim(side(1)).reverse()]);
}

/** The side of something round that stands upright, from its upper to its lower edge. */
function wall(cx: number, top: number, low: number, rx: number, ry: number, rx2 = rx, ry2 = ry): string {
  return `M${list(cx - rx, top)}C${list(cx - rx, top + ry * K, cx - rx * K, top + ry, cx, top + ry)}C${list(cx + rx * K, top + ry, cx + rx, top + ry * K, cx + rx, top)}L${list(cx + rx2, low)}C${list(cx + rx2, low + ry2 * K, cx + rx2 * K, low + ry2, cx, low + ry2)}C${list(cx - rx2 * K, low + ry2, cx - rx2, low + ry2 * K, cx - rx2, low)}Z`;
}

/** Part of an ellipse as an open line, in degrees. 0 is right, 90 is down. */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): string {
  const parts = Math.max(1, Math.ceil(Math.abs(to - from) / 80));
  const step = rad(to - from) / parts;
  const k = (4 / 3) * Math.tan(step / 4);
  let d = '';
  for (let i = 0; i <= parts; i++) {
    const t = rad(from) + step * i;
    const [x, y, dx, dy] = [cx + rx * Math.cos(t), cy + ry * Math.sin(t), -rx * Math.sin(t) * k, ry * Math.cos(t) * k];
    d += i ? ` ${list(x - dx, y - dy)} ${list(x, y)}` : `M${list(x, y)}`;
    if (i < parts) d += `C${list(x + dx, y + dy)}`;
  }
  return d;
}

/** The disc minus the disc `cut`, with round tips: a moon. */
function crescent([x, y, r]: Joint, [cx, cy, cr]: Joint, tip: number): string {
  const d = Math.hypot(cx - x, cy - y);
  const [p, q] = [r - tip, cr + tip];
  const along = (p * p - q * q + d * d) / (2 * d);
  const off = Math.sqrt(p * p - along * along);
  const [ux, uy] = [(cx - x) / d, (cy - y) / d];
  const [low, high] = [1, -1].map((side) => {
    const [mx, my] = [x + ux * along - uy * off * side, y + uy * along + ux * off * side];
    const at = (ox: number, oy: number, from: number, to: number) => list(ox + ((mx - ox) / from) * to, oy + ((my - oy) / from) * to);
    return { outer: at(x, y, p, r), inner: at(cx, cy, q, cr) };
  });
  return `M${low.outer}A${r} ${r} 0 1 1 ${high.outer}A${tip} ${tip} 0 0 1 ${high.inner}A${cr} ${cr} 0 ${along > d ? 1 : 0} 0 ${low.inner}A${tip} ${tip} 0 0 1 ${low.outer}Z`;
}

/* ---------- the design language ---------- */

/** Light on something round that stands upright, in the same crisp steps as the volume of the kit. */
function rod(a: Art, paint: Paint, angle = 0): string {
  const r = rampFor(paint);
  const mid = mix(r.deep, r.base, 0.55);
  return a.linear([[0, mix(r.base, r.light, 0.3)], [0.16, mix(r.base, r.light, 0.7)], [0.36, r.base], [0.74, r.base], [0.74, mid], [0.87, mid], [0.87, r.deep], [1, r.deep]], angle);
}

/** A wooden One that was dipped into paint. (x, y) is the middle of its upper end, `foot` is where it stands. */
function leg(a: Art, x: number, y: number, foot: number, dip: Paint, { floor = 484, w = 30, wood = WOOD as Paint, share = 0.42 } = {}) {
  const [h, k] = [w / 2, w * 0.4];
  const low = floor - k;
  const [ux, uy] = unit(foot - x, low - y);
  /** `ahead` runs down the leg from its foot, `aside` across it. */
  const at = (ahead: number, aside: number) => list(foot + ux * ahead + uy * aside, low + uy * ahead - ux * aside);
  const long = Math.hypot(foot - x, low - y);
  const end = `${at(0, k)}C${at(k * 0.6, k)} ${at(k, k * 0.6)} ${at(k, 0)}C${at(k, -k * 0.6)} ${at(k * 0.6, -k)} ${at(0, -k)}`;
  const strip = (from: number, to: number) => `M${at(-long - w, h * from)}L${at(-long - w, h * to)}L${at(k + 1, k * to)}L${at(k + 1, k * from)}Z`;
  const coats = (paint: Paint) => {
    const r = rampFor(paint);
    a.flat(strip(-1.2, 1.2), r.base).flat(strip(-0.72, -0.3), r.light, 0.65).flat(strip(0.42, 1.2), mix(r.deep, r.base, 0.55)).flat(strip(0.72, 1.2), r.deep);
  };
  const dipped = Math.min(48, (floor - y) * share);
  a.clip(`M${list(x - h / uy, y)}L${list(x + h / uy, y)}L${end}Z`, () => {
    coats(wood);
    a.clip(`M${at(-dipped, -w)}Q${at(-dipped + w * 0.3, 0)} ${at(-dipped, w)}L${at(w, w)}L${at(w, -w)}Z`, () => coats(dip));
  });
}

/** A golden Zero to pull at. It hangs from a small knob at (x, y). */
function handle(a: Art, x: number, y: number, r = 15, shade = WOOD.shade) {
  const t = r * 0.42;
  const loop = (dx: number, dy: number) => ellipse(x + dx, y + r - t * 0.4 + dy, r - t / 2, r - t / 2);
  a.line(loop(3, 5), shade, t, 0.35);
  a.tube(loop(0, 0), t, GOLD);
  a.dot(x, y, t * 0.82, t * 0.82, GOLD.deep).dot(x - 0.5, y - 0.8, t * 0.62, t * 0.62, GOLD.base).shine(x - t * 0.2, y - t * 0.28, t * 0.2, t * 0.14, -30, 0.9);
}

/** A five-pointed star. `flat` lays it down on something, `lean` shears it. */
const starlet = (x: number, y: number, r: number, turn = -90, flat = 1, lean = 0) =>
  star(0, 0, r, r * 0.52, 5, turn, 0.4).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px, py) => list(x + Number(px) - Number(py) * lean, y + Number(py) * flat));

/** Small flat stars in one stroke, for cloth: [x, y, radius, turn]. `flat` and `lean` lay them down like `starlet`. */
function stars(a: Art, spots: readonly (readonly [x: number, y: number, r: number, turn?: number])[], color: string, flat = 1, lean = 0) {
  const d = spots.map(([x, y, r, turn = -90]) => {
    const tips = Array.from({ length: 10 }, (_, i) => {
      const [t, reach] = [rad(turn + i * 36), (i % 2 ? r * 0.5 : r) * 0.86];
      const [px, py] = [Math.cos(t) * reach, Math.sin(t) * reach];
      return list(x + px - py * lean, y + py * flat);
    });
    return `M${tips.join('L')}Z`;
  });
  const r = spots[0][2];
  a.raw(`<path d="${d.join('')}" fill="${color}" stroke="${color}" stroke-width="${fix(r * 0.3)}" stroke-linejoin="round"/>`);
}

/** White light on an edge. */
const gleam = (a: Art, d: string, width: number, opacity = 0.6) => a.line(d, '#FFFFFF', width, opacity);

/** A small leaf from (x, y) towards `turn`, for twigs. One half lies in the shade. */
function leaflet(a: Art, x: number, y: number, size: number, turn: number, paint: Paint = 'leaf') {
  const r = rampFor(paint);
  a.flat(put('M0 0C8 -34 62 -46 100 -4C70 34 16 30 0 0Z', x, y, turn, size / 100), mix(r.base, r.light, 0.2));
  a.flat(put('M0 0C34 -4 70 -6 100 -4C70 34 16 30 0 0Z', x, y, turn, size / 100), mix(r.base, r.deep, 0.65));
}

/** Petals around (x, y), from `near` to `long`. The side that is turned away from the light lies in the shade. */
function petals(a: Art, x: number, y: number, near: number, long: number, wide: number, turns: number[], paint: Paint) {
  const r = rampFor(paint);
  const span = long - near;
  for (const turn of turns) {
    // Which side of this petal looks to the lower right?
    const way = Math.cos(rad(turn + 90)) + Math.sin(rad(turn + 90)) * 1.15 > 0 ? 1 : -1;
    const [p, q] = [near + span * 0.28, near + span * 0.66];
    a.flat(put(`M${near} 0C${list(p, -wide, q, -wide)} ${long} 0C${list(q, wide, p, wide)} ${near} 0Z`, x, y, turn), mix(r.base, r.light, 0.25));
    a.flat(put(`M${near} 0C${list(p, wide * 0.2 * way, q, wide * 0.25 * way)} ${long} 0C${list(q, wide * way, p, wide * way)} ${near} 0Z`, x, y, turn), mix(r.base, r.deep, 0.7));
  }
}

/** A book that stands on (x, y) with its back to us. The marks are Zeros and Ones. */
function book(a: Art, x: number, y: number, w: number, h: number, paint: Paint, marks: string, angle = 0) {
  const pale = rampFor(paint) === LINEN ? CORAL.base : LINEN.base;
  a.group(angle ? `rotate(${angle} ${x + w} ${y})` : '', () => {
    a.flat(roundRect(x, y - h, w, h, 6), rod(a, paint));
    [...marks].forEach((mark, i) => {
      const at = y - h + 18 + i * 20;
      if (mark === '0') a.line(ellipse(x + w * 0.46, at, w * 0.2, w * 0.2), pale, 4, 0.9);
      else if (mark === '1') a.line(`M${fix(x + w * 0.46)} ${at - 5}V${at + 5}`, pale, 5, 0.9);
      else a.flat(`M${x} ${at}h${w}v5h${-w}Z`, pale, 0.8);
    });
  });
}

/* ---------- the pets ---------- */

/** One eye of the family, for heads that are turned: `turn` makes the far eye narrower. */
function eye(a: Art, x: number, y: number, r: number, turn = 1) {
  a.dot(x, y, r * turn, r * 1.25, INK);
  a.dot(x - r * 0.3 * turn, y - r * 0.48, r * 0.36 * turn, r * 0.42, '#FFFFFF');
  a.dot(x + r * 0.3 * turn, y + r * 0.5, r * 0.16 * turn, r * 0.18, '#FFFFFF', 0.7);
}

/** Toes: two short lines on a paw. */
const toes = (a: Art, x: number, y: number, gap: number, color: string, turn = 0) => a.line(put(`M${-gap / 2} 0L${-gap / 2} 13M${gap / 2} 0L${gap / 2} 13`, x, y, turn), color, 4.5, 0.9);

/** A feather, a fin or a lock of hair from one point to another. `bend` bows it sideways. */
function plume([x0, y0]: Pt, [x1, y1]: Pt, width: number, bend = 0): string {
  const long = Math.hypot(x1 - x0, y1 - y0);
  const w = width / 2;
  const d = `M0 ${fix(-w * 0.6)}C${list(long * 0.3, -w + bend, long * 0.72, -w * 1.2 + bend, long, -w * 0.3)}C${list(long * 1.03, 0, long * 1.03, w * 0.2, long, w * 0.4)}C${list(long * 0.72, w * 1.2 + bend, long * 0.3, w + bend, 0, w * 0.6)}Z`;
  return put(d, x0, y0, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI);
}

/* ---------- the workshop ---------- */

/** Cables and sockets: dark enough for a light wall, light enough for a dark one. */
const CABLE: Ramp = { light: '#A9B4F0', base: '#5F6FC8', deep: '#434FA0', shade: '#2B3570' };
const COPPER: Ramp = { light: '#FFD9BC', base: '#E8915E', deep: '#C0623F', shade: '#8A3F33' };

/** Wheels whose teeth have the same size fit into each other. The radius of the pitch circle is teeth * size / 2. */
function gear(a: Art, x: number, y: number, teeth: number, turn: number, paint: Paint, size = 12, hub: Paint = STEEL) {
  const r = rampFor(paint);
  const pitch = (teeth * size) / 2;
  const corners: [number, number, number][] = [];
  for (let i = 0; i < teeth; i++)
    for (const [at, reach] of [[-0.3, pitch - size * 0.5], [-0.17, pitch + size * 0.44], [0.17, pitch + size * 0.44], [0.3, pitch - size * 0.5]]) {
      const t = rad(turn + ((i + at) / teeth) * 360);
      corners.push([x + reach * Math.cos(t), y + reach * Math.sin(t), size * 0.36]);
    }
  mass(a, facet(corners), paint, size * 0.42, () => {
    const groove = pitch * 0.58;
    a.line(ellipse(x, y, groove, groove), r.deep, pitch * 0.13, 0.8).line(ellipse(x + 1.4, y + 2, groove, groove), r.light, pitch * 0.05, 0.8);
  });
  const h = pitch * 0.27;
  a.dot(x, y, h, h, rampFor(hub).deep).dot(x - h * 0.08, y - h * 0.1, h * 0.84, h * 0.84, rampFor(hub).base).dot(x, y, h * 0.36, h * 0.36, NIGHT.base);
}
/** Where the next wheel goes, in the direction `way`, and how far it has to be turned. The first one has a tooth in that direction. */
function mesh(x: number, y: number, teeth: number, way: number, next: number, size = 12): [x: number, y: number, turn: number] {
  const reach = ((teeth + next) * size) / 2;
  return [x + reach * Math.cos(rad(way)), y + reach * Math.sin(rad(way)), way + 180 + 180 / next];
}

/** Something to turn: a bent bar with a round grip. */
function crank(a: Art, d: string, x: number, y: number, grip: Paint) {
  a.tube(d, 13, STEEL);
  mass(a, ellipse(x, y, 19, 19), grip, 5);
  a.shine(x - 6, y - 7, 5, 3, -34, 0.85);
}

/** The bar around two circles: an arm with a joint at both ends. */
function link(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): string {
  const axis = Math.atan2(y1 - y0, x1 - x0);
  const lean = Math.acos((r0 - r1) / Math.hypot(x1 - x0, y1 - y0));
  const on = (x: number, y: number, r: number, t: number) => list(x + r * Math.cos(t), y + r * Math.sin(t));
  return `M${on(x0, y0, r0, axis + lean)}A${r0} ${r0} 0 1 1 ${on(x0, y0, r0, axis - lean)}L${on(x1, y1, r1, axis - lean)}A${r1} ${r1} 0 0 1 ${on(x1, y1, r1, axis + lean)}Z`;
}

/** A soap bubble. What is behind it shines through. */
function bubble(a: Art, x: number, y: number, r: number) {
  a.dot(x, y, r, r, a.radial([[0, '#E6F8FF', 0.3], [0.66, '#BFEBFF', 0.42], [0.88, '#8FC8FF', 0.7], [1, '#A98BF8', 0.95]]));
  a.line(arc(x, y, r * 0.76, r * 0.76, 14, 62), '#FFB6DE', r * 0.11, 0.85).line(arc(x, y, r * 0.78, r * 0.78, 82, 112), '#7FF0DC', r * 0.09, 0.85);
  a.shine(x - r * 0.36, y - r * 0.42, r * 0.27, r * 0.15, -38, 0.95).shine(x - r * 0.64, y - r * 0.08, r * 0.06, r * 0.1, 12, 0.85);
}

/* ---------- the globe ---------- */

/** Coastlines in degrees [longitude, latitude], simplified as if they were cut out of felt. All run the same way round. */
const LANDS: Pt[][] = [
  // Africa and Madagascar
  [[-6, 35.8], [10.5, 37.2], [11, 33.6], [19, 30.4], [31, 31.3], [35.4, 24], [39.6, 15.4], [43.2, 11.6], [51.2, 11.8], [48, 4.6], [39, -6.4], [40.6, -14.6], [35, -20], [32.4, -28.4], [27, -33.8], [18.6, -34.4], [11.8, -17.6], [13.4, -10], [9, -1], [9.4, 3.6], [-7.8, 4.4], [-17.2, 14.6], [-16.6, 21], [-9.8, 31]],
  [[49.4, -12], [50.2, -16], [47.2, -25], [44, -24.6], [44.2, -17]],
  // Arabia and Asia
  [[34.4, 27.8], [39, 21.4], [43.2, 12.8], [52, 15.8], [59.8, 22.4], [48.4, 29.8], [66.6, 25.2], [72.8, 20], [77.4, 8.2], [80.2, 14.6], [88, 21.8], [98.4, 9], [108.8, 12], [121.6, 31], [160, 62], [105, 77.4], [68, 69], [44, 67.6], [30, 60], [30, 46], [41.6, 41.6], [26.6, 38.6], [36, 36.4]],
  // Europe
  [[-5.6, 36.2], [-9.2, 38.6], [-8.8, 43.2], [-1.6, 43.6], [-4.4, 48.4], [8.4, 54], [8.4, 57.2], [19, 54.6], [30, 60], [22.4, 60.4], [24.6, 65.6], [16.4, 57], [5.6, 59.4], [12.4, 66], [22, 70.6], [44, 67.6], [50, 56], [40, 46], [28.2, 42], [23.2, 36.6], [13.4, 45.4], [15.8, 38], [10.2, 43.8], [3.2, 42.8]],
  [[-5, 50.2], [1.2, 51.6], [-3, 58.6], [-5.6, 57]],
  // South America and Greenland
  [[-50, 1], [-35.2, -5.6], [-40.4, -21.6], [-58, -38], [-69, -52], [-74, -48], [-81, -5], [-62, 10.4]],
  [[-44, 60], [-20, 71], [-18, 77], [-28, 83], [-58, 82], [-54, 70]],
];

/** The coasts as they are seen on a ball. What is on the far side is moved to the rim. */
function coasts(cx: number, cy: number, r: number, [longitude, latitude]: Pt): string {
  const tilt = rad(latitude);
  const seen = ([lon, lat]: Pt): Knot => {
    const [l, p] = [rad(lon - longitude), rad(lat)];
    const x = Math.cos(p) * Math.sin(l);
    const y = Math.cos(tilt) * Math.sin(p) - Math.sin(tilt) * Math.cos(p) * Math.cos(l);
    const near = Math.sin(tilt) * Math.sin(p) + Math.cos(tilt) * Math.cos(p) * Math.cos(l) > 0;
    const reach = r * (near ? 1 : 1.05 / Math.hypot(x, y));
    return [cx + x * reach, cy - y * reach, 0.8];
  };
  return LANDS.map((coast) => outline(coast.map(seen))).join('');
}

export default {
  /* ================================ furniture ================================ */

  bed: () =>
    draw('reward-bed', (a) => {
      const inner = far(WOOD, 0.4);
      leg(a, 474, 380, 474, far(PLUM), { floor: 436, w: 26, wood: far(WOOD) });
      leg(a, 44, 440, 40, PLUM, { w: 32 });
      // Headboard: we look at its inner side, and at the thick front edge.
      mass(a, 'M36 450C28 450 24 446 24 438L24 286C24 214 44 158 64 158L94 158C104 158 110 186 110 226L110 392L56 450Z', WOOD, 5);
      mass(a, 'M56 450L56 286C56 214 76 158 94 158C104 158 110 186 110 226L110 392Z', inner, 5, () => {
        a.flat(ellipse(86, 236, 13, 36), inner.shade, 0.55);
        a.flat(ellipse(88, 240, 11, 33), inner.deep);
      });
      gleam(a, 'M34 296C34 246 44 200 58 180', 7, 0.55);
      // Rail with two drawers.
      mass(a, roundRect(46, 378, 396, 74, 16), WOOD, 7);
      for (const x of [72, 252]) {
        a.flat(roundRect(x + 2, 401, 168, 42, 13), WOOD.shade, 0.5);
        mass(a, roundRect(x, 397, 168, 42, 13), lit(WOOD, 0.4), 4);
        handle(a, x + 84, 404, 13);
      }
      // Mattress and pillow.
      a.flat('M58 344L106 292L470 292L440 344Z', '#FFFFFF');
      mass(a, roundRect(52, 330, 386, 62, 20), { ...LINEN, base: '#FBF8FF', deep: '#D3C9EE' }, 7);
      const pillow = outline([[86, 268], [152, 246], [214, 250], [226, 284], [216, 326], [148, 338], [80, 332], [72, 300]]);
      a.flat(ellipse(150, 336, 78, 14), '#B7A8E0', 0.5);
      mass(a, pillow, { light: '#FFFFFF', base: '#FFFFFF', deep: '#D3C9F2', shade: '#A698D8' }, 9);
      // The quilt lies on the mattress and hangs down at the front. Its end is folded back.
      const hem = 'C420 402 402 390 376 395C348 402 330 390 304 395C278 402 262 390 236 395C214 400 196 394 174 396';
      const quilt = `M228 284L476 284L446 336L446 394${hem}C166 396 164 390 164 382L164 348C164 332 170 324 180 316L212 290C217 286 221 284 228 284Z`;
      a.flat(move(hem.replace('C', 'M446 394C').concat('L174 380L446 380Z'), 0, 7), WOOD.shade, 0.4);
      mass(a, quilt, PLUM, 5, () => {
        a.flat('M150 280H480V400H150Z', a.linear([[0, PLUM.light, 0.62], [0.38, PLUM.light, 0.5], [0.56, PLUM.light, 0]]));
        a.line('M262 352C260 366 264 378 260 394M344 350C342 366 347 380 343 396M410 350C408 366 412 380 410 394', PLUM.deep, 6, 0.4);
        stars(a, [[232, 366, 17, -80], [304, 362, 17, -100], [378, 368, 17, -84]], SUN.base);
        stars(a, [[284, 306, 18], [352, 314, 17], [416, 304, 17]], SUN.base, 0.52, 0.35);
        for (const [x, y] of [[268, 384], [268, 346], [340, 340], [342, 384], [408, 346]] as const) a.dot(x, y, 4, 4, '#FFFFFF', 0.75);
        for (const [x, y] of [[318, 300], [324, 326], [386, 318], [384, 294]] as const) a.dot(x, y, 5, 3, '#FFFFFF', 0.75);
        coat(a, quilt, 'M150 420L150 270L268 270L268 284C262 285 258 288 254 291L222 317C214 324 210 332 210 346L210 420Z', { light: '#FFFFFF', base: '#EFE7FF', deep: '#BCA6F5', shade: PLUM.deep }, 5);
        a.line('M250 286L214 316C206 322 201 332 201 346L201 396', SUN.base, 5);
      });
      mass(a, starlet(218, 282, 46, -100), SUN, 5);
      a.shine(204, 262, 9, 4.5, -34, 0.8);
      // Footboard.
      leg(a, 432, 440, 434, PLUM, { w: 32 });
      mass(a, 'M416 450L416 330C416 292 430 266 446 266L474 266C484 266 490 280 490 304L490 398L446 450Z', WOOD, 5);
      mass(a, 'M446 450L446 330C446 292 460 266 474 266C484 266 490 280 490 304L490 398Z', inner, 5, () => {
        a.flat(ellipse(470, 340, 10, 26), inner.shade, 0.55);
        a.flat(ellipse(472, 343, 8.5, 24), inner.deep);
      });
      gleam(a, 'M425 336C426 312 432 294 440 282', 6, 0.55);
    }),

  desk: () =>
    draw('reward-desk', (a) => {
      // Legs, the far ones first.
      leg(a, 118, 286, 122, far(TEAL), { floor: 462, w: 26, wood: far(WOOD) });
      leg(a, 75, 286, 62, TEAL, { w: 34 });
      for (const [x, foot] of [[346, 344], [404, 406]]) leg(a, x, 440, foot, far(TEAL), { floor: 468, w: 24, wood: far(WOOD) });
      for (const [x, foot] of [[322, 318], [432, 436]]) leg(a, x, 440, foot, TEAL, { w: 30 });
      // A flat drawer and the cabinet.
      const below = (color: string) => a.linear([[0, color, 0.7], [1, color, 0]]);
      mass(a, roundRect(90, 280, 218, 62, 16), far(WOOD, 0.35), 5, () => a.flat('M90 284H308V312H90Z', below(WOOD.shade)));
      mass(a, roundRect(112, 304, 176, 30, 12), lit(WOOD, 0.3), 4);
      mass(a, roundRect(300, 280, 156, 172, 18), TEAL, 8, () => a.flat('M300 284H456V314H300Z', below(TEAL.shade)));
      for (const y of [314, 382]) {
        a.flat(roundRect(316, y + 3, 126, 58, 14), TEAL.shade, 0.5);
        mass(a, roundRect(314, y, 126, 58, 14), lit(TEAL, 0.35), 5);
        handle(a, 377, y + 17, 15, TEAL.shade);
      }
      handle(a, 200, 308, 11);
      // The top.
      a.flat(facet([[78, 218, 16], [434, 218, 16], [486, 274, 14], [26, 274, 14]]), a.linear([[0, '#F6CC8E'], [1, '#FFE3B3']], 80));
      a.line('M96 232C150 228 196 238 252 233M300 240C350 234 390 242 428 238', WOOD.deep, 4, 0.3);
      // Desk lamp.
      a.dot(128, 252, 42, 9, WOOD.shade, 0.3);
      mass(a, wall(122, 236, 244, 38, 11), CORAL, 5);
      a.dot(122, 236, 38, 11, mix(CORAL.base, CORAL.light, 0.4));
      a.tube('M122 234L88 162L154 100', 12, STEEL);
      a.ball(88, 162, 11, 11, GOLD, { shade: 0.12 });
      const shade = (d: string) => put(d, 164, 104, -38);
      a.flat(shade(oval(0, 38, 26, 14)), SUN.light);
      mass(a, shade('M-14 -40C-14 -52 14 -52 14 -40L14 -30C40 -24 52 2 54 34C40 46 -40 46 -54 34C-52 2 -40 -24 -14 -30Z'), CORAL, 8);
      // Books and the pencils.
      a.flat(roundRect(226, 238, 122, 14, 7), WOOD.shade, 0.3);
      for (const [x, y, w, h, paint] of [[222, 216, 122, 28, PLUM], [232, 192, 100, 24, SUN]] as const) {
        mass(a, roundRect(x, y, w, h, 9), paint, 4);
        a.flat(`M${x + 18} ${y}h8v${h}h-8ZM${x + w - 26} ${y}h8v${h}h-8Z`, LINEN.base, 0.8);
      }
      a.flat(ellipse(412, 252, 34, 8), WOOD.shade, 0.3);
      for (const [x, y, paint, turn] of [[384, 126, SUN, -8], [402, 112, CORAL, 2], [420, 130, PLUM, 10]] as const) {
        const at = (d: string) => put(d, x, y, turn);
        a.flat(at('M-8 16L8 16L8 90L-8 90Z'), rod(a, paint));
        a.flat(at('M-8 16L0 -2L8 16Z'), LINEN.deep);
        a.flat(at('M-3 6L0 -2L3 6Z'), rampFor(paint).deep);
      }
      a.flat(ellipse(402, 186, 30, 9), TEAL.shade);
      mass(a, wall(402, 186, 244, 30, 9, 27, 8), TEAL, 6);
      a.line(ellipse(402, 224, 10, 11), LINEN.base, 6);
      mass(a, roundRect(24, 260, 464, 34, 17), WOOD, 7);
      gleam(a, 'M46 270H210M226 270H230', 5);
    }),

  bookshelf: () =>
    draw('reward-bookshelf', (a) => {
      leg(a, 122, 440, 116, CORAL, { w: 34 });
      leg(a, 390, 440, 396, CORAL, { w: 34 });
      const outer = 'M80 434L80 196C80 100 158 30 256 30C354 30 432 100 432 196L432 434C432 448 424 456 410 456L102 456C88 456 80 448 80 434Z';
      a.flat(move(outer, 0, -10), lit(WOOD, 0.7).base);
      mass(a, outer, WOOD, 8);
      const room = 'M106 420L106 200C106 116 174 56 256 56C338 56 406 116 406 200L406 420C406 426 402 430 396 430L116 430C110 430 106 426 106 420Z';
      a.clip(room, () => {
        a.flat(room, a.linear([[0, '#F7DDB2'], [1, '#EBC48C']]));
        for (const y of [172, 306]) {
          a.flat(`M100 ${y - 14}H412V${y}H100Z`, '#FFE8C2');
          mass(a, `M96 ${y}H416V${y + 18}H96Z`, WOOD, 4);
          a.flat(`M100 ${y + 18}H412V${y + 38}H100Z`, a.linear([[0, WOOD.shade, 0.45], [1, WOOD.shade, 0]]));
        }
        sunk(a, room, WOOD.shade, 0.35, 9, 12);
      });
      for (const [x, w, h, paint, marks] of [[116, 30, 92, CORAL, '-0-'], [146, 24, 78, TEAL, '101'], [170, 34, 100, PLUM, '-01-'], [204, 24, 84, SUN, '00'], [228, 28, 94, LINEN, '-1-']] as const) book(a, x, 302, w, h, paint, marks);
      book(a, 262, 302, 28, 88, CORAL, '-0-', -13);
      // On top: a plant and a picture in a frame.
      a.line('M186 128C180 104 166 92 152 92M192 128C192 100 196 84 210 72M198 128C206 112 220 104 234 106', RAMPS.leaf.deep, 5);
      for (const [x, y, size, turn] of [[160, 93, 36, 196], [206, 76, 40, -50], [226, 105, 34, 8], [182, 104, 38, -112], [174, 100, 32, 160], [200, 92, 36, -16]] as const) leaflet(a, x, y, size, turn);
      mass(a, 'M166 124L218 124L212 158C211 164 208 166 203 166L181 166C176 166 173 164 172 158Z', TEAL, 5);
      a.flat(roundRect(161, 118, 62, 14, 6), rod(a, lit(TEAL)));
      mass(a, roundRect(268, 88, 74, 78, 12), SUN, 5);
      a.clip(roundRect(279, 99, 52, 56, 6), () => {
        a.flat('M270 90H340V160H270Z', '#BDE8FF').dot(316, 114, 9, 9, SUN.base);
        a.dot(288, 158, 34, 26, RAMPS.leaf.base).dot(328, 162, 26, 22, RAMPS.leaf.deep);
      });
      // A small ZERO sits next to the books.
      a.tube('M362 224L366 210', 5, 'blue', { gloss: false });
      a.dot(367, 206, 7, 7, GOLD.base);
      for (const x of [340, 366]) a.flat(roundRect(x, 292, 22, 12, 6), rod(a, TEAL));
      a.dot(363, 260, 26, 34, '#212E66');
      a.ring(363, 260, 31, 38, 12, { light: '#93B8FF', base: '#2F7BEE', deep: '#1456A8', shade: '#1E2F86' });
      a.dot(355, 258, 4, 6, '#83F2E4').dot(371, 258, 4, 6, '#83F2E4');
      a.line('M358 270Q363 275 368 270', '#83F2E4', 3);
      // Below: two drawers, and books that lie on each other.
      for (const y of [330, 380]) {
        a.flat(roundRect(116, y + 3, 142, 44, 12), WOOD.shade, 0.6);
        mass(a, roundRect(114, y, 142, 44, 12), CORAL, 4);
        handle(a, 185, y + 9, 13, CORAL.shade);
      }
      for (const [x, y, w, paint] of [[276, 402, 122, PLUM], [284, 378, 106, SUN], [280, 354, 98, TEAL]] as const) {
        a.flat(roundRect(x, y, w, 23, 7), rod(a, paint, 90));
        a.flat(`M${x + 14} ${y}h7v23h-7ZM${x + w - 21} ${y}h7v23h-7Z`, LINEN.base, 0.85);
      }
      mass(a, starlet(326, 336, 21, -96), SUN, 3);
    }),

  sofa: () =>
    draw('reward-sofa', (a) => {
      for (const [x, foot] of [[62, 56], [450, 456]]) leg(a, x, 430, foot, SUN, { w: 34 });
      // Back.
      mass(a, twin(256, [[256, 190], [386, 194], [446, 236], [452, 330], [452, 400, 0], [256, 400]]), far(CORAL, 0.5), 9);
      const back = 'M80 262C78 220 104 206 150 206L222 206C246 206 254 218 254 242L254 352L82 352Z';
      for (const d of [back, mirror(back)]) mass(a, d, CORAL, 11);
      // Seat.
      mass(a, roundRect(64, 384, 384, 64, 18), far(CORAL, 0.45), 8, () => a.flat('M64 396H448V418H64Z', a.linear([[0, CORAL.shade, 0.55], [1, CORAL.shade, 0]])));
      const seat = 'M88 338C90 328 98 324 110 324L240 324C250 324 254 328 254 338L255 384C255 398 248 404 236 404L94 404C82 404 76 398 77 384Z';
      for (const d of [seat, mirror(seat)]) mass(a, d, CORAL, 7, () => a.flat('M60 318H452V404H60Z', a.linear([[0, CORAL.light, 0.75], [0.3, CORAL.light, 0.5], [0.5, CORAL.light, 0]])));
      // Arms.
      const arm = 'M20 314C20 284 36 266 61 266C86 266 102 284 102 314L102 430C102 442 94 450 82 450L40 450C28 450 20 442 20 430Z';
      for (const [d, x] of [[arm, 0], [mirror(arm), 390]] as const) {
        a.flat(move(d, 0, -18), mix(CORAL.base, CORAL.light, 0.5));
        mass(a, d, CORAL, 9, () => a.line(`M${x + 34} 440L${x + 34} 316C${x + 34} 294 ${x + 44} 281 ${x + 61} 281C${x + 78} 281 ${x + 88} 294 ${x + 88} 316L${x + 88} 440`, CORAL.deep, 5, 0.55));
      }
      // A Zero and a One to lean on.
      mass(a, oval(162, 300, 55, 53), SUN, 8, () => a.line(ellipse(160, 298, 26, 28), LINEN.base, 13));
      a.shine(130, 266, 12, 6, -36, 0.75);
      const one = put(bar(-30, -62, 60, 124, 26), 346, 294, 12);
      mass(a, one, TEAL, 7, () => a.line(put('M0 -30L0 28', 345, 293, 12), LINEN.base, 14));
      a.shine(336, 244, 10, 5, -20, 0.75);
    }),

  rug: () =>
    draw('reward-rug', (a) => {
      const [cx, cy, rx, ry] = [256, 356, 216, 104];
      const puff = (turn: number) => {
        const t = rad(turn);
        const [x, y, r] = [cx + (rx + 6) * Math.cos(t), cy + (ry + 6) * Math.sin(t) + 4, 14.5 + 2 * Math.sin(t)];
        a.dot(x, y, r, r * 0.92, SUN.deep).dot(x - 1.4, y - 1.8, r * 0.88, r * 0.8, SUN.base).dot(x - r * 0.3, y - r * 0.36, r * 0.42, r * 0.3, SUN.light, 0.9, -30);
      };
      const spots = Array.from({ length: 36 }, (_, i) => i * 10);
      for (const t of spots.filter((t) => t > 180)) puff(t);
      a.dot(cx, cy + 13, rx, ry, TEAL.deep);
      const ring = (share: number) => ellipse(cx, cy, rx * share, ry * share);
      /** Short loops of wool that run around the rug. */
      const wool = (share: number, color: string, opacity: number) =>
        a.raw(`<path d="${ring(share)}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 13" opacity="${opacity}"/>`);
      mass(a, ring(1), TEAL, 6, () => {
        wool(0.95, TEAL.light, 0.8);
        wool(0.9, TEAL.deep, 0.5);
        a.flat(ring(0.86), LINEN.base);
        wool(0.82, LINEN.deep, 0.8);
        // Zeros and Ones around the middle.
        for (let i = 0; i < 18; i++) {
          const t = rad(i * 20 - 90);
          const [ux, uy] = [Math.cos(t), Math.sin(t)];
          const at = (share: number) => list(cx + rx * share * ux, cy + ry * share * uy);
          if (i % 2) a.line(`M${at(0.665)}L${at(0.765)}`, PLUM.base, 8);
          else a.line(ellipse(cx + rx * 0.715 * ux, cy + ry * 0.715 * uy, 13, 7), CORAL.base, 6.5);
        }
        a.flat(ring(0.57), CORAL.base);
        wool(0.53, CORAL.light, 0.8);
        wool(0.48, CORAL.deep, 0.5);
        a.flat(ring(0.42), LINEN.base);
        wool(0.37, LINEN.deep, 0.8);
        a.flat(ring(0.31), SUN.base);
        wool(0.26, SUN.light, 0.9);
        wool(0.19, SUN.deep, 0.6);
        a.flat(ring(1), a.linear([[0, '#FFFFFF', 0.16], [0.5, '#FFFFFF', 0], [1, PLUM.shade, 0.13]], 40));
      });
      for (const t of spots.filter((t) => t <= 180)) puff(t);
    }),

  'table-games': () =>
    draw('reward-table-games', (a) => {
      const GRASS: Ramp = { light: '#B9EE90', base: '#63C765', deep: '#2F9F5C', shade: '#15694E' };
      // The top is a square that reaches away from us: `u` runs across it, `v` from the front to the back.
      const spot = (u: number, v: number): Pt => {
        const near = 1 / (1 + v * 0.56);
        return [256 + (u - 0.5) * 440 * near, 306 - ((1 - near) / 0.359) * 92];
      };
      const field = (u: number, v: number, w: number, h = w) => `M${[[u, v], [u, v + h], [u + w, v + h], [u + w, v]].map(([x, y]) => list(...spot(x, y))).join('L')}Z`;

      for (const [x, foot] of [[140, 132], [372, 380]] as const) leg(a, x, 250, foot, far(CORAL), { floor: 440, w: 28, wood: far(WOOD) });
      const drawer = roundRect(70, 316, 372, 66, 14);
      mass(a, drawer, WOOD, 6, () => a.flat('M40 300H480V340H40Z', WOOD.shade, 0.3));
      mass(a, roundRect(166, 336, 180, 38, 9), SUN, 4);
      handle(a, 256, 348, 13, SUN.shade);
      for (const [x, foot] of [[70, 58], [442, 454]] as const) leg(a, x, 312, foot, CORAL, { w: 36, share: 0.26 });

      const [[l, front], [r]] = [spot(0, 0), spot(1, 0)];
      const [[bl, back], [br]] = [spot(0, 1), spot(1, 1)];
      const round = `M${list(bl + 12, back)}H${fix(br - 12)}Q${list(br + 2, back, br + 8, back + 12)}L${list(r + 4, front - 8)}Q${list(r + 10, front, r + 8, front + 12)}Q${list(r + 6, front + 26, r - 10, front + 26)}H${fix(l + 10)}Q${list(l - 6, front + 26, l - 8, front + 12)}Q${list(l - 10, front, l - 4, front - 8)}L${list(bl - 8, back + 12)}Q${list(bl - 2, back, bl + 12, back)}Z`;
      mass(a, round, WOOD, 6, () => a.flat(`M0 ${fix(front + 2)}H512V400H0Z`, WOOD.deep, 0.65));
      gleam(a, `M${list(l + 4, front)}H${fix(r - 4)}`, 4, 0.7);
      a.flat(field(0.07, 0.08, 0.86, 0.84), LINEN.base);
      const [size, deep] = [0.86 / 8, 0.84 / 8];
      const squares = Array.from({ length: 64 }, (_, i) => i).filter((i) => (i + Math.floor(i / 8)) % 2);
      a.flat(squares.map((i) => field(0.07 + (i % 8) * size, 0.08 + Math.floor(i / 8) * deep, size, deep)).join(''), a.linear([[0, GRASS.base], [1, GRASS.deep]], 40));

      /** A round piece of wood that lies on the board. */
      const disc = (u: number, v: number, paint: Paint, rx = 27, h = 13) => {
        const [x, y] = spot(u, v);
        const p = rampFor(paint);
        const ry = rx * 0.4;
        a.dot(x + 8, y + 5, rx * 1.05, ry * 1.05, GRASS.shade, 0.35);
        a.flat(wall(x, y - h, y, rx, ry), rod(a, paint));
        a.dot(x, y - h, rx, ry, mix(p.base, p.light, 0.55)).dot(x, y - h, rx * 0.62, ry * 0.6, p.deep, 0.6).dot(x, y - h + 1.4, rx * 0.58, ry * 0.52, p.base);
      };
      disc(0.29, 0.86, 'snow', 21, 10);
      disc(0.55, 0.8, CORAL, 21, 10);
      disc(0.55, 0.36, 'snow', 25, 12);

      // Zero and One play against each other.
      const [zx, zy] = spot(0.23, 0.36);
      disc(0.23, 0.36, CORAL, 46, 18);
      a.flat(wall(zx, zy - 30, zy - 16, 30, 11), rod(a, CORAL)).dot(zx, zy - 30, 30, 11, CORAL.light);
      a.ring(zx, zy - 92, 47, 62, 27, CORAL);
      const [ox, oy] = spot(0.8, 0.44);
      disc(0.8, 0.44, SUN, 42, 17);
      mass(a, `M${ox - 28} ${oy - 18}C${ox - 14} ${oy - 34} ${ox - 15} ${oy - 70} ${ox - 18} ${oy - 104}H${ox + 18}C${ox + 15} ${oy - 70} ${ox + 14} ${oy - 34} ${ox + 28} ${oy - 18}Q${ox} ${oy - 8} ${ox - 28} ${oy - 18}Z`, SUN, 7);
      a.shine(ox - 8, oy - 66, 4, 20, 3, 0.75);
      const crown = `M${ox - 24} ${oy - 110}L${ox - 36} ${oy - 144}Q${ox - 37} ${oy - 151} ${ox - 30} ${oy - 148}L${ox - 14} ${oy - 134}L${ox - 4} ${oy - 160}Q${ox} ${oy - 166} ${ox + 4} ${oy - 160}L${ox + 14} ${oy - 134}L${ox + 30} ${oy - 148}Q${ox + 37} ${oy - 151} ${ox + 36} ${oy - 144}L${ox + 24} ${oy - 110}Z`;
      mass(a, crown, GOLD, 5);
      a.flat(roundRect(ox - 27, oy - 117, 54, 16, 8), rod(a, CORAL));
      for (const [dx, dy] of [[-36, -150], [0, -166], [36, -150]] as const) a.ball(ox + dx, oy + dy, 7, 7, 'coral');
      disc(0.42, 0.1, SUN, 29, 13);
      disc(0.42, 0.1, SUN, 29, 26);
    }),

  'lamp-moon': () =>
    draw('reward-lamp-moon', (a) => {
      const pale: Ramp = { light: '#FFFBE4', base: '#FFE48F', deep: '#F8B848', shade: SUN.shade };
      a.dot(252, 208, 206, 206, a.radial([[0, '#FFD777', 0.62], [0.5, '#FFCF6E', 0.46], [0.8, '#FFC665', 0.2], [1, '#FFC060', 0]]));
      // Three legs and the hub.
      leg(a, 256, 388, 258, far(PLUM), { floor: 462, w: 26, wood: far(WOOD) });
      leg(a, 240, 388, 172, PLUM, { w: 30, share: 0.36 });
      leg(a, 272, 388, 340, PLUM, { w: 30, share: 0.36 });
      mass(a, roundRect(212, 364, 88, 36, 18), PLUM, 6);
      a.shine(238, 374, 12, 3.6, 0, 0.6);
      // The star that switches the lamp on.
      a.line('M258 60V170', GOLD.deep, 5);
      const moon = crescent([246, 206, 168], [318, 184, 137], 13);
      mass(a, moon, pale, 11, () => {
        for (const [x, y, r] of [[118, 162, 12], [148, 112, 18], [200, 74, 11], [174, 322, 10], [224, 338, 17], [284, 346, 11]] as const) {
          a.dot(x + 2, y + 2.6, r, r, '#FFFFFF', 0.8);
          a.dot(x, y, r, r, '#F3BC52', 0.75);
        }
      });
      a.shine(104, 146, 8, 26, 26, 0.8);
      a.shine(94, 190, 5.5, 9, 8, 0.7);
      // It is asleep.
      a.group('translate(137 240) rotate(-13)', () => {
        a.line('M-39 -4Q-27 11 -15 -4M15 -4Q27 11 39 -4', INK, 7);
        a.line('M-11 18Q0 31 11 18', INK, 6);
        a.dot(-41, 17, 12, 8.5, '#FF6B6B', 0.45).dot(41, 17, 12, 8.5, '#FF6B6B', 0.45);
      });
      a.dot(258, 200, 62, 62, glow(a, '#FFF3B0', 0.95));
      mass(a, starlet(258, 200, 38), SUN, 5);
      a.shine(247, 185, 7, 4, -34, 0.85);
    }),

  beanbag: () =>
    draw('reward-beanbag', (a) => {
      a.ring(258, 92, 31, 29, 14, CORAL);
      const back = 'M256 96C300 96 334 118 354 158C370 190 384 222 414 254C452 294 478 338 478 390C478 452 444 484 380 484L132 484C68 484 34 452 34 390C34 338 60 294 98 254C128 222 142 190 158 158C178 118 212 96 256 96Z';
      const seat = 'M256 322C318 306 404 316 442 356C474 390 474 446 436 468C408 484 356 484 256 484C156 484 104 484 76 468C38 446 38 390 70 356C108 316 194 306 256 322Z';
      const thread = (d: string) => a.raw(`<path d="${d}" fill="none" stroke="#FFF3C4" stroke-width="4" stroke-linecap="round" stroke-dasharray="9 10" opacity=".95"/>`);
      const pale: Ramp = { light: '#FFF8DC', base: '#FFE59A', deep: '#F6BC4E', shade: SUN.shade };
      mass(a, back, SUN, 15, () => {
        // The panel in the middle is a paler cloth.
        coat(a, back, 'M226 90C196 170 178 240 172 330H340C334 240 316 170 286 90Z', pale, 15);
        a.dot(256, 326, 236, 66, a.radial([[0, SUN.shade, 0.72], [0.55, SUN.shade, 0.38], [1, SUN.shade, 0]]));
        thread('M210 112C182 186 164 250 158 322');
        thread('M302 112C330 186 348 250 354 322');
      });
      a.line('M66 336C82 316 104 304 130 300M446 336C430 316 408 304 382 300M88 288C100 276 114 268 130 264M424 288C412 276 398 268 382 264', SUN.deep, 7, 0.75);
      mass(a, seat, SUN, 14, () => {
        coat(a, seat, 'M170 300C158 360 158 430 172 490H340C354 430 354 360 342 300Z', pale, 14);
        a.line('M96 372C130 340 190 336 232 342', '#FFFFFF', 13, 0.45).line('M254 345L262 346', '#FFFFFF', 13, 0.45);
        thread('M154 326C142 380 142 434 154 484');
        thread('M358 326C370 380 370 434 358 484');
      });
      mass(a, 'M212 116C222 94 290 94 300 116C304 138 208 138 212 116Z', CORAL, 5);
      a.shine(182, 178, 11, 28, 27, 0.75);
      a.shine(162, 220, 6, 10, 24, 0.65);
      // A label with a Zero and a One.
      mass(a, roundRect(222, 398, 68, 44, 11), LINEN, 3);
      a.line(ellipse(244, 420, 9, 11), PLUM.base, 6).line('M272 409V431', PLUM.base, 7);
    }),

  'tent-play': () =>
    draw('reward-tent-play', (a) => {
      // Poles, the far ones first. They cross where the cloth is tied together.
      for (const x of [238, 276]) a.tube(`M${x} 32L256 116`, 15, far(WOOD), { gloss: false });
      mass(a, facet([[217, 20, 2], [217, 72, 2], [160, 46, 9]]), PLUM, 4);
      for (const x of [214, 300]) a.tube(`M${x} 26L256 116`, 17, WOOD);
      const cloth = 'M256 92C264 92 271 97 275 105L472 456C480 471 473 484 456 484L56 484C39 484 32 471 40 456L237 105C241 97 248 92 256 92Z';
      mass(a, cloth, { ...LINEN, light: '#FFF9EC', base: '#FFEFD2', deep: '#EBCB9E' }, 11, () => {
        // Broad stripes in the cloth.
        coat(a, cloth, 'M247 90L150 500H0V90ZM265 90L362 500H512V90Z', { light: '#FFF0B4', base: '#FFD66B', deep: '#F0A83A', shade: SUN.shade }, 11);
        a.flat('M256 80L500 500L390 500Z', a.linear([[0, SUN.shade, 0], [1, SUN.shade, 0.22]], 0));
        // A border of Zeros and Ones.
        a.flat('M20 424H492V500H20Z', a.linear([[0, TEAL.base], [0.7, TEAL.base], [1, TEAL.deep]], 0)).flat('M20 416H492V424H20Z', SUN.base);
        for (const [x, one] of [[66, 0], [96, 1], [126, 0], [156, 1], [356, 1], [386, 0], [416, 1], [446, 0]] as const)
          a.line(one ? `M${x} 444V464` : ellipse(x, 454, 9, 10), LINEN.base, 7);
      });
      // The way in, with a warm light inside.
      const door = 'M256 168C276 236 306 292 346 338L352 484L160 484L166 338C206 292 236 236 256 168Z';
      a.clip(door, () => {
        a.flat(door, a.radial([[0, '#FFE39A'], [0.22, '#FFB987'], [0.5, '#C765B4'], [0.78, '#6D3DBE'], [1, '#43248F']], 0.5, 0.56, 0.62));
        a.line('M196 292Q256 344 316 292', '#43248F', 4);
        for (const [x, y] of [[208, 304], [232, 317], [256, 321], [280, 317], [304, 304]] as const) a.dot(x, y + 3, 14, 14, glow(a, '#FFF1A8', 0.9)).dot(x, y + 3, 6, 6.5, '#FFF6C8');
        mass(a, ellipse(218, 442, 42, 42), CORAL, 6);
        a.line(ellipse(217, 441, 19, 21), LINEN.base, 9);
        mass(a, roundRect(258, 412, 84, 70, 24), SUN, 6);
        a.flat('M150 470H362V490H150Z', TEAL.base).flat('M150 470H362V475H150Z', TEAL.light);
      });
      // Curtains, held by golden rings.
      const drape = 'M256 160C252 238 230 306 184 350C194 390 202 436 204 484L128 484C128 436 138 392 154 350C184 292 226 232 256 160Z';
      for (const d of [drape, mirror(drape)]) mass(a, d, CORAL, 6);
      a.line('M170 366C166 400 160 440 158 476M178 366C182 400 184 440 184 476M342 366C346 400 352 440 354 476M334 366C330 400 328 440 328 476', CORAL.deep, 5, 0.6);
      for (const x of [169, 343]) {
        a.line(arc(x, 348, 17, 8, 180, 360), GOLD.shade, 9);
        a.tube(arc(x, 348, 17, 9, -8, 188), 9, GOLD);
      }
      // The cord around the poles, and a sign with a keyhole: a Zero and a One.
      mass(a, roundRect(232, 92, 48, 22, 11), CORAL, 4);
      a.line('M398 332L414 372', WOOD.shade, 4);
      mass(a, ellipse(418, 384, 27, 28), SUN, 5);
      a.dot(417, 377, 7.5, 7.5, INK).line('M417 380V394', INK, 7);
    }),

  swing: () =>
    draw('reward-swing', (a) => {
      for (const flip of [1, -1]) {
        const x = (v: number) => 256 + (v - 256) * flip;
        leg(a, x(98), 66, x(124), far(TEAL), { floor: 438, w: 28, wood: far(WOOD), share: 0.2 });
        a.line(`M${x(66)} 262L${x(112)} 250`, WOOD.shade, 16);
        a.line(`M${x(66)} 260L${x(112)} 248`, WOOD.deep, 12);
        leg(a, x(82), 66, x(40), TEAL, { w: 36, share: 0.2 });
      }
      mass(a, roundRect(40, 38, 432, 40, 20), WOOD, 8, () => {
        for (const x of [40, 444]) a.flat(`M${x} 30h28v56h-28Z`, TEAL.base).flat(`M${x} 66h28v20h-28Z`, TEAL.deep);
      });
      a.line(`${ellipse(208, 60, 6, 6)}M232 54V66${ellipse(256, 60, 6, 6)}M280 54V66${ellipse(304, 60, 6, 6)}`, WOOD.deep, 5, 0.8);
      gleam(a, 'M84 48H166M182 48H186', 5);
      // The seat, seen a little from above.
      a.flat(facet([[158, 360, 10], [354, 360, 10], [384, 392, 8], [128, 392, 8]]), a.linear([[0, CORAL.base], [1, mix(CORAL.base, CORAL.light, 0.55)]]));
      // Ropes on golden rings.
      for (const x of [172, 340]) {
        a.dot(x, 376, 13, 5, CORAL.deep);
        a.tube(ellipse(x, 90, 14, 16), 8, GOLD);
        a.tube(`M${x} 108V374`, 14, { ...LINEN, base: '#FFEFD2', deep: LINEN.shade }, { gloss: false });
        a.line(Array.from({ length: 15 }, (_, i) => `M${x - 5} ${122 + i * 17.4}l9 -8`).join(''), WOOD.deep, 3.6, 0.85);
        a.line(`M${x} 74V80`, GOLD.deep, 13);
      }
      mass(a, roundRect(122, 384, 268, 30, 15), CORAL, 6);
      gleam(a, 'M144 392H236M252 392H256', 5);
      for (const x of [172, 340]) mass(a, ellipse(x, 422, 13, 13), SUN, 3);
    }),

  /* ================================= plants ================================== */

  'plant-cactus': () =>
    draw('reward-plant-cactus', (a) => {
      const skin: Ramp = { light: '#B9EE94', base: '#56C264', deep: '#2B9A5E', shade: '#1B7256' };
      const ribs = (d: string) => a.line(d, skin.deep, 6, 0.5);
      const spines = (spots: Pt[]) => a.line(spots.map(([x, y]) => `M${x - 6} ${y - 5}L${x} ${y}L${x + 6} ${y - 5}`).join(''), '#F2FFD9', 3.6, 0.95);
      // Arms, then the trunk.
      const left = limb([[196, 262, 25], [146, 262, 26], [118, 232, 27], [114, 184, 26]]);
      mass(a, left, skin, 8, () => {
        ribs('M196 262C150 262 116 258 116 170');
        spines([[108, 196], [118, 230], [146, 256]]);
      });
      const right = limb([[312, 226, 23], [360, 226, 24], [388, 196, 25], [392, 146, 24]]);
      mass(a, right, skin, 8, () => {
        ribs('M312 228C362 228 394 218 392 130');
        spines([[392, 158], [386, 196], [356, 222]]);
      });
      const trunk = bar(188, 78, 136, 300, 68);
      mass(a, trunk, skin, 13, () => {
        ribs('M222 370C210 270 212 160 232 90M256 370V84M290 370C302 270 300 160 280 90');
        spines([[238, 132], [274, 158], [208, 176], [240, 206], [306, 196], [274, 236], [212, 256], [242, 286], [304, 270], [274, 312]]);
      });
      a.shine(214, 142, 9, 26, 12, 0.6);
      // A flower on top.
      for (let i = 0; i < 7; i++) {
        const turn = -170 + i * 26.7;
        mass(a, put('M0 0C10 -22 38 -26 54 -10C60 -4 60 4 54 10C38 26 10 22 0 0Z', 256, 88, turn), 'pink', 4);
      }
      mass(a, ellipse(256, 86, 19, 15), SUN, 3);
      // The pot is a sleepy little fellow.
      const pot = 'M132 372L380 372L362 454C358 474 346 484 326 484L186 484C166 484 154 474 150 454Z';
      a.dot(256, 366, 118, 18, '#8A5A44');
      mass(a, pot, CORAL, 12, () => {
        a.flat('M120 372H392V400H120Z', a.linear([[0, CORAL.shade, 0.5], [1, CORAL.shade, 0]]));
      });
      mass(a, roundRect(116, 346, 280, 44, 18), CORAL, 7);
      gleam(a, 'M138 358H212M228 358H232', 6);
      a.line('M200 428Q214 444 228 428M284 428Q298 444 312 428', INK, 8);
      a.line('M244 442Q256 454 268 442', INK, 7);
      a.dot(190, 448, 15, 10, '#FFFFFF', 0.32).dot(322, 448, 15, 10, '#FFFFFF', 0.32);
    }),

  'plant-sunflower': () =>
    draw('reward-plant-sunflower', (a) => {
      const petal: Ramp = { light: '#FFE48A', base: '#FFC629', deep: '#F29A1C', shade: '#C9620F' };
      // Stem and leaves.
      a.tube('M262 400C268 340 252 290 256 220', 20, 'leaf');
      const leaf = 'M0 0C16 -44 74 -58 128 -10C84 40 26 38 0 0Z';
      for (const [x, y, turn, flip] of [[262, 344, -24, 1], [258, 376, 22, -1]] as const) {
        const at = (d: string) => put(d, x, y, turn, 1, flip);
        mass(a, at(leaf), 'leaf', 6, () => {
          a.line(at('M4 0C40 -6 80 -12 120 -10'), RAMPS.leaf.deep, 5, 0.75);
          a.line(at('M34 -5Q46 -20 62 -28M62 -9Q74 -22 88 -28M34 -5Q48 6 62 14M62 -9Q76 0 88 4'), RAMPS.leaf.deep, 3.4, 0.5);
        });
      }
      // Two rings of petals.
      const ring = (start: number) => Array.from({ length: 14 }, (_, i) => start + (i * 360) / 14);
      petals(a, 256, 156, 30, 130, 27, ring(0), far(petal, 0.6));
      petals(a, 256, 156, 30, 121, 27, ring(12.9), petal);
      // The heart, with its seeds in a spiral.
      const seed: Ramp = { light: '#B9774C', base: '#8A4F33', deep: '#653529', shade: '#472722' };
      mass(a, ellipse(256, 156, 62, 62), seed, 8, () => {
        let [dark, pale] = ['', ''];
        for (let i = 1; i < 70; i++) {
          const [reach, t] = [Math.sqrt(i / 70) * 58, i * 2.39996];
          const spot = `M${list(256 + Math.cos(t) * reach, 156 + Math.sin(t) * reach)}h.1`;
          if (reach > 38) pale += spot;
          else dark += spot;
        }
        a.line(dark, seed.shade, 6, 0.75).line(pale, '#F0A63E', 6, 0.8);
      });
      // Pot.
      a.dot(256, 392, 88, 14, '#6B4434');
      mass(a, 'M160 396L352 396L338 462C335 477 326 484 312 484L200 484C186 484 177 477 174 462Z', PLUM, 10, () => {
        a.flat('M150 396H362V420H150Z', a.linear([[0, PLUM.shade, 0.55], [1, PLUM.shade, 0]]));
        for (const [x, one] of [[196, 0], [226, 1], [256, 0], [286, 1], [316, 0]] as const) a.line(one ? `M${x} 436V460` : ellipse(x, 448, 9, 11), LINEN.base, 7);
      });
      mass(a, roundRect(144, 370, 224, 40, 16), PLUM, 6);
      gleam(a, 'M164 381H226M242 381H246', 5.5);
    }),

  'plant-monstera': () =>
    draw('reward-plant-monstera', (a) => {
      const { leaf, forest } = RAMPS;
      /** Half of a leaf with its deep cuts. */
      const half = 'M0 0C-7 -12 -17 -28 -9 -41C-2 -52 14 -55 26 -51C30 -40 32 -29 35 -19C38 -30 40 -40 45 -49C52 -48 58 -45 63 -40C61 -31 60 -22 60 -14C65 -20 69 -28 74 -33C80 -28 85 -22 88 -16C85 -12 83 -9 82 -5C87 -8 90 -9 93 -10C97 -7 100 -3 103 0Z';
      const other = half.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${x} ${-Number(y)}`);
      const blade = (x: number, y: number, size: number, turn: number, paint: Ramp) => {
        const at = (d: string) => put(d, x, y, turn, size / 100);
        // One half looks up to the light, the other one lies in the shade.
        const sunny = Math.cos(rad(turn)) * 1.15 > Math.sin(rad(turn));
        a.flat(at(sunny ? half : other), a.linear([[0, mix(paint.base, paint.light, 0.85)], [1, paint.base]], 50));
        a.flat(at(sunny ? other : half), a.linear([[0, mix(paint.base, paint.deep, 0.4)], [1, mix(paint.base, paint.deep, 0.95)]], 50));
        a.line(at('M4 0L16 -34M24 0L46 -34M50 0L74 -20M4 0L16 34M24 0L46 34M50 0L74 20'), paint.deep, size * 0.026, 0.55);
        a.line(at('M-2 0L93 0'), mix(paint.base, paint.light, 0.8), size * 0.042);
        // The windows of the monstera.
        a.line(at('M25 -16L31 -9M48 -14L53 -8M25 16L31 9M48 14L53 8'), paint.shade, size * 0.062, 0.85);
      };
      for (const d of ['M250 384C244 300 214 250 192 220', 'M262 384C272 300 296 240 316 208', 'M256 384C262 310 256 250 250 190', 'M244 384C232 330 210 300 176 288', 'M270 384C284 330 306 300 338 286']) a.tube(d, 13, forest, { gloss: false });
      blade(250, 186, 152, -92, forest);
      blade(196, 216, 144, -156, leaf);
      blade(314, 206, 148, -32, leaf);
      blade(182, 292, 132, 168, forest);
      blade(334, 290, 132, 14, forest);
      // The stand: a wooden Zero on three legs. It carries the pot.
      leg(a, 256, 430, 256, far(CORAL), { floor: 466, w: 24, wood: far(WOOD) });
      for (const side of [-1, 1]) leg(a, 256 + side * 84, 424, 256 + side * 96, CORAL, { w: 28 });
      const pot = 'M160 366L352 366L340 436C337 452 328 458 314 458L198 458C184 458 175 452 172 436Z';
      a.dot(256, 362, 90, 14, '#6B4434');
      mass(a, pot, SUN, 10, () => {
        a.flat('M150 366H362V388H150Z', a.linear([[0, SUN.shade, 0.5], [1, SUN.shade, 0]]));
        a.line(ellipse(256, 409, 13, 15), LINEN.base, 8);
        a.line('M216 396V422M296 396V422', LINEN.base, 8);
      });
      mass(a, roundRect(146, 344, 220, 38, 16), SUN, 6);
      gleam(a, 'M166 354H224M240 354H244', 5.5);
      mass(a, roundRect(150, 436, 212, 20, 10), WOOD, 4);
      blade(252, 254, 122, 82, leaf);
    }),

  'tree-bonsai': () =>
    draw('reward-tree-bonsai', (a) => {
      const bark: Ramp = { light: '#DDA878', base: '#AD7049', deep: '#7F4A33', shade: '#57312B' };
      /** A cloud of leaves: bumps above, nearly flat below. */
      const pad = (x: number, y: number, w: number, h: number, paint: Ramp) => {
        const n = Math.max(4, Math.round(w / 40));
        const at = (k: number): Pt => [x - (w / 2) * Math.cos((Math.PI * k) / n), y - h * Math.sin((Math.PI * k) / n) * 0.86];
        let d = `M${list(x - w / 2, y)}`;
        for (let i = 1; i <= n; i++) {
          const [[px, py], [qx, qy]] = [at(i - 1), at(i)];
          const r = fix(Math.hypot(qx - px, qy - py) * 0.58);
          d += `A${r} ${r} 0 0 1 ${list(qx, qy)}`;
        }
        d += `C${list(x + w * 0.54, y + h * 0.3, x + w * 0.32, y + h * 0.32, x + w * 0.14, y + h * 0.24)}C${list(x, y + h * 0.36, x - w * 0.18, y + h * 0.36, x - w * 0.26, y + h * 0.24)}C${list(x - w * 0.42, y + h * 0.32, x - w * 0.56, y + h * 0.26, x - w / 2, y)}Z`;
        mass(a, d, paint, 9, () => {
          // Tufts that catch the light.
          const tufts = [[-0.24, -0.3], [0.04, -0.46], [0.3, -0.2], [-0.06, -0.06], [0.2, 0.08], [-0.34, 0.02]].map(([u, v]) => `M${list(x + u * w - 11, y + v * h + 5)}q11 -13 22 0`);
          a.line(tufts.join(''), paint.light, 5, 0.6);
        });
      };
      const { leaf, forest } = RAMPS;
      pad(306, 178, 150, 66, forest);
      // Branches and the bent trunk.
      mass(a, limb([[236, 312, 14], [188, 300, 13], [140, 268, 9]]), bark, 5);
      mass(a, limb([[268, 262, 14], [326, 268, 12], [384, 238, 8]]), bark, 5);
      const trunk = 'M178 412C200 402 214 388 214 366C214 344 200 332 204 306C208 280 238 266 252 246C264 228 262 200 244 168L276 160C300 196 306 232 290 262C276 288 254 298 252 316C250 334 268 342 272 366C274 388 296 402 322 412Z';
      mass(a, trunk, bark, 9, () => {
        a.line('M232 404C240 380 236 356 226 338C220 322 228 304 244 290M262 252C274 230 274 204 262 180M256 400C260 380 256 362 250 348', bark.shade, 5, 0.45);
        a.line('M222 380C226 360 214 346 212 330M250 268C258 256 264 244 264 230', bark.light, 5, 0.6);
      });
      pad(128, 262, 168, 78, leaf);
      pad(394, 236, 172, 78, leaf);
      pad(246, 142, 240, 106, leaf);
      // Pink blossoms, each made of five dots.
      const flowers = [[178, 104], [258, 72], [322, 128], [96, 236], [164, 254], [360, 206], [432, 226], [226, 146]] as const;
      a.line(flowers.flatMap(([x, y]) => [0, 72, 144, 216, 288].map((t) => `M${list(x + 7.5 * Math.sin(rad(t)), y - 7.5 * Math.cos(rad(t)))}h.1`)).join(''), '#FFB3D1', 11);
      a.line(flowers.map(([x, y]) => `M${x} ${y}h.1`).join(''), SUN.base, 7);
      // Moss, stones and the glazed tray.
      mass(a, 'M92 418C120 388 196 384 226 396C262 380 300 382 326 394C366 386 404 396 420 418Z', { ...leaf, light: '#CDEB8C', base: '#86C95A' }, 6);
      mass(a, outline([[350, 402], [362, 380], [386, 374], [404, 386], [410, 406], [380, 412]]), STEEL, 5);
      mass(a, outline([[322, 408], [330, 394], [346, 394], [354, 408], [338, 412]]), STEEL, 4);
      for (const x of [122, 342]) mass(a, roundRect(x, 456, 48, 28, 11), far(TEAL), 4);
      mass(a, 'M88 418L424 418L406 458C402 468 394 472 384 472L128 472C118 472 110 468 106 458Z', TEAL, 9, () => {
        a.flat('M80 420H432V440H80Z', a.linear([[0, TEAL.shade, 0.5], [1, TEAL.shade, 0]]));
      });
      mass(a, roundRect(70, 402, 372, 32, 16), TEAL, 6);
      gleam(a, 'M92 411H186M202 411H206', 5.5);
    }),

  /* ================================== pets =================================== */

  'pet-cat': () =>
    draw('reward-pet-cat', (a) => {
      const fur: Ramp = { light: '#EDF0FD', base: '#B3BBDF', deep: '#8890C1', shade: '#5F679C' };
      const pale = LINEN;
      // Cushion.
      const cushion = 'M256 376C330 376 404 378 452 384C484 388 496 408 496 432C496 460 484 480 452 482C404 486 108 486 60 482C28 480 16 460 16 432C16 408 28 388 60 384C108 378 182 376 256 376Z';
      mass(a, cushion, CORAL, 12, () => {
        a.flat('M0 370H512V432C440 446 72 446 0 432Z', CORAL.light, 0.35);
        a.line('M14 432C90 448 422 448 498 432', SUN.base, 8);
      });
      for (const x of [25, 487]) a.ball(x, 432, 17, 17, SUN, { shade: 0.13, gloss: false });
      // Body like a loaf of bread.
      const body = outline([[150, 250], [220, 204], [320, 184], [408, 222], [456, 304], [456, 380], [420, 414], [300, 420], [170, 418], [112, 404], [104, 340]]);
      mass(a, body, fur, 14, () => {
        a.line('M330 176C336 206 334 232 324 252M378 196C382 224 378 250 366 270M424 232C424 260 416 284 402 300', fur.deep, 15, 0.6);
        cast(a, 'M70 210C70 150 120 110 188 110C256 110 306 150 306 210C306 270 256 306 188 306C120 306 70 270 70 210Z', fur.shade, 10, 20, 0.22);
        coat(a, body, 'M96 290C120 330 240 334 262 290C282 330 286 384 262 430L96 430Z', pale, 14);
      });
      const tail = limb([[448, 322, 14], [474, 364, 24], [444, 408, 26], [366, 424, 23], [290, 412, 15]]);
      mass(a, tail, fur, 8, () => {
        a.line('M452 372L504 352M436 386L464 440M392 394L398 452', fur.deep, 13, 0.6);
        coat(a, tail, 'M250 370H336Q316 410 338 450H250Z', pale, 8);
      });
      for (const x of [118, 190]) {
        mass(a, roundRect(x, 380, 68, 42, 21), pale, 5);
        toes(a, x + 34, 402, 20, pale.shade);
      }
      a.tube('M106 284C130 330 246 330 270 284', 19, TEAL);
      a.tube(ellipse(190, 334, 13, 14), 8, GOLD);
      // Head.
      a.group('translate(188 206)', () => {
        const ear = 'M-108 -22C-122 -84 -114 -132 -94 -138C-72 -142 -34 -102 -20 -72Z';
        const inner = 'M-92 -42C-98 -80 -94 -104 -86 -108C-74 -110 -56 -88 -46 -72Z';
        for (const m of [(d: string) => d, (d: string) => mirror(d, 0)]) mass(a, m(ear), fur, 7, () => a.flat(m(inner), '#FF9FC0'));
        const head = ellipse(0, 0, 122, 102);
        mass(a, head, fur, 12, () => {
          coat(a, head, ellipse(0, 62, 68, 50), pale, 12);
          for (const [x, turn] of [[-28, -9], [0, 0], [28, 9]] as const) a.dot(x, -88, 9, 29, fur.deep, 0.75, turn);
          a.line('M-130 -12C-116 -14 -108 -12 -100 -8M-130 10C-118 8 -110 10 -104 13M130 -12C116 -14 108 -12 100 -8M130 10C118 8 110 10 104 13', fur.deep, 7.5, 0.6);
          for (const x of [-84, 84]) a.dot(x, 40, 19, 13, '#FF86A0', 0.62);
        });
        a.shine(-74, -52, 26, 12, -38, 0.75);
        a.eyes(0, 2, 112, 16.5);
        a.line('M0 44C-2 60 -17 62 -24 53M0 44C2 60 17 62 24 53', INK, 5.5);
        a.flat('M-14 29Q0 22 14 29Q12 41 0 46Q-12 41 -14 29Z', '#E0455A');
      });
    }),

  'pet-dog': () =>
    draw('reward-pet-dog', (a) => {
      const fur: Ramp = { light: '#FFEBC4', base: '#F2BE78', deep: '#CE8D49', shade: '#955C34' };
      const brown: Ramp = { light: '#DDA06A', base: '#B4703F', deep: '#8A4E31', shade: '#623527' };
      const pale = LINEN;
      // Biscuit wants to play: chest down, tail up.
      const tail = limb([[404, 194, 20], [448, 150, 21], [462, 96, 18], [440, 48, 10]]);
      mass(a, tail, fur, 7, () => coat(a, tail, 'M400 0H512V96Q470 62 420 82Z', pale, 7));
      mass(a, limb([[336, 300, 36], [322, 384, 24], [330, 454, 24]]), far(fur), 7);
      const near = limb([[230, 410, 36], [204, 446, 27], [172, 460, 24]]);
      const body = outline([[396, 158], [446, 206], [452, 292], [424, 356], [422, 414], [436, 455], [416, 475], [356, 475], [342, 456], [360, 424], [350, 380], [306, 404], [260, 452], [180, 462], [120, 410], [120, 330], [180, 250], [290, 180]]);
      const reach = limb([[150, 410, 30], [96, 446, 25], [50, 460, 24]]);
      mass(a, reach, far(fur, 0.4), 6, () => coat(a, reach, 'M0 400H62Q50 440 72 500H0Z', far(pale, 0.35), 6));
      mass(a, body, fur, 13, () => {
        cast(a, ellipse(176, 262, 112, 100), fur.shade, 14, 26, 0.2);
        coat(a, body, 'M90 330C116 378 196 392 238 362C244 392 238 440 218 480L90 480Z', pale, 13);
        a.line('M352 262C326 290 326 340 350 378', fur.deep, 7, 0.55);
        coat(a, body, 'M330 442Q386 462 450 438V500H330Z', pale, 13);
      });
      toes(a, 372, 460, 20, pale.shade);
      a.tube('M96 326C116 384 232 396 268 326', 22, CORAL);
      // The ball lies between the front paws.
      const ball = ellipse(98, 436, 47, 47);
      mass(a, ball, TEAL, 7, () => {
        a.line('M40 456C70 424 120 412 160 424', LINEN.base, 15);
        a.line('M76 384C92 404 128 414 150 408', SUN.base, 9);
      });
      a.shine(80, 412, 11, 6, -36, 0.8);
      mass(a, near, fur, 7);
      mass(a, roundRect(140, 436, 74, 48, 24), pale, 6);
      toes(a, 170, 464, 20, pale.shade);
      a.group('translate(178 262) rotate(-7)', () => {
        const head = 'M0 -98C60 -98 104 -64 106 -4C108 54 62 92 0 92C-62 92 -108 54 -106 -4C-104 -64 -60 -98 0 -98Z';
        mass(a, head, fur, 11, () => {
          coat(a, head, 'M-14 -110C-8 -62 -24 -26 -54 12C-84 54 -54 110 0 110C54 110 84 54 54 12C24 -26 8 -62 14 -110Z', pale, 11);
          a.cheeks(0, 30, 158, 20, 0.42);
        });
        const ear = 'M-54 -84C-96 -100 -136 -66 -146 -14C-152 30 -134 60 -112 58C-88 54 -84 10 -72 -24C-64 -46 -44 -64 -54 -84Z';
        mass(a, put(ear, 0, 0, 14), brown, 8);
        mass(a, mirror(ear, 0), brown, 8);
        a.eyes(0, -2, 106, 16.5);
        a.clip('M-30 48C-14 60 14 60 30 48C30 84 14 98 0 98C-14 98 -30 84 -30 48Z', () => {
          a.flat('M-40 40H40V110H-40Z', '#8E1F4C').dot(0, 90, 20, 22, '#FF8FA3');
        });
        a.line('M0 34C-2 58 -26 60 -36 46M0 34C2 58 26 60 36 46', INK, 6);
        mass(a, 'M-23 14C-20 3 20 3 23 14C27 28 11 39 0 39C-11 39 -27 28 -23 14Z', 'ink', 4);
        a.shine(-8, 14, 7, 3.4, -10, 0.85);
      });
    }),

  'pet-turtle': () =>
    draw('reward-pet-turtle', (a) => {
      const skin: Ramp = { light: '#D9F29E', base: '#8ACB5C', deep: '#4FA24F', shade: '#2F7748' };
      const shell: Ramp = { light: '#D99A68', base: '#A8643C', deep: '#7F4634', shade: '#57312B' };
      const plate: Ramp = { light: '#FFD79A', base: '#E99F50', deep: '#BC6E38', shade: '#874A35' };
      // Skateboard: far wheels, deck, near wheels.
      const wheel = (x: number, y: number, r: number, paint: Ramp) => {
        a.dot(x, y, r, r, paint.deep).dot(x - 1.5, y - 2, r * 0.88, r * 0.88, paint.base);
        a.line(ellipse(x, y, r * 0.5, r * 0.5), LINEN.base, r * 0.24).dot(x, y, r * 0.18, r * 0.18, NIGHT.base);
      };
      for (const x of [140, 394]) wheel(x, 452, 24, far(SUN));
      // Tail and far legs.
      mass(a, plume([110, 322], [44, 344], 34), skin, 5);
      for (const x of [150, 292]) mass(a, limb([[x + 20, 320, 30], [x + 26, 360, 26], [x + 28, 392, 26]]), far(skin), 6);
      mass(a, limb([[330, 316, 40], [386, 282, 36], [404, 226, 34]]), skin, 8);
      mass(a, roundRect(96, 318, 270, 50, 25), 'sand', 7);
      const dome = 'M74 326C70 224 138 150 226 150C314 150 382 224 378 326C378 340 368 344 356 344L96 344C84 344 74 340 74 326Z';
      mass(a, dome, shell, 13, () => {
        const plates = [
          [[182, 186], [226, 170], [270, 186], [276, 236], [226, 256], [176, 236]],
          [[120, 214], [168, 194], [162, 244], [142, 272], [96, 258]],
          [[332, 214], [284, 194], [290, 244], [310, 272], [356, 258]],
          [[172, 252], [220, 272], [220, 322], [158, 322], [152, 282]],
          [[280, 252], [232, 272], [232, 322], [294, 322], [300, 282]],
          [[92, 274], [142, 286], [146, 322], [80, 322]],
          [[360, 274], [310, 286], [306, 322], [372, 322]],
        ].map((corners) => facet(corners.map(([x, y]) => [x, y, 13]))).join('');
        coat(a, dome, plates, plate, 13);
      });
      a.shine(150, 200, 24, 10, -38, 0.6);
      mass(a, roundRect(60, 316, 332, 32, 16), shell, 5);
      // Deck.
      const deck = 'M34 386C52 386 62 396 78 400L434 400C450 396 460 386 478 386C496 386 500 404 488 414C472 428 452 432 434 432L78 432C60 432 40 428 24 414C12 404 16 386 34 386Z';
      mass(a, deck, PLUM, 6);
      gleam(a, 'M92 408H236M254 408H258', 5);
      for (const x of [118, 372]) {
        a.flat(roundRect(x - 26, 428, 52, 14, 5), STEEL.deep);
        wheel(x, 456, 28, SUN);
      }
      for (const x of [96, 296]) {
        const d = `M${x} 326C${x} 306 ${x + 62} 306 ${x + 62} 326L${x + 66} 382C${x + 68} 398 ${x + 60} 404 ${x + 48} 404L${x + 12} 404C${x} 404 ${x - 8} 398 ${x - 6} 382Z`;
        mass(a, d, skin, 7);
        toes(a, x + 30, 388, 22, skin.shade);
      }
      // Head with a helmet.
      a.group('translate(410 192)', () => {
        mass(a, ellipse(0, 0, 68, 62), skin, 9);
        eye(a, -12, 4, 14.5);
        eye(a, 40, 4, 13, 0.8);
        a.dot(-32, 28, 14, 10, '#FFA08C', 0.85);
        a.line('M-50 -4C-46 30 -22 54 6 62', PLUM.deep, 6);
        a.smile(18, 26, 36);
        mass(a, 'M-76 -6C-80 -60 -46 -92 0 -92C46 -92 78 -60 74 -10C50 -24 -46 -26 -76 -6Z', CORAL, 7, () => {
          a.flat('M-14 -100H18C28 -74 30 -46 28 -8H-22C-24 -46 -22 -74 -14 -100Z', LINEN.base);
          for (const [x, y, turn] of [[-44, -58, 28], [48, -58, -28]] as const) a.dot(x, y, 7, 13, CORAL.shade, 0.75, turn);
          a.dot(3, -64, 7, 13, PLUM.base);
          a.line('M-76 -6C-46 -26 50 -24 74 -10', CORAL.shade, 8, 0.35);
        });
        a.shine(-40, -76, 12, 5, -38, 0.7);
      });
    }),

  'pet-robot-dog': () =>
    draw('reward-pet-robot-dog', (a) => {
      const shell: Ramp = { light: '#FFFFFF', base: '#EEF1FF', deep: '#BAC4EE', shade: '#8391CB' };
      const [glass, light] = ['#212E66', '#83F2E4'];
      /** A leg is a One in a Zero, with a boot. */
      const stand = (x: number, y: number, foot: number, floor: number, white: Ramp, violet: Ramp) => {
        a.flat(`M${x - 19} ${y}H${x + 19}L${foot + 17} ${floor - 18}H${foot - 17}Z`, rod(a, white));
        mass(a, roundRect(foot - 46, floor - 40, 76, 40, 20), violet, 6);
        a.line(`M${foot - 26} ${floor - 22}v9M${foot - 10} ${floor - 22}v9`, light, 5, 0.9);
      };
      stand(262, 320, 272, 468, far(shell), far(PLUM));
      stand(412, 320, 426, 468, far(shell), far(PLUM));
      // The tail: a One that carries a Zero.
      a.tube('M414 268C442 258 454 236 458 208', 15, STEEL);
      a.ring(462, 174, 33, 33, 14, SUN);
      // Neck and body.
      a.tube('M214 280L186 236', 52, NIGHT, { gloss: false });
      const body = roundRect(164, 240, 278, 116, 58);
      mass(a, body, shell, 10, () => {
        cast(a, ellipse(172, 172, 116, 108), shell.shade, 12, 22, 0.3);
        coat(a, body, 'M356 230H460V370H356Q336 300 356 230Z', PLUM, 10);
      });
      gleam(a, 'M286 254H338', 6, 0.9);
      // It thinks in Zeros and Ones.
      a.flat(roundRect(262, 276, 78, 32, 16), glass);
      a.line(`${ellipse(279, 292, 5, 6)}M301 286V298${ellipse(322, 292, 5, 6)}`, light, 4.5);
      for (const [x, foot] of [[214, 202], [382, 384]] as const) {
        stand(x, 326, foot, 484, shell, PLUM);
        a.dot(x, 326, 20, 20, NIGHT.base).dot(x, 326, 9, 9, GOLD.base);
        a.ring(x, 326, 35, 35, 15, TEAL);
      }
      // Bolt wears a nut on the collar.
      a.tube('M106 262C140 294 204 294 238 262', 16, SUN, { gloss: false });
      const nut = facet([[0, 1], [60, 1], [120, 1], [180, 1], [240, 1], [300, 1]].map(([t]) => [164 + 23 * Math.cos(rad(t)), 308 + 23 * Math.sin(rad(t)), 5]));
      mass(a, nut, GOLD, 4, () => a.dot(164, 308, 10.5, 10.5, GOLD.shade).dot(165.5, 310, 9, 9, mix(GOLD.shade, GOLD.deep, 0.35)));
      a.group('translate(172 168)', () => {
        const face = a.radial([[0, '#3A4C9C'], [0.55, glass], [1, '#141C44']], 0.42, 0.3, 0.72);
        a.dot(0, 0, 90, 82, face);
        for (const x of [-34, 34]) {
          a.dot(x, -14, 30, 36, glow(a, '#3FE0CF', 0.5));
          a.dot(x, -14, 13, 18, light).dot(x - 3, -20, 5, 6.5, '#F4FFFD');
        }
        a.ring(0, 0, 116, 106, 34, PLUM);
        // Ears: two hanging Ones.
        for (const side of [-1, 1]) {
          mass(a, put(bar(-24, -22, 48, 136, 24), 100 * side, -56, -13 * side), TEAL, 8);
          a.dot(100 * side, -54, 11, 11, TEAL.deep).dot(100 * side - 1, -55, 8, 8, GOLD.base);
        }
        // The snout.
        mass(a, 'M0 30C34 30 52 44 52 66C52 90 32 104 0 104C-32 104 -52 90 -52 66C-52 44 -34 30 0 30Z', shell, 8);
        a.line('M0 66C-1 82 -18 86 -26 76M0 66C1 82 18 86 26 76', INK, 6);
        mass(a, roundRect(-22, 38, 44, 27, 13), 'ink', 4);
        a.shine(-9, 46, 7, 3.2, -8, 0.85);
      });
    }),

  'pet-parrot': () =>
    draw('reward-pet-parrot', (a) => {
      const blue: Ramp = { light: '#93B8FF', base: '#3B7BF2', deep: '#2450C8', shade: '#1E2F86' };
      const beak: Ramp = { light: '#FFD9A0', base: '#FF9F43', deep: '#E8702A', shade: '#B0441A' };
      // The stand is a One on a Zero.
      mass(a, wall(264, 454, 470, 112, 14), WOOD, 6);
      a.dot(264, 454, 112, 14, lit(WOOD).base).dot(266, 455, 22, 5, WOOD.deep, 0.7);
      a.flat('M252 340H276V456H252Z', rod(a, WOOD));
      // Tail feathers hang down behind the perch.
      for (const [from, to, paint] of [[[214, 300], [122, 404], PLUM], [[222, 306], [150, 440], CORAL], [[232, 310], [186, 462], blue]] as const) mass(a, plume([...from], [...to], 38, 7), paint, 5);
      mass(a, roundRect(58, 326, 412, 30, 15), WOOD, 6);
      gleam(a, 'M352 335H376M388 335H391', 5);
      // A bell to play with, and a cup of seeds.
      a.tube(ellipse(86, 368, 9, 11), 5, GOLD, { gloss: false });
      mass(a, 'M86 376C100 376 106 388 107 402C108 412 113 416 113 422L59 422C59 416 64 412 65 402C66 388 72 376 86 376Z', GOLD, 5);
      a.dot(86, 425, 8, 7, GOLD.shade).shine(76, 392, 3.5, 9, 14, 0.8);
      a.line('M394 298h.1M408 294h.1M422 292h.1M436 295h.1M449 299h.1M401 301h.1M430 301h.1M415 301h.1', SUN.base, 15);
      a.line('M392 296h.1M406 292h.1M420 290h.1M434 293h.1', SUN.light, 6);
      mass(a, 'M378 300L466 300C466 324 452 338 422 338C392 338 378 324 378 300Z', CORAL, 6);
      a.line('M380 301H464', CORAL.light, 5, 0.9);
      // Echo.
      const body = outline([[300, 120], [352, 168], [362, 238], [332, 306], [272, 342], [216, 332], [186, 280], [204, 190]]);
      mass(a, body, SUN, 13, () => {
        const scale = (x: number, y: number) => `M${x - 12} ${y}q12 14 24 0`;
        a.line([[318, 212], [342, 212], [306, 236], [330, 236], [318, 260], [342, 258], [306, 284], [330, 282], [292, 306], [316, 306]].map(([x, y]) => scale(x, y)).join(''), SUN.deep, 5, 0.6);
        cast(a, ellipse(294, 130, 84, 80), SUN.shade, 4, 18, 0.24);
      });
      // Wing: long feathers first, then the soft ones on top.
      mass(a, plume([238, 262], [128, 372], 50, -4), PLUM, 5);
      mass(a, plume([250, 256], [158, 370], 54, -4), blue, 6);
      const wing = 'M266 168C218 164 178 214 166 272C162 296 160 316 162 334C176 336 186 332 196 324C204 330 218 326 226 314C238 316 252 306 258 292C284 262 298 188 266 168Z';
      mass(a, wing, TEAL, 9, () => a.line('M214 226q11 13 22 0M242 226q11 13 22 0M198 254q11 13 22 0M226 254q11 13 22 0M254 254q11 13 22 0M186 284q11 13 22 0M214 284q11 13 22 0', TEAL.deep, 5, 0.75));
      a.shine(214, 206, 8, 20, 34, 0.55);
      // Toes around the perch.
      for (const x of [252, 306]) for (const dx of [-13, 0, 13]) mass(a, roundRect(x + dx - 7, 318, 14, 32, 7), beak, 3);
      // Head with a crest.
      mass(a, plume([286, 70], [206, 34], 34, -9), CORAL, 4);
      mass(a, plume([296, 66], [232, 14], 34, -9), SUN, 4);
      mass(a, plume([306, 64], [272, 8], 32, -7), TEAL, 4);
      const head = ellipse(294, 124, 84, 78);
      const low = 'M344 150C346 174 362 184 384 180C384 164 372 150 344 142Z';
      mass(a, low, far(beak, 0.7), 4);
      mass(a, head, TEAL, 11, () => {
        coat(a, head, 'M400 66C346 62 300 78 292 118C286 158 316 190 380 188Z', LINEN, 11);
        a.dot(298, 160, 17, 12, '#FF8A80', 0.75);
      });
      a.shine(250, 80, 18, 8, -38, 0.7);
      eye(a, 316, 118, 16.5);
      mass(a, 'M344 90C390 82 424 112 420 158C418 176 409 189 398 194C396 176 384 164 364 160C350 156 340 146 338 130C337 114 339 100 344 90Z', beak, 7);
      a.shine(376, 104, 14, 5.5, 26, 0.75);
      a.dot(358, 112, 4, 5, beak.shade, 0.7);
    }),

  'pet-fish-bowl': () =>
    draw('reward-pet-fish-bowl', (a) => {
      const fish: Ramp = { light: '#FFD79A', base: '#FF9233', deep: '#EB5F2A', shade: '#B0391F' };
      const stone: Ramp = { light: '#F4EEFF', base: '#D2C2FF', deep: '#A48DEB', shade: '#7159C2' };
      const bowl = 'M148 72A222 222 0 0 0 205 482H307A222 222 0 0 0 364 72C340 94 172 94 148 72Z';
      a.dot(256, 71, 112, 19, a.linear([[0, '#B5DBF6'], [1, '#EFF9FF']]));
      a.flat(bowl, a.linear([[0, '#EAF7FF', 0.75], [1, '#CFEBFF', 0.9]]));
      a.clip(bowl, () => {
        a.flat('M20 170H492V500H20Z', a.linear([[0, '#A8E8FF'], [0.5, '#6CCBF7'], [1, '#3B9CE8']]));
        // Light falls through the water.
        a.flat('M150 170H214L140 470H40Z', '#FFFFFF', 0.16).flat('M240 170H268L236 470H190Z', '#FFFFFF', 0.12);
        // Water plants.
        for (const [d, w] of [['M112 440C92 404 130 380 110 340C98 314 116 296 108 272', 13], ['M140 444C124 414 152 396 140 366C132 348 144 332 140 318', 11]] as const) a.tube(d, w, 'leaf', { gloss: false });
        // The castle.
        mass(a, 'M312 446V330H326V342H342V330H358V342H374V330H390V446Z', stone, 7);
        for (const [x, top] of [[286, 312], [376, 282]] as const) {
          mass(a, `M${x} 450V${top}H${x + 50}V450Z`, stone, 6);
          mass(a, `M${x - 8} ${top + 6}Q${x + 14} ${top - 26} ${x + 25} ${top - 62}Q${x + 36} ${top - 26} ${x + 58} ${top + 6}Q${x + 25} ${top + 18} ${x - 8} ${top + 6}Z`, CORAL, 5);
          a.flat(roundRect(x + 17, top + 28, 16, 28, 8), PLUM.shade, 0.85);
        }
        a.flat('M334 450V400A20 20 0 0 1 374 400V450Z', PLUM.shade, 0.85);
        // Pebbles.
        a.flat('M20 442C100 424 160 446 232 436C320 424 400 440 492 430V500H20Z', '#2F86D6');
        const spots: string[][] = [[], [], [], [], []];
        for (let row = 0; row < 3; row++) for (let i = 0; i < 19; i++) spots[(i * 2 + row * 3 + (i % 3)) % 5].push(`M${54 + i * 22 + (row % 2) * 11} ${442 + row * 16 + ((i * 7) % 5) - 3}h.1`);
        [CORAL, SUN, TEAL, PLUM, LINEN].forEach((paint, i) => {
          a.line(spots[i].join(''), paint.deep, 21).line(put(spots[i].join('').replaceAll('h.1', 'l0 0'), -1.5, -2), paint.base, 17);
        });
        a.line(spots.flat().map((d) => d.replace(/M(\d+) (\d+)/, (_, x, y) => `M${Number(x) - 5} ${Number(y) - 6}`)).join(''), '#FFFFFF', 5, 0.55);
      });
      // Bubbles, the goldfish. The rings over its head are the ones it blows.
      a.group('translate(2 22)', () => {
      mass(a, plume([270, 268], [368, 214], 74, 8), fish, 7);
      mass(a, plume([270, 284], [362, 336], 70, -8), fish, 7);
      a.line('M296 254L344 228M298 268L350 246M296 296L342 322M298 284L350 302', fish.deep, 5, 0.7);
      mass(a, 'M166 224C182 192 228 180 266 194C274 198 272 204 268 210C266 216 268 222 270 230Z', fish, 6);
      const body = outline([[200, 204], [262, 226], [292, 276], [262, 326], [200, 346], [136, 326], [110, 274], [138, 224]]);
      mass(a, body, fish, 11, () => {
        coat(a, body, 'M90 300C130 324 200 326 250 296C270 320 260 360 200 366C130 366 96 340 90 300Z', LINEN, 11);
        a.line('M250 236q14 12 8 28M268 262q12 12 4 28M246 270q12 12 4 26', fish.deep, 5, 0.6);
      });
      a.shine(164, 226, 22, 9, -26, 0.75);
      eye(a, 150, 270, 14.5, 0.86);
      eye(a, 216, 270, 16);
      a.dot(130, 298, 11, 9, '#FF6B6B', 0.6).dot(240, 300, 15, 10, '#FF6B6B', 0.5);
      a.line('M166 298Q180 314 196 298', INK, 6.5);
      mass(a, plume([242, 310], [286, 352], 42, 5), fish, 5);
      });
      for (const [x, y, r] of [[100, 240, 13], [90, 210, 8], [116, 214, 6], [326, 222, 7], [342, 206, 5]] as const) {
        a.dot(x, y, r, r, '#E9FBFF', 0.75).dot(x + r * 0.12, y + r * 0.16, r * 0.74, r * 0.72, '#86D8FB').shine(x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.2, -34, 1);
      }
      // Surface of the water and the glass in front of everything.
      a.flat(ellipse(256, 170, 200, 24), a.linear([[0, '#D9F6FF', 0.95], [1, '#9BE2FF', 0.95]]));
      a.line(arc(256, 170, 198, 22, 8, 172), '#FFFFFF', 4, 0.8);
      a.flat(bowl, a.radial([[0, '#5B9BE0', 0], [0.86, '#5B9BE0', 0], [0.95, '#4C8BD8', 0.18], [1, '#3F78C8', 0.4]]));
      a.line(arc(256, 266, 196, 196, 150, 196), '#FFFFFF', 15, 0.7).line(arc(256, 266, 196, 196, 204, 209), '#FFFFFF', 15, 0.7);
      a.line(arc(256, 266, 200, 200, 24, 50), '#FFFFFF', 9, 0.35);
      const rim: Ramp = { light: '#FFFFFF', base: '#C9E6FB', deep: '#86B9E8', shade: '#5B93CF' };
      a.ring(256, 70, 120, 26, 13, rim);
    }),

  /* =============================== decorations =============================== */

  'deco-lights': () =>
    draw('reward-deco-lights', (a) => {
      const colors: Ramp[] = [SUN, CORAL, TEAL, PLUM];
      /** A cable that sags between two hooks. */
      const cable = (y: number, sag: number, bulbs: number, shift: number) => {
        const at = (t: number): Pt => [24 + 464 * t, y + sag * 4 * t * (1 - t)];
        a.line(`M24 ${y}Q256 ${y + sag * 2} 488 ${y}`, CABLE.deep, 7).line(`M24 ${y - 1}Q256 ${y + sag * 2 - 1} 488 ${y - 1}`, CABLE.base, 4.5);
        for (let i = 0; i < bulbs; i++) {
          const [x, top] = at((i + 0.5) / bulbs);
          const paint = colors[(i + shift) % 4];
          const one = i % 2 === 1;
          const cy = top + (one ? 58 : 50);
          a.dot(x, cy, 62, 62, glow(a, paint.base, 0.55));
          // Glass with the light in its middle.
          const glass = a.radial([[0, '#FFFFFF'], [0.3, mix(paint.light, '#FFFFFF', 0.55)], [0.72, paint.base], [0.9, paint.base], [1, paint.deep]], 0.47, 0.46, 0.56);
          a.flat(one ? roundRect(x - 18, top + 20, 36, 78, 18) : ellipse(x, cy, 32, 34), glass);
          a.shine(x - (one ? 8 : 14), cy - (one ? 24 : 15), 4.5, 7.5, 24, 0.95);
          mass(a, roundRect(x - 11, top - 3, 22, 25, 6), CABLE, 4);
        }
      };
      cable(100, 52, 6, 0);
      cable(268, 60, 5, 2);
      for (const y of [100, 268]) for (const x of [24, 488]) a.ring(x, y, 17, 17, 9, GOLD);
    }),

  'deco-bunting': () =>
    draw('reward-deco-bunting', (a) => {
      /** Two strings: pointed flags above, round ones with wooden beads below. */
      const string = (y0: number, sag: number, flags: [Ramp, string][], cut: string, beads: boolean) => {
        const at = (t: number): Pt => [22 + 468 * t, y0 + sag * 4 * t * (1 - t)];
        const n = flags.length;
        flags.forEach(([paint, pattern], i) => {
          const t = (i + 0.5) / n;
          const [x, y] = at(t);
          const turn = ((sag * 4 * (1 - 2 * t)) / 468) * 40;
          mass(a, put(cut, x, y - 2, turn), paint, 6, () => {
            const mark = (d: string, w: number) => a.line(put(d, x, y, turn), LINEN.base, w);
            if (pattern === 'dots') mark('M-24 30L-24 30.1M0 30L0 30.1M24 30L24 30.1M-12 52L-12 52.1M12 52L12 52.1M0 74L0 74.1M-24 74L-24 74.1M24 74L24 74.1M-12 95L-12 95.1M12 95L12 95.1', 12);
            if (pattern === 'one') mark('M0 34L0 80', 16);
            if (pattern === 'zero') a.line(oval(...(put('0 54', x, y, turn).split(' ').map(Number) as Pt), 15, 21, turn), LINEN.base, 13);
            if (pattern === 'stripes') mark('M-60 34L60 34M-60 60L60 60M-60 86L60 86M-60 112L60 112', 11);
            if (pattern === 'star') stars(a, [[...(put('0 54', x, y, turn).split(' ').map(Number) as Pt), 27, turn - 90]], LINEN.base);
          });
        });
        a.line(`M22 ${y0}Q256 ${y0 + sag * 2} 490 ${y0}`, WOOD.deep, 9).line(`M22 ${y0 - 1.5}Q256 ${y0 + sag * 2 - 1.5} 490 ${y0 - 1.5}`, WOOD.light, 4);
        if (beads)
          for (let i = 1; i < n; i++) {
            const [x, y] = at(i / n);
            mass(a, ellipse(x, y + 1, 15, 15), WOOD, 4);
            a.shine(x - 4, y - 5, 4.5, 2.6, -34, 0.9);
          }
        for (const x of [22, 490]) a.ring(x, y0, 17, 17, 9, GOLD);
      };
      string(290, 56, [[TEAL, 'stripes'], [CORAL, 'star'], [PLUM, 'dots'], [SUN, 'one']], 'M-40 0L40 0C46 0 48 3 48 9L48 74C48 106 26 122 0 122C-26 122 -48 106 -48 74L-48 9C-48 3 -46 0 -40 0Z', true);
      string(76, 58, [[CORAL, 'dots'], [SUN, 'star'], [TEAL, 'zero'], [PLUM, 'one'], [CORAL, 'stripes']], 'M-40 0L40 0C46 0 48 5 45 11L9 128C6 137 -6 137 -9 128L-45 11C-48 5 -46 0 -40 0Z', false);
    }),

  'deco-painting': () =>
    draw('reward-deco-painting', (a) => {
      // It hangs on a ribbon.
      a.line('M256 60L112 124M256 60L400 124', PLUM.deep, 9).line('M255 58L112 121M255 58L400 121', PLUM.base, 6);
      a.ring(256, 50, 27, 27, 11, GOLD);
      const frame = roundRect(28, 108, 456, 344, 30);
      mass(a, frame, GOLD, 11, () => {
        // Zeros and Ones run around the frame.
        const row = Array.from({ length: 11 }, (_, i) => 74 + i * 36.4);
        const column = Array.from({ length: 7 }, (_, i) => 172 + i * 36);
        const marks = [130, 430].flatMap((y) => row.map((x, i) => (i % 2 ? `M${fix(x - 7)} ${y}h14` : ellipse(x, y, 5.5, 5.5)))).concat([48, 464].flatMap((x) => column.map((y, i) => (i % 2 ? ellipse(x, y, 5.5, 5.5) : `M${x} ${y - 7}v14`)))).join('');
        a.line(marks, GOLD.deep, 6).group('translate(-1.2 -1.8)', () => a.line(marks, GOLD.light, 4));
      });
      a.flat(roundRect(70, 150, 372, 260, 14), GOLD.shade, 0.75);
      a.flat(roundRect(74, 155, 366, 253, 12), GOLD.light);
      a.flat(roundRect(82, 162, 348, 238, 7), LINEN.base);
      // A child painted this with a thick brush.
      const canvas = roundRect(96, 176, 320, 210, 4);
      a.clip(canvas, () => {
        a.flat(canvas, '#7CCBF5');
        a.line('M90 196H200M240 190H424M150 222H330M90 252H180M300 250H424M170 280H400', '#9FDDFB', 17, 0.85);
        a.line('M90 236H140M210 206H300M360 222H424', '#5DB6EC', 9, 0.6);
        // Rainbow.
        [['#FF756B', 118], ['#FFC93C', 103], ['#2BC5B4', 88], ['#9670F8', 73]].forEach(([color, r]) => a.line(arc(312, 352, Number(r), Number(r), 180, 360), String(color), 16));
        // Hills in broad strokes.
        a.line('M80 372Q180 318 270 352T440 340', '#5CC45A', 46).line('M80 388Q200 356 300 378T440 372', '#4AB25A', 34);
        a.line('M110 352Q160 336 200 340M300 354Q350 352 400 340M150 376Q220 366 270 376', '#9CDF7A', 7, 0.9);
        // Sun.
        a.dot(142, 218, 25, 24, '#FFC93C').line('M142 182V170M174 200L185 192M180 224H193M168 247L177 256M142 254V264M110 200L101 193', '#FFC93C', 8);
        a.line('M130 214Q142 206 150 214T144 228', '#FFE58F', 6);
        // House.
        a.flat('M196 276L258 270L262 340L194 344Z', '#FF756B').line('M202 290L252 286M202 308L230 306', '#FF9A8F', 7);
        a.flat('M184 280L226 232L272 274Z', '#7A4FE0').line('M206 266L226 244L250 266', '#A98BF5', 6);
        a.flat('M218 342L218 312Q228 298 238 311L239 341Z', '#8E5A34').dot(246, 296, 8, 8, '#FFF6E6');
        // The painter and a dog, holding on to each other.
        a.line('M322 306V340M322 340L312 364M322 340L334 364M322 316L298 304M322 316L346 322', INK, 6.5);
        a.dot(322, 290, 16, 16, '#FFD9B0').line('M316 294Q322 301 329 293', INK, 3.6).dot(317, 287, 2.3, 2.8, INK).dot(327, 286, 2.3, 2.8, INK);
        a.line('M307 284Q312 270 326 273T338 286', '#8A4E31', 7);
        a.line('M362 344H388M364 344V362M386 344V362M388 344L398 332', '#A8693F', 8).dot(357, 336, 10, 9, '#A8693F').dot(354, 334, 1.8, 2.2, INK);
        a.flat(roundRect(96, 176, 320, 9, 2), '#1F5FA8', 0.18);
      });
      // Light on the frame.
      gleam(a, 'M36 176V138Q37 117 58 116H132M150 116H154', 5, 0.8);
      // And its name.
      mass(a, roundRect(206, 418, 100, 24, 8), LINEN, 3);
      a.line('M228 430h14M256 430h.1M270 430h14', PLUM.base, 6);
    }),

  'deco-clock': () =>
    draw('reward-deco-clock', (a) => {
      // Behind the house: the pendulum on its way, and two weights on chains.
      a.group('rotate(-11 256 330)', () => {
        a.flat(roundRect(249, 340, 14, 104, 5), rod(a, GOLD));
        mass(a, ellipse(256, 450, 32, 32), GOLD, 6);
        a.line(ellipse(255, 449, 15, 15), GOLD.deep, 5, 0.7);
        a.shine(244, 436, 8, 4.5, -36, 0.9);
      });
      for (const [x, y] of [[156, 392], [360, 420]] as const) {
        a.raw(`<path d="M${x} 340V${y}" stroke="${GOLD.deep}" stroke-width="7" stroke-linecap="round" stroke-dasharray=".1 10"/>`);
        mass(a, `M${x - 8} ${y - 4}H${x + 8}C${x + 26} ${y + 14} ${x + 22} ${y + 44} ${x} ${y + 62}C${x - 22} ${y + 44} ${x - 26} ${y + 14} ${x - 8} ${y - 4}Z`, TEAL, 5, () => a.line([12, 27, 42].map((dy) => `M${x - 26} ${y + dy}q13 11 26 0t26 0`).join(''), TEAL.deep, 4, 0.8));
        a.ring(x, y - 6, 9, 9, 5, GOLD);
      }
      const house = 'M106 150L256 40L406 150L406 334C406 348 396 356 382 356L130 356C116 356 106 348 106 334Z';
      mass(a, house, WOOD, 11, () => {
        a.line('M106 214H406M106 272H406M106 326H406', WOOD.deep, 4, 0.45);
        a.flat('M40 216L256 62L472 216L472 250L256 96L40 250Z', WOOD.shade, 0.28);
      });
      // The bird's window with open doors.
      a.flat('M218 168V120A38 38 0 0 1 294 120V168Z', '#5B2F2A');
      const shutter = 'M222 104L222 170L186 178L186 116C196 104 208 100 222 104Z';
      for (const d of [shutter, mirror(shutter)]) mass(a, d, TEAL, 4);
      mass(a, 'M256 88C280 88 290 108 288 134C286 156 274 168 256 168C238 168 226 156 224 134C222 108 232 88 256 88Z', SUN, 6);
      a.line('M250 90Q248 78 256 76M258 90Q262 80 268 82', SUN.deep, 6);
      a.eyes(256, 116, 32, 6);
      a.dot(238, 128, 6, 4.5, '#FF6B6B', 0.6).dot(274, 128, 6, 4.5, '#FF6B6B', 0.6);
      a.flat('M244 122Q256 112 268 122Q264 130 256 131Q248 130 244 122Z', '#FF9640').flat('M246 128Q256 136 266 128Q264 142 256 143Q248 142 246 128Z', '#C2412F');
      mass(a, roundRect(212, 162, 88, 16, 8), WOOD, 4);
      // Roof: two beams that lean on each other.
      const roof = 'M256 14C264 14 270 17 276 22L462 158C474 167 476 180 468 190C460 200 448 202 436 193L256 62L76 193C64 202 52 200 44 190C36 180 38 167 50 158L236 22C242 17 248 14 256 14Z';
      mass(a, roof, CORAL, 9, () => a.line([[92, 158], [146, 118], [200, 78], [312, 78], [366, 118], [420, 158]].map(([x, y]) => ellipse(x, y, 8, 8)).join(''), LINEN.base, 6.5));
      a.shine(168, 80, 24, 5, -36, 0.7);
      a.ring(256, 26, 20, 20, 9, GOLD);
      // The face is a Zero, and Zeros and Ones take turns around it.
      a.flat(ellipse(262, 266, 88, 86), WOOD.shade, 0.4);
      a.dot(256, 258, 78, 78, a.radial([[0, '#FFFFFF'], [0.7, LINEN.base], [1, LINEN.deep]], 0.42, 0.38, 0.66));
      for (let i = 0; i < 12; i++) {
        const [c, k] = [Math.cos(rad(i * 30 - 90)), Math.sin(rad(i * 30 - 90))];
        if (i % 3) a.dot(256 + c * 53, 258 + k * 53, 4.6, 4.6, PLUM.base);
        else a.line(`M${list(256 + c * 47, 258 + k * 47)}L${list(256 + c * 58, 258 + k * 58)}`, INK, 8);
      }
      a.line('M256 258L230 243', INK, 10).line('M256 258L283 224', INK, 7.5);
      a.ring(256, 258, 88, 86, 20, PLUM);
      a.dot(256, 258, 10, 10, CORAL.deep).dot(255, 257, 8, 8, CORAL.base).shine(253, 254, 2.6, 1.8, -30, 0.9);
    }),

  'deco-globe': () =>
    draw('reward-deco-globe', (a) => {
      const ocean: Ramp = { light: '#A5E4FF', base: '#3FA9F0', deep: '#2272D2', shade: '#1E4FA6' };
      const [cx, cy, r] = [256, 204, 158];
      // Far leg, far half of the wooden ring, and the golden arch that holds the axis.
      leg(a, 256, 250, 256, far(CORAL), { floor: 462, w: 28, wood: far(WOOD) });
      a.line(arc(cx, 246, 192, 38, 180, 360), WOOD.shade, 20).line(arc(cx, 230, 196, 40, 176, 364), mix(WOOD.light, WOOD.base, 0.55), 24);
      a.tube(ellipse(cx, cy, 178, 178), 20, GOLD);
      const ball = ellipse(cx, cy, r, r);
      mass(a, ball, ocean, 16, () => {
        const land = coasts(cx, cy, r, [20, 14]);
        a.raw(`<use href="#${form(a, 'path', land)}" x="4" y="6" fill="${ocean.shade}" opacity=".35"/>`);
        coat(a, ball, land, 'leaf', 16, () => {
          a.flat(outline([[-19, 27], [-4, 31], [16, 29], [33, 32], [54, 24], [46, 17], [22, 16], [4, 16], [-18, 17]].map(([lon, lat]): Knot => [cx + r * Math.cos(rad(lat)) * Math.sin(rad(lon - 20)), cy - r * (Math.cos(rad(14)) * Math.sin(rad(lat)) - Math.sin(rad(14)) * Math.cos(rad(lat)) * Math.cos(rad(lon - 20)))])), '#FFDE8F');
        });
        // Clouds.
        for (const [x, y, k] of [[158, 206, 1], [192, 322, 1.05], [352, 210, 0.8]] as const) a.line(put('M-20 6L20 6M-7 -3L5 -5', x, y, 0, k), '#FFFFFF', 17 * k);
        cast(a, `M40 214C60 262 452 262 472 214V260H40Z`, ocean.shade, 0, -8, 0.25);
      });
      a.shine(182, 118, 30, 14, -40, 0.8);
      a.shine(146, 160, 7, 13, 26, 0.6);
      mass(a, roundRect(243, 8, 26, 30, 11), GOLD, 4);
      // Near half of the ring and two legs.
      for (const [x, foot] of [[78, 96], [434, 416]] as const) leg(a, x, 240, foot, CORAL, { w: 34, share: 0.22 });
      a.line('M94 398Q256 428 418 398', WOOD.shade, 17).line('M94 396Q256 426 418 396', WOOD.base, 13).line('M100 393Q256 422 410 393', WOOD.light, 4, 0.8);
      const front = `M46 226C46 252 140 276 256 276C372 276 466 252 466 226L466 246C466 276 372 300 256 300C140 300 46 276 46 246Z`;
      a.line(arc(cx, 230, 196, 40, 4, 176), WOOD.light, 24);
      mass(a, front, WOOD, 5);
      a.line([112, 160, 208, 256, 304, 352, 400].map((x, i) => (i % 2 ? `M${x} ${fix(262 + 26 * Math.sqrt(1 - ((x - 256) / 210) ** 2) - 7)}v10` : ellipse(x, fix(260 + 28 * Math.sqrt(1 - ((x - 256) / 210) ** 2) - 2), 5, 5))).join(''), WOOD.shade, 4.5, 0.75);
    }),

  'deco-telescope': () =>
    draw('reward-deco-telescope', (a) => {
      // Tripod.
      leg(a, 268, 300, 268, far(CORAL), { floor: 464, w: 30, wood: far(WOOD), share: 0.24 });
      leg(a, 246, 300, 120, CORAL, { w: 32, share: 0.24 });
      leg(a, 290, 300, 416, CORAL, { w: 32, share: 0.24 });
      a.tube('M198 384Q268 404 340 384', 9, GOLD, { gloss: false });
      mass(a, 'M226 276H310L318 318C318 330 218 330 218 318Z', NIGHT, 6);
      a.ring(268, 306, 17, 17, 8, GOLD);
      a.group('translate(276 206) rotate(27)', () => {
        const pipe = (x0: number, x1: number, h0: number, h1: number, paint: Paint, inside?: () => void) => {
          const d = facet([[x0, -h0, 6], [x1, -h1, 6], [x1, h1, 6], [x0, h0, 6]]);
          const r = rampFor(paint);
          a.clip(d, () => {
            a.flat(d, a.linear([[0, mix(r.base, r.light, 0.35)], [0.2, r.light], [0.42, r.base], [0.72, r.base], [0.72, mix(r.deep, r.base, 0.5)], [0.87, mix(r.deep, r.base, 0.5)], [0.87, r.deep], [1, r.deep]]));
            inside?.();
          });
        };
        pipe(170, 214, 20, 20, STEEL);
        pipe(204, 226, 30, 34, NIGHT);
        pipe(66, 176, 34, 34, SUN);
        pipe(-36, 72, 50, 50, PLUM);
        pipe(-206, -28, 66, 66, PLUM, () => {
          // The Plough.
          const sky: Pt[] = [[-178, -30], [-150, -12], [-126, -18], [-100, 2], [-94, 32], [-58, 28], [-60, -4]];
          a.line(`M${sky.map((q) => q.join(' ')).join('L')}L-100 2`, LINEN.base, 3, 0.7);
          stars(a, sky.map(([x, y], i) => [x, y, i % 3 ? 8 : 11, i * 25]), LINEN.base);
        });
        pipe(-40, -16, 72, 72, GOLD);
        pipe(62, 82, 56, 56, GOLD);
        // The big eye.
        a.dot(-206, 0, 22, 72, GOLD.deep).dot(-209, -1.5, 21, 71, GOLD.base).dot(-211, 0, 15, 58, a.linear([[0, '#1B2B6E'], [0.5, '#3F7FE0'], [1, '#A9E4FF']]));
        a.shine(-215, -24, 4, 16, 6, 0.9);
        // Finder and focus wheel.
        for (const x of [-104, -42]) a.flat(roundRect(x, -92, 14, 32, 4), GOLD.deep);
        a.group('translate(0 -96)', () => {
          pipe(-128, 6, 15, 15, TEAL);
          pipe(-138, -122, 19, 19, GOLD);
          pipe(0, 16, 19, 16, NIGHT);
        });
      });
    }),

  'deco-rocket': () =>
    draw('reward-deco-rocket', (a) => {
      // A souvenir on its own stand.
      mass(a, wall(256, 448, 470, 142, 14), WOOD, 6);
      a.dot(256, 448, 142, 14, lit(WOOD).base);
      const fin = 'M172 262C118 290 84 350 80 430C79 450 98 456 110 444C130 424 154 410 186 404Z';
      for (const d of [fin, mirror(fin)]) mass(a, d, TEAL, 10);
      mass(a, roundRect(206, 396, 100, 40, 14), NIGHT, 6);
      const body = 'M256 20C330 74 376 164 376 256C376 322 352 376 322 406C318 410 314 412 308 412L204 412C198 412 194 410 190 406C160 376 136 322 136 256C136 164 182 74 256 20Z';
      mass(a, body, CORAL, 16, () => {
        coat(a, body, 'M120 0H392V110Q256 146 120 110Z', TEAL, 16);
        coat(a, body, 'M120 110Q256 146 392 110V124Q256 160 120 124Z', LINEN, 16);
        coat(a, body, 'M120 346Q256 386 392 346V374Q256 414 120 374Z', SUN, 16);
      });
      a.shine(169, 178, 8, 25, 17, 0.7);
      a.shine(154, 224, 5, 9, 6, 0.65);
      mass(a, 'M240 340C240 326 272 326 272 340L280 440C281 452 231 452 232 440Z', TEAL, 7);
      // ZERO looks out of the window.
      a.dot(256, 232, 72, 72, a.radial([[0, '#35458F'], [0.6, '#212E66'], [1, '#121A40']], 0.42, 0.3, 0.75));
      a.clip(ellipse(256, 232, 68, 68), () => {
        a.tube('M278 288C304 282 314 262 308 236', 12, 'blue');
        mass(a, ellipse(306, 226, 13, 14), LINEN, 3);
        a.ring(242, 246, 46, 52, 16, 'blue');
        a.dot(242, 246, 31, 37, '#212E66');
        for (const x of [230, 254]) a.dot(x, 240, 6, 8.5, '#83F2E4');
        a.line('M232 258Q242 268 252 258', '#83F2E4', 5);
        a.shine(222, 196, 26, 9, -38, 0.35);
      });
      a.ring(256, 232, 84, 84, 20, SUN);
    }),

  'deco-music-box': () =>
    draw('reward-deco-music-box', (a) => {
      const skin = RAMPS.skinTan;
      // The open lid with a mirror.
      mass(a, 'M112 296L104 92C104 66 120 52 146 52L366 52C392 52 408 66 408 92L400 296Z', PLUM, 11);
      mass(a, 'M134 296L128 100C128 84 136 76 152 76L360 76C376 76 384 84 384 100L378 296Z', CORAL, 7);
      a.dot(256, 184, 92, 92, a.linear([[0, '#E9FAFF'], [0.5, '#BDE6FB'], [1, '#8CC8F2']], 55));
      a.clip(ellipse(256, 184, 92, 92), () => a.flat('M186 270L288 90H320L218 290Z', '#FFFFFF', 0.4));
      a.ring(256, 184, 102, 102, 16, GOLD);
      // Inside of the box.
      a.flat(facet([[110, 288, 6], [402, 288, 6], [436, 344, 6], [76, 344, 6]]), a.linear([[0, CORAL.shade], [1, CORAL.deep]]));
      mass(a, wall(256, 312, 326, 74, 16), GOLD, 4);
      a.dot(256, 312, 74, 16, GOLD.light);
      // The dancer: arms like a Zero, one leg like a One.
      a.tube('M258 230L257 306', 11, skin, { gloss: false });
      a.tube('M254 236C228 244 224 262 250 274', 11, skin, { gloss: false });
      a.flat('M250 292H264L261 312H253Z', CORAL.base);
      mass(a, 'M186 226C176 212 214 196 256 196C298 196 336 212 326 226C322 242 306 238 296 246C284 252 274 244 262 250C248 254 238 244 224 248C206 248 192 242 186 226Z', 'pink', 6);
      a.line('M212 222Q256 206 300 222M224 236Q256 222 288 236', '#FFFFFF', 4, 0.65);
      mass(a, 'M238 160C240 152 272 152 274 160L270 206C266 212 246 212 242 206Z', 'pink', 4);
      a.tube('M240 164C206 146 206 92 250 82M272 164C306 146 306 92 262 82', 10, skin, { gloss: false });
      mass(a, ellipse(256, 132, 27, 27), skin, 5);
      mass(a, 'M228 134C226 112 238 102 256 102C274 102 286 112 284 134C278 122 270 118 256 118C242 118 234 122 228 134Z', 'bark', 3);
      mass(a, ellipse(256, 100, 11, 10), 'bark', 3);
      a.line('M242 134Q247 140 252 134M262 134Q267 140 272 134', INK, 3.6).line('M250 145Q257 151 264 145', INK, 3.4);
      a.dot(241, 143, 5, 3.6, '#FF6B6B', 0.55).dot(273, 143, 5, 3.6, '#FF6B6B', 0.55);
      // Box, crank and the drum that plays Zeros and Ones.
      a.tube('M434 402H474V356', 13, STEEL, { gloss: false });
      mass(a, ellipse(474, 346, 19, 19), CORAL, 4);
      for (const x of [94, 378]) mass(a, roundRect(x, 456, 40, 28, 12), GOLD, 4);
      mass(a, roundRect(62, 330, 388, 142, 26), PLUM, 11);
      a.dot(448, 402, 15, 15, PLUM.shade).ring(448, 402, 21, 21, 9, GOLD);
      gleam(a, 'M92 344H226M244 344H250', 6);
      a.flat(roundRect(128, 366, 256, 76, 20), PLUM.shade);
      a.clip(roundRect(134, 372, 244, 64, 15), () => {
        a.flat('M130 370H382V440H130Z', a.linear([[0, GOLD.deep], [0.22, GOLD.light], [0.5, GOLD.base], [1, GOLD.shade]]));
        a.line([[158, 392], [190, 410], [222, 388], [254, 418], [286, 396], [318, 412], [350, 390], [174, 424], [238, 404], [302, 424], [334, 396]].map(([x, y], i) => (i % 2 ? `M${x} ${y - 5}v10` : ellipse(x, y, 4, 4))).join(''), PLUM.shade, 4.6, 0.8);
      });
      // Music.
      const note = (x: number, y: number, turn: number, paint: Ramp) => {
        a.line(put('M12 0L12 -54Q34 -48 36 -26', x, y, turn), paint.base, 8);
        mass(a, oval(x, y, 17, 13, turn - 18), paint, 4);
      };
      note(48, 196, -8, TEAL);
      note(440, 176, 10, CORAL);
      note(56, 300, 8, SUN);
    }),

  /* =============================== inventions ================================ */

  'invention-gear-lamp': () =>
    draw('reward-invention-gear-lamp', (a) => {
      a.dot(300, 158, 156, 156, a.radial([[0, '#FFD777', 1], [0.62, '#FFCF6E', 0.62], [0.82, '#FFC665', 0.24], [1, '#FFC060', 0]]));
      for (const [x, foot] of [[122, 116], [390, 396]] as const) leg(a, x, 440, foot, CORAL, { w: 34, share: 0.6 });
      // Pipes bring the power up.
      a.tube('M116 350V232C116 206 128 196 152 196H206C232 196 244 208 250 232L258 262', 21, COPPER);
      for (const [x, y, w, h] of [[101, 282, 30, 18], [166, 181, 18, 30]] as const) mass(a, roundRect(x, y, w, h, 6), COPPER, 4);
      a.flat('M272 262H328V346H272Z', rod(a, COPPER));
      // The bulb.
      const glass = 'M300 46C358 46 402 90 402 146C402 186 380 206 362 226C352 238 348 246 346 258L254 258C252 246 248 238 238 226C220 206 198 186 198 146C198 90 242 46 300 46Z';
      a.flat(glass, a.radial([[0, '#FFFFFF'], [0.34, '#FFF6C4'], [0.7, '#FFDF6B'], [1, '#FFBE3D']], 0.5, 0.42, 0.62));
      a.line('M284 256V196M316 256V196', GOLD.deep, 5);
      a.line(ellipse(300, 150, 26, 32), '#FFFFFF', 12).line(ellipse(300, 150, 26, 32), '#FF9A2E', 5).line('M284 196L290 180M316 196L310 180', '#FF9A2E', 5);
      a.line('M300 140V160', '#FF9A2E', 7);
      a.shine(238, 104, 13, 30, 34, 0.9);
      a.shine(222, 146, 6, 10, 8, 0.8);
      for (const [y, w] of [[250, 104], [268, 96], [286, 88]] as const) mass(a, roundRect(300 - w / 2, y, w, 20, 10), GOLD, 4);
      // The box with its clockwork.
      crank(a, 'M424 402H470V346', 470, 336, CORAL);
      const [x, y] = [160, 356];
      const [mx, my, mt] = mesh(x, y, 12, 18, 8);
      const [sx, sy, st] = mesh(mx, my, 8, -45, 6);
      mass(a, roundRect(70, 324, 360, 136, 30), TEAL, 11, () => {
        for (const [cx, cy, r] of [[x, y, 74], [mx, my, 50], [sx, sy, 38]] as const) a.dot(cx + 7, cy + 11, r, r, TEAL.shade, 0.32);
        for (const y0 of [346, 438]) a.dot(406, y0, 6, 6, TEAL.shade, 0.6);
      });
      gear(a, sx, sy, 6, st, PLUM);
      gear(a, x, y, 12, 18, GOLD);
      gear(a, mx, my, 8, mt, CORAL);
      a.dot(428, 402, 14, 14, TEAL.shade).ring(428, 402, 20, 20, 9, GOLD);
    }),

  'invention-bubble-machine': () =>
    draw('reward-invention-bubble-machine', (a) => {
      for (const [x, foot] of [[118, 106], [300, 312]] as const) leg(a, x, 420, foot, SUN, { w: 34, share: 0.6 });
      // Funnel for the soap.
      mass(a, 'M132 262H168V300H132Z', far(TEAL, 0.4), 4);
      mass(a, 'M70 178C70 200 118 232 128 270C130 278 170 278 172 270C182 232 230 200 230 178Z', TEAL, 8);
      a.dot(150, 178, 80, 20, TEAL.deep).dot(150, 180, 68, 14, '#BDEBFF');
      a.line(arc(150, 178, 75, 17, 100, 250), TEAL.light, 6, 0.9);
      for (const [x, y, r] of [[118, 178, 13], [142, 172, 17], [170, 177, 14], [188, 182, 9]] as const) a.dot(x, y, r, r, '#FFFFFF', 0.95).dot(x + r * 0.2, y + r * 0.25, r * 0.7, r * 0.66, '#DDF4FF');
      // Pipe and horn.
      a.tube('M330 380H384C410 380 422 366 422 342V300', 24, COPPER);
      mass(a, roundRect(346, 364, 20, 34, 7), COPPER, 4);
      mass(a, 'M374 232C382 262 406 274 408 306H436C438 274 462 262 470 232Z', PLUM, 6);
      a.dot(422, 232, 50, 14, PLUM.shade);
      bubble(a, 422, 178, 58);
      a.tube(arc(422, 232, 50, 14, 0, 180), 10, SUN);
      for (const [x, y, r] of [[330, 84, 48], [448, 66, 32], [246, 60, 25], [286, 150, 17], [380, 28, 14]] as const) bubble(a, x, y, r);
      // The tank.
      const tank = roundRect(44, 286, 306, 156, 50);
      mass(a, tank, CORAL, 12, () => {
        a.dot(269, 375, 62, 62, CORAL.shade, 0.26).dot(128, 374, 62, 62, CORAL.shade, 0.26);
      });
      gleam(a, 'M98 300H196M212 300H216', 6);
      a.dot(122, 364, 52, 52, '#CFF1FF');
      a.clip(ellipse(122, 364, 50, 50), () => {
        a.flat('M60 366Q92 354 122 366T184 366V430H60Z', a.linear([[0, '#7AD8F8'], [1, '#3FA0EA']]));
        for (const [x, y, r] of [[92, 362, 13], [112, 354, 16], [136, 358, 14], [156, 364, 10], [112, 392, 7], [138, 398, 5], [128, 380, 4]] as const) a.dot(x, y, r, r, '#FFFFFF', 0.9);
      });
      a.shine(98, 336, 13, 6, -38, 0.9);
      a.ring(122, 364, 62, 62, 15, GOLD);
      const [tx, ty, tt] = mesh(262, 364, 10, -38, 6);
      gear(a, tx, ty, 6, tt, TEAL);
      gear(a, 262, 364, 10, -38, SUN);
      crank(a, 'M262 364L262 414', 262, 418, PLUM);
    }),

  'invention-weather-station': () =>
    draw('reward-invention-weather-station', (a) => {
      for (const [x, foot] of [[164, 146], [348, 366]] as const) leg(a, x, 410, foot, CORAL, { w: 34, share: 0.5 });
      // Mast with a wind vane and cups that turn in the wind.
      a.flat('M247 60H265V250H247Z', rod(a, WOOD));
      mass(a, 'M112 164L172 126C178 122 184 126 184 132V151H338L356 126C358 122 362 120 367 120H396C404 120 407 126 403 133L388 160V168L403 195C407 202 404 208 396 208H367C362 208 358 206 356 202L338 177H184V196C184 202 178 206 172 202Z', SUN, 6);
      // The cups look the way they turn: we see into the left one, and the right one from behind.
      a.tube('M142 62H370', 11, STEEL, { gloss: false });
      mass(a, ellipse(122, 62, 36, 34), CORAL, 5);
      a.dot(125, 62, 27, 26, CORAL.shade).dot(129, 65, 22, 21, mix(CORAL.shade, CORAL.deep, 0.5));
      mass(a, ellipse(390, 62, 36, 34), CORAL, 7);
      a.shine(378, 47, 9, 5, -34, 0.8);
      mass(a, 'M262 48L270 48C274 48 276 52 276 56L276 106C276 110 274 114 270 114L262 114C240 114 224 100 224 81C224 62 240 48 262 48Z', CORAL, 5);
      a.dot(273, 81, 8, 33, CORAL.shade);
      mass(a, ellipse(256, 40, 20, 18), PLUM, 5);
      a.shine(249, 33, 5.5, 3.2, -34, 0.85);
      mass(a, roundRect(236, 206, 40, 20, 9), GOLD, 4);
      // Rain gauge.
      a.flat(roundRect(410, 262, 46, 158, 16), '#DDF3FF', 0.95);
      a.clip(roundRect(410, 262, 46, 158, 16), () => {
        a.flat('M400 338H470V430H400Z', a.linear([[0, '#6CCBF7'], [1, '#2F86E0']]));
        a.dot(433, 338, 24, 6, '#BDEBFF');
      });
      a.line('M446 288H436M446 312H440M446 336H436M446 360H440M446 384H436', INK, 4.5, 0.85);
      a.shine(419, 312, 4, 34, 0, 0.9);
      mass(a, 'M394 236H472C472 254 456 258 456 272H410C410 258 394 254 394 236Z', TEAL, 5);
      a.dot(433, 236, 39, 9, TEAL.deep);
      // Thermometer.
      mass(a, roundRect(50, 226, 58, 200, 26), WOOD, 6);
      a.line('M80 254V384', LINEN.base, 18).line('M80 310V390', CORAL.base, 11);
      mass(a, ellipse(80, 392, 18, 18), CORAL, 5);
      a.line('M59 262H66M59 284H66M59 306H66M59 328H66M59 350H66', WOOD.shade, 4.5);
      for (const x of [96, 384]) for (const y of [290, 380]) mass(a, roundRect(x, y, 32, 18, 7), GOLD, 4);
      // The house of the instruments, with the sky in a Zero.
      mass(a, roundRect(116, 226, 280, 206, 38), TEAL, 12, () => a.dot(262, 337, 86, 86, TEAL.shade, 0.28));
      gleam(a, 'M158 242H186M202 242H205', 6);
      const dial = ellipse(256, 326, 72, 72);
      a.clip(dial, () => {
        a.flat(dial, a.linear([[0, '#4DB2F5'], [1, '#C4EEFF']]));
        a.line([0, 45, 90, 135, 180, 225, 270, 315].map((t) => `M${list(238 + 37 * Math.cos(rad(t)), 304 + 37 * Math.sin(rad(t)))}L${list(238 + 46 * Math.cos(rad(t)), 304 + 46 * Math.sin(rad(t)))}`).join(''), SUN.base, 7);
        mass(a, ellipse(238, 304, 28, 28), SUN, 5);
        a.line('M284 356L279 368M260 358L255 370M306 354L301 366', '#2F86E0', 7);
        mass(a, 'M236 350C220 350 214 328 232 322C232 300 262 296 270 312C284 304 302 314 300 328C318 330 316 350 300 350Z', 'snow', 6);
      });
      a.shine(214, 290, 15, 6, -42, 0.7);
      a.ring(256, 326, 86, 86, 17, GOLD);
      for (const x of [140, 372]) for (const y of [262, 398]) a.dot(x, y, 6, 6, TEAL.shade, 0.6);
    }),

  'invention-robot-arm': () =>
    draw('reward-invention-robot-arm', (a) => {
      // Base.
      for (const [x, foot] of [[82, 74], [276, 284]] as const) leg(a, x, 440, foot, CORAL, { w: 34, share: 0.7 });
      a.tube('M286 402C340 396 346 322 304 292C262 264 220 262 168 246', 11, CABLE);
      mass(a, wall(178, 376, 400, 88, 14), GOLD, 5);
      a.dot(178, 376, 88, 14, GOLD.light);
      mass(a, link(178, 350, 46, 138, 208, 34), PLUM, 10);
      mass(a, roundRect(40, 394, 278, 74, 22), WOOD, 8);
      gleam(a, 'M66 405H132M148 405H152', 5);
      a.flat(roundRect(142, 416, 76, 32, 16), '#212E66').line(`${ellipse(160, 432, 5, 6)}M180 426V438${ellipse(200, 432, 5, 6)}`, '#83F2E4', 4.5);
      for (const [x, paint] of [[82, CORAL], [110, TEAL], [250, SUN], [278, PLUM]] as const) a.dot(x + 1.5, 434, 11, 11, WOOD.shade, 0.5).dot(x, 432, 10, 10, paint.deep).dot(x - 0.8, 431, 8, 8, paint.base);
      // The hand holds a flower. One finger lies behind the stem, the other one in front.
      const finger = 'M326 200C328 160 368 136 420 146C440 150 454 158 454 172C454 186 440 192 428 188C396 178 368 182 356 204Z';
      mass(a, finger, TEAL, 6);
      a.tube('M438 348C432 304 444 250 436 130', 13, 'leaf');
      leaflet(a, 437, 312, 58, -26);
      leaflet(a, 437, 328, 56, 206);
      petals(a, 436, 88, 18, 66, 19, Array.from({ length: 9 }, (_, i) => i * 40 + 10), 'pink');
      mass(a, ellipse(436, 88, 24, 24), SUN, 5);
      mass(a, finger.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => list(Number(x), 404 - Number(y))), TEAL, 6);
      // Arm.
      mass(a, link(138, 208, 36, 330, 200, 28), PLUM, 9);
      gear(a, 178, 350, 8, 10, SUN);
      gear(a, 138, 208, 9, 0, SUN);
      gear(a, 334, 200, 7, 0, CORAL);
    }),
} satisfies Record<string, () => string>;
