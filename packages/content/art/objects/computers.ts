/**
 * Computers and what is connected to them. One picture is one thing, so that they can also be counted.
 * The helpers at the top (a camera for boxes, materials, screens) are shared with the robots.
 */
import { object } from '../define.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { bars, dusk, facet, mass, puffs } from './nature.ts';
import { INK, mix, RAMPS, roundRect, star, type Art, type Ramp } from '../../../art/src/kit.ts';
import { extrude, thickness } from '../../../art/src/islands/diorama.ts';

/* ---------- materials ---------- */

/** Dark plastic, metal and rubber: the quiet materials that all devices share. */
export const NIGHT: Ramp = { light: '#7483C9', base: '#3A4890', deep: '#27326E', shade: '#171F48' };
export const STEEL: Ramp = { light: '#FFFFFF', base: '#D5DEF5', deep: '#9CABDA', shade: '#56639A' };

/* ---------- paths that can be moved and turned ---------- */

/** Moves every point of a path made of absolute M, L, C, Q and Z commands. */
export const warp = (d: string, to: (x: number, y: number) => Point): string => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => to(Number(x), Number(y)).join(' '));

/** A rounded rectangle for `put` and `warp`. */
export function rect(x: number, y: number, w: number, h: number, r: number): string {
  const c = Math.min(r, w / 2, h / 2);
  const k = c * 0.4477;
  const [x1, y1] = [x + w, y + h];
  return `M${x + c} ${y}L${x1 - c} ${y}C${x1 - k} ${y} ${x1} ${y + k} ${x1} ${y + c}L${x1} ${y1 - c}C${x1} ${y1 - k} ${x1 - k} ${y1} ${x1 - c} ${y1}L${x + c} ${y1}C${x + k} ${y1} ${x} ${y1 - k} ${x} ${y1 - c}L${x} ${y + c}C${x} ${y + k} ${x + k} ${y} ${x + c} ${y}Z`;
}

/** A circle or ellipse for `put` and `warp`. `way` -1 runs backwards, which cuts a hole into the shape before it. */
export function disc(cx: number, cy: number, rx: number, ry = rx, way = 1): string {
  const [kx, ky, y] = [rx * 0.5523, ry * 0.5523 * way, ry * way];
  return `M${cx - rx} ${cy}C${cx - rx} ${cy - ky} ${cx - kx} ${cy - y} ${cx} ${cy - y}C${cx + kx} ${cy - y} ${cx + rx} ${cy - ky} ${cx + rx} ${cy}C${cx + rx} ${cy + ky} ${cx + kx} ${cy + y} ${cx} ${cy + y}C${cx - kx} ${cy + y} ${cx - rx} ${cy + ky} ${cx - rx} ${cy}Z`;
}

/* ---------- a camera for boxes ---------- */

/** Where a point in space lies in the picture: x runs to the right, y up and z towards us. */
export type Space = (x: number, y: number, z: number) => Point;

/** Looks at a thing that is turned by `turn` degrees, so that its right side shows, and down on it by `pitch` degrees. */
export function space(cx: number, cy: number, turn: number, pitch: number): Space {
  const [ct, st, cp, sp] = [Math.cos(rad(turn)), Math.sin(rad(turn)), Math.cos(rad(pitch)), Math.sin(rad(pitch))];
  return (x, y, z) => [round(cx + x * ct - z * st), round(cy + (x * st + z * ct) * sp - y * cp)];
}

/** The point that a path like `M3 4` stands on after `put`. */
export const toPoint = (d: string): Point => d.slice(1).split(' ').map(Number) as Point;

/** The way on the screen from one point in space to another one. */
export const way = (at: Space, x: number, y: number, z: number): Point => {
  const [from, to] = [at(0, 0, 0), at(x, y, z)];
  return [round(to[0] - from[0]), round(to[1] - from[1])];
};

/** The transform for a wall of a box: `a.group(wall(...))` draws on it with x along the wall and y down. */
export function wall(at: Space, x: number, y: number, z: number, side: 'front' | 'right' = 'front'): string {
  const o = at(x, y, z);
  const e = side === 'front' ? at(x + 1000, y, z) : at(x, y, z - 1000);
  const s = at(x, y - 1000, z);
  const part = (to: number, from: number) => String(Math.round(to - from) / 1000);
  return `matrix(${part(e[0], o[0])} ${part(e[1], o[1])} ${part(s[0], o[0])} ${part(s[1], o[1])} ${o[0]} ${o[1]})`;
}

/** How far `d` px of depth reach on a front wall: the vector for `box` inside `a.group(wall(...))`. */
export function inward(at: Space, d: number): Point {
  const [ex, ey, ez] = [way(at, 1000, 0, 0), way(at, 0, -1000, 0), way(at, 0, 0, -1000)];
  const u = ez[0] / ex[0];
  return [round(u * d), round(((ez[1] - u * ex[1]) / ey[1]) * d)];
}

/** Copies of the front that lie just behind it, so that nothing shines through the seams of the sides. */
const lining = (a: Art, d: string, [dx, dy]: Point, color: string) => {
  const steps = Math.hypot(dx, dy) > 30 ? [0.12, 0.5, 0.88] : [0.15];
  for (const t of steps) a.raw(`<path d="${d}" fill="${color}" transform="translate(${round(dx * t)} ${round(dy * t)})"/>`);
};

/** The sides that a flat shape shows when it is `depth` thick. Draw its face on top. `under` is the lining, if it has to stay clear of holes. */
export function sides(a: Art, d: string, depth: Point, paint: Ramp, under = d) {
  lining(a, under, depth, paint.deep);
  thickness(a, d, depth, paint);
}

/** A toy that is cut out of a thick plate: face and sides. */
export function carve(a: Art, d: string, depth: Point, paint: Ramp, options: { shade?: number; bevel?: number } = {}) {
  lining(a, d, depth, paint.deep);
  extrude(a, d, depth, paint, options);
}

/** A thick plate: its lit face `d` and the sides that show when it reaches `depth` away. */
export function plate(a: Art, d: string, depth: Point, paint: Ramp, px: number, options: { side?: Ramp; bevel?: number; inside?: () => void } = {}) {
  sides(a, d, depth, options.side ?? paint);
  mass(a, d, paint, px, options.inside);
}

/** A box with round corners. Its front is flat and its top and right side show, `depth` reaches up and to the right. */
export function box(a: Art, [x, y, w, h, r]: [x: number, y: number, w: number, h: number, r: number], [dx, dy]: Point, paint: Ramp, options: { px?: number; bevel?: number; side?: Ramp; inside?: () => void } = {}) {
  const { px = 9, bevel = 5, side = paint, inside } = options;
  const reach = Math.hypot(dx, dy);
  const [nx, ny] = [(dy / reach) * r, (-dx / reach) * r];
  const [cx, cy] = [x + w - r + dx, y + r + dy];
  const turn = r * 0.6 + 4;
  const id = a.def(
    (key) =>
      `<linearGradient id="${key}" gradientUnits="userSpaceOnUse" x1="${round(cx - turn)}" y1="${round(cy - turn)}" x2="${round(cx + turn)}" y2="${round(cy + turn)}"><stop offset="0" stop-color="${mix(side.base, side.light, 0.42)}"/><stop offset=".45" stop-color="${mix(side.base, side.deep, 0.2)}"/><stop offset="1" stop-color="${mix(side.deep, side.shade, 0.18)}"/></linearGradient>`,
  );
  const arc = (ex: number, ey: number) => `A${r} ${r} 0 0 1 ${round(ex)} ${round(ey)}`;
  a.flat(
    `M${round(x + r + nx)} ${round(y + r + ny)}l${round(dx)} ${round(dy)}${arc(x + r + dx, y + dy)}H${round(cx)}${arc(x + w + dx, cy)}V${round(y + h - r + dy)}${arc(x + w - r - nx + dx, y + h - r - ny + dy)}l${round(-dx)} ${round(-dy)}Z`,
    `url(#${id})`,
  );
  mass(a, roundRect(x, y, w, h, r), paint, px, inside);
  const e = bevel * 0.95;
  if (bevel) a.line(`M${x + e} ${y + h - r}V${y + r}A${r - e} ${r - e} 0 0 1 ${x + r} ${y + e}H${x + w - r}`, mix(paint.light, '#FFFFFF', 0.45), bevel, 0.75);
}

/** Maps the square from (0, 0) to (1, 1) onto four corners, given clockwise from the upper left. Far things get smaller. */
export function ground([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]: [Point, Point, Point, Point]): (u: number, v: number) => Point {
  const [ax, bx, cx] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3];
  const [ay, by, cy] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3];
  const det = ax * by - bx * ay;
  const g = (cx * by - bx * cy) / det;
  const h = (ax * cy - cx * ay) / det;
  return (u, v) => {
    const w = g * u + h * v + 1;
    return [round(((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w), round(((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w)];
  };
}

/* ---------- keys ---------- */

interface Key {
  x: number;
  y: number;
  w: number;
  row: number;
  /** Place in the row, from 0. */
  at: number;
}

/** Rows of keys as widths in key units. Shifted against each other, as on every real keyboard. */
const ROWS = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.7],
  [2.3, 1, 1, 1, 1, 1, 1, 1, 1, 2.2],
  [1.3, 1.3, 1.3, 5, 1.2, 1.2, 1.2],
];

const layout = (rows: number[][]): Key[] =>
  rows.flatMap((widths, row) => {
    let x = 0;
    return widths.map((w, at) => ({ x: (x += w) - w, y: row, w, row, at }));
  });

/** The rubber band around some points. */
function hull(points: Point[]): Point[] {
  const sorted = [...points].sort(([ax, ay], [bx, by]) => ax - bx || ay - by);
  const half = (list: Point[]) => {
    const chain: Point[] = [];
    for (const p of list) {
      while (chain.length > 1) {
        const [[ax, ay], [bx, by]] = chain.slice(-2);
        if ((bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax) > 0) break;
        chain.pop();
      }
      chain.push(p);
    }
    return chain.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/**
 * Key caps that stand on a board. `to` places a point of the board, counted in key units, in the picture.
 * `lift` is the height of a cap and `soft` the width of its round corners, both in px.
 */
function keycaps(a: Art, keys: Key[], to: (x: number, y: number) => Point, options: { lift: number; soft: number; gap?: number; paint: (key: Key) => Ramp }) {
  const { lift, soft, gap = 0.1, paint } = options;
  const layers = new Map<Ramp, [string, string, string]>();
  const path = (points: Point[]) => `M${points.map((p) => p.map(round).join(' ')).join('L')}Z`;
  for (const key of keys) {
    const corners = (inset: number, up: number) =>
      ([[key.x + inset, key.y + inset], [key.x + key.w - inset, key.y + inset], [key.x + key.w - inset, key.y + 1 - inset], [key.x + inset, key.y + 1 - inset]] as const).map(([x, y]): Point => {
        const [px, py] = to(x, y);
        return [px, py - up];
      });
    const ramp = paint(key);
    const [side, top, dish] = layers.get(ramp) ?? ['', '', ''];
    layers.set(ramp, [side + path(hull([...corners(gap, 0), ...corners(gap, lift)])), top + path(corners(gap + 0.02, lift)), dish + path(corners(gap + 0.13, lift + lift * 0.12))]);
  }
  const all = [...layers];
  const paintAll = (index: number, color: (ramp: Ramp) => string, width: number) => {
    for (const [ramp, d] of all) a.raw(`<path d="${d[index]}" fill="${color(ramp)}" stroke="${color(ramp)}" stroke-width="${width}" stroke-linejoin="round"/>`);
  };
  paintAll(0, (r) => r.deep, soft);
  paintAll(1, (r) => r.base, soft);
  paintAll(2, (r) => mix(r.base, r.light, 0.62), soft);
}

/* ---------- pictures on screens and on paper ---------- */

/** Light that falls across glass. Draw it inside the clip of a screen that is `w` wide and `h` high. */
export function sheen(a: Art, w: number, h: number, strength = 1) {
  a.flat(`M${w * 0.34} -9L${w * 0.6} -9L${w * 0.16} ${h + 9}L${w * -0.1} ${h + 9}Z`, '#FFFFFF', 0.13 * strength);
  a.flat(`M${w * 0.66} -9L${w * 0.73} -9L${w * 0.29} ${h + 9}L${w * 0.22} ${h + 9}Z`, '#FFFFFF', 0.13 * strength);
}

/** A tree is a One that carries a Zero. */
function tree(a: Art, x: number, y: number, s: number) {
  a.line(`M${x} ${y}L${x} ${y - 30 * s}`, RAMPS.bark.base, 8 * s);
  a.ball(x, y - 46 * s, 23 * s, 25 * s, 'forest', { shade: 0.12, gloss: false });
}

/** A sunny meadow in a box of 300 by 190. */
function meadow(a: Art) {
  const { yellow, leaf, lime, snow } = RAMPS;
  a.flat(rect(-9, -9, 318, 208, 0), a.linear([[0, '#66BDFB'], [0.75, '#D3F0FF']]));
  a.dot(70, 58, 62, 62, glow(a, '#FFF6C2', 0.9));
  a.ball(70, 58, 29, 29, yellow, { gloss: false, shade: 0.1 });
  mass(a, puffs([[196, 66, 14], [216, 56, 22], [242, 60, 18], [258, 68, 12]]), snow, 5);
  mass(a, 'M-20 158C40 92 130 88 210 150C240 172 330 180 330 180L330 230L-20 230Z', { ...lime, base: '#A5DB62', deep: '#6DB94F' }, 7);
  tree(a, 236, 146, 0.92);
  mass(a, 'M-20 176C60 176 110 176 170 156C220 140 270 132 330 142L330 230L-20 230Z', leaf, 7);
  tree(a, 62, 180, 1.15);
}

export default [
  object('computer', (a) => {
    a.group('translate(16 14) scale(.945)', () => {
      const { blue, turquoise, red, yellow, snow } = RAMPS;
      const at = space(258, 378, 12, 16);
      // The tower stands behind the screen.
      a.group(wall(at, 96, 292, 0), () => {
        box(a, [0, 0, 106, 292, 22], inward(at, 176), blue, { px: 7, bevel: 5 });
        mass(a, roundRect(13, 15, 80, 262, 14), NIGHT, 5);
        a.flat(roundRect(25, 32, 56, 14, 7) + roundRect(25, 58, 56, 14, 7), NIGHT.shade);
        a.dot(73, 39, 2.8, 2.8, turquoise.light);
        a.dot(73, 65, 2.8, 2.8, yellow.base);
        a.dot(53, 122, 34, 34, glow(a, turquoise.base, 0.7));
        a.ring(53, 122, 20, 20, 7, 'turquoise');
        a.line([0, 1, 2, 3, 4].map((i) => `M30 ${184 + i * 17}H76`).join(''), NIGHT.shade, 7);
      });
      // Foot and neck, then the screen.
      const foot = warp(disc(0, 0, 88, 66), (x, z) => at(-62 + x, 0, 40 + z));
      plate(a, put(foot, 0, -9), [0, 9], RAMPS.metal, 5);
      a.group(wall(at, -84, 92, 26), () => mass(a, roundRect(0, 0, 46, 96, 6), RAMPS.metal, 6, () => a.flat('M0 0H46V44H0Z', a.linear([[0, NIGHT.base, 0.6], [1, NIGHT.base, 0]]))));
      a.group(wall(at, -230, 322, 44), () => {
        box(a, [0, 0, 334, 250, 28], inward(at, 30), blue, { px: 8, bevel: 5 });
        a.flat(roundRect(12, 12, 310, 198, 19), blue.shade);
        a.clip(roundRect(15, 15, 304, 192, 16), () => {
          a.group('translate(15 15) scale(1.0134 1.0106)', () => meadow(a));
          a.group('translate(15 15)', () => sheen(a, 304, 192));
        });
        a.dot(167, 230, 8, 8, '#FFFFFF', 0.95);
      });
      // Keyboard and mouse lie in front. The keyboard stands on two feet, so its far edge is higher.
      const key = (u: number, v: number): Point => at(-210 + u, 10 + 30 * (1 - v / 108), 126 + v);
      plate(a, warp(rect(0, 0, 300, 108, 14), key), [0, 10], snow, 3);
      keycaps(a, layout([[1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [1.5, 1, 1, 1, 1, 1, 1, 1, 1.5], [2, 1, 1, 1, 1, 1, 1, 2], [1.6, 1.4, 4, 1.4, 1.6]]), (x, y) => key(9 + x * 28.2, 9 + y * 22.6), { lift: 4, soft: 3, gap: 0.12, paint: () => blue });
      const [x, y] = at(152, 0, 178);
      a.tube(`M${x + 6} ${y - 24}C${x + 14} ${y - 44} ${x + 44} ${y - 44} ${x + 52} ${y - 62}`, 7, NIGHT, { gloss: false });
      a.flat(disc(x, y, 37, 25), red.shade);
      mass(a, `M${x - 37} ${y - 4}C${x - 37} ${y - 30} ${x - 18} ${y - 42} ${x + 3} ${y - 42}C${x + 24} ${y - 42} ${x + 37} ${y - 26} ${x + 37} ${y - 4}C${x + 37} ${y + 12} ${x + 20} ${y + 20} ${x} ${y + 20}C${x - 20} ${y + 20} ${x - 37} ${y + 12} ${x - 37} ${y - 4}Z`, red, 5, () => a.line(`M${x - 40} ${y - 12}Q${x} ${y - 2} ${x + 40} ${y - 16}M${x + 4} ${y - 44}L${x + 2} ${y - 8}`, red.shade, 3.4, 0.6));
      a.pill(x - 3, y - 35, 11, 20, 'yellow', { gloss: false });
      a.shine(x - 18, y - 24, 9, 4, -36, 0.8);
    });
  }),

  object('laptop', (a) => {
    const { coral, yellow, turquoise, snow, orange } = RAMPS;
    // The lid.
    box(a, [74, 46, 360, 268, 28], [9, -8], STEEL, { px: 7, bevel: 5 });
    a.flat(roundRect(86, 58, 336, 250, 18), INK);
    a.dot(254, 69, 3.6, 3.6, '#5A6BB0');
    a.group('translate(98 80)', () => {
      a.clip(roundRect(0, 0, 312, 208, 8), () => {
        a.flat('M0 0H312V208H0Z', a.radial([[0, '#9A78F8'], [0.55, '#6242CF'], [1, '#3F2A9A']], 0.42, 0.4, 0.75));
        for (const [x, y, r] of [[40, 40, 3.4], [92, 24, 2.4], [128, 62, 2.8], [22, 108, 2.4], [60, 150, 3.4], [220, 22, 2.8], [286, 54, 3.4], [196, 168, 2.6]] as const) a.dot(x, y, r, r, '#FFFFFF', 0.85);
        for (const [x, y, size] of [[70, 92, 14], [240, 78, 11]] as const) a.flat(star(x, y, size, size * 0.5, 5, -80, 0.4), yellow.base);
        // A planet: the far half of its ring, the ball, the near half.
        const ring = (way: number) => a.line(put(`M-74 0C-74 ${22 * way} 74 ${22 * way} 74 0`, 256, 164, -18), way < 0 ? yellow.base : yellow.light, 10);
        ring(-1);
        a.ball(256, 164, 45, 45, turquoise, { shade: 0.12 });
        ring(1);
        // A rocket.
        const r = (d: string) => put(d, 148, 106, 38, 1.04);
        a.solid(r('M-12 52C-22 74 -8 92 0 104C8 92 22 74 12 52Z'), yellow);
        a.solid(r('M-22 14C-46 26 -48 52 -44 66C-36 54 -26 50 -14 50Z'), coral);
        a.solid(r('M22 14C46 26 48 52 44 66C36 54 26 50 14 50Z'), coral);
        a.solid(r('M0 -76C30 -52 38 -10 22 52C10 58 -10 58 -22 52C-38 -10 -30 -52 0 -76Z'), snow, { inside: () => a.flat(r('M-40 -90L40 -90L40 -38C16 -30 -16 -30 -40 -38Z'), orange.base) });
        a.ball(...toPoint(r('M0 -8')), 15, 15, 'blue', { gloss: false });
        sheen(a, 312, 208, 0.9);
      });
    });
    // The part with the keys, seen in perspective.
    const deck = facet([[80, 314, 6], [428, 314, 6], [490, 432, 28], [18, 432, 28]]);
    sides(a, deck, [0, 24], { ...STEEL, light: '#D9E1F7', base: '#A9B7E2', deep: '#7F8EC4' });
    a.solid(deck, STEEL, { shade: 0 });
    a.flat(roundRect(150, 306, 208, 14, 6), INK);
    const to = ground([[80, 314], [428, 314], [490, 432], [18, 432]]);
    a.flat(warp(rect(0.05, 0.11, 0.9, 0.55, 0.03), to), mix(STEEL.base, STEEL.deep, 0.6));
    keycaps(a, layout(ROWS), (x, y) => to(0.066 + (x / 12.5) * 0.868, 0.135 + (y / 5) * 0.51), { lift: 2.6, soft: 2, gap: 0.12, paint: () => NIGHT });
    a.flat(warp(rect(0.35, 0.72, 0.3, 0.2, 0.03), to), mix(STEEL.base, STEEL.deep, 0.5));
    a.flat(put(warp(rect(0.355, 0.735, 0.29, 0.18, 0.025), to), 0, 1), '#F1F5FF');
    a.line('M30 420C32 426 38 430 48 430L460 430', '#FFFFFF', 4, 0.75);
    a.flat(facet([[208, 433, 3], [300, 433, 3], [292, 443, 5], [216, 443, 5]]), STEEL.shade, 0.55);
  }),

  object('tablet', (a) => {
    const { purple, coral, yellow, leaf, blue, turquoise, pink } = RAMPS;
    const at = (d: string) => put(d, 242, 234, -7);
    carve(a, at(rect(-210, -154, 420, 308, 42)), [9, 13], purple, { shade: 0.035, bevel: 6 });
    a.flat(at(rect(-194, -138, 388, 276, 28)), INK);
    a.group('translate(242 234) rotate(-7) translate(-172 -122)', () => {
      a.clip(roundRect(0, 0, 344, 244, 14), () => {
        a.flat('M0 0H344V244H0Z', '#FFFCF5');
        a.flat('M0 0H58V244H0Z', '#E9E2FB');
        [coral, yellow, leaf, turquoise, blue].forEach((paint, i) => {
          if (i === 0) a.dot(29, 30 + i * 46, 21, 21, '#FFFFFF');
          a.ball(29, 30 + i * 46, 15, 15, paint, { gloss: false, shade: 0.12 });
        });
        // A flower that a child has just painted.
        a.solid('M58 214C130 190 260 188 350 206V260H58Z', leaf, { shade: 0 });
        a.line('M178 212C182 178 176 152 180 118', leaf.deep, 11);
        a.solid('M180 186C196 156 226 154 238 158C232 182 206 194 180 186Z', leaf, { shade: 0.1 });
        for (let i = 0; i < 6; i++) a.solid(put('M0 0C-27 -14 -27 -50 0 -54C27 -50 27 -14 0 0Z', 180, 92, i * 60), pink, { shade: 0.08 });
        a.ball(180, 92, 20, 20, yellow, { gloss: false });
        sheen(a, 344, 244, 2);
      });
    });
    // The pen and its shade on the glass.
    const pen = (d: string) => put(d, 316, 306, 47);
    a.clip(at(rect(-210, -154, 420, 308, 42)), () => a.group('translate(-9 10)', () => a.flat(pen(facet([[2, -3, 2], [36, -17, 4], [150, -17, 4], [150, 17, 4], [36, 17, 4], [2, 3, 2]])), INK, 0.2)));
    mass(a, pen(facet([[0, -4, 2], [38, -19, 4], [38, 19, 4], [0, 4, 2]])), NIGHT, 5);
    mass(a, pen(facet([[34, -20, 5], [208, -20, 5], [208, 20, 5], [34, 20, 5]])), STEEL, 9);
    a.line(pen('M58 -9L178 -9'), '#FFFFFF', 7, 0.95);
    mass(a, pen(facet([[198, -22, 5], [232, -21, 15], [232, 21, 15], [198, 22, 5]])), yellow, 8);
  }),

  object('mouse', (a) => {
    const { red, yellow } = RAMPS;
    const at = (d: string) => put(d, 224, 304, 24);
    // The cable comes out between the two buttons.
    a.tube('M284 170C318 96 352 60 392 78C440 100 420 170 452 204', 16, NIGHT);
    mass(a, put(rect(-15, -30, 30, 40, 10), 284, 172, 24), NIGHT, 4);
    const body = 'M0 -168C62 -168 104 -140 112 -84C118 -40 122 30 114 74C102 136 56 168 0 168C-56 168 -102 136 -114 74C-122 30 -118 -40 -112 -84C-104 -140 -62 -168 0 -168Z';
    mass(a, put(at(body), 7, 16), NIGHT, 12);
    mass(a, at(body), red, 17, () => {
      a.line(at('M-128 -22C-70 6 70 6 128 -22M0 -180L0 -2'), red.shade, 8, 0.6);
      a.line(at('M-128 -15C-70 13 70 13 128 -15M7 -180L7 -8'), '#FFFFFF', 4, 0.4);
    });
    mass(a, at(rect(-27, -138, 54, 100, 27)), NIGHT, 5);
    mass(a, at(rect(-16, -127, 32, 78, 16)), yellow, 6, () => a.line(at('M-20 -110L20 -110M-20 -96L20 -96M-20 -82L20 -82M-20 -68L20 -68'), yellow.shade, 5, 0.55));
    a.shine(158, 212, 16, 38, 30, 0.7);
    a.shine(134, 272, 7, 13, 18, 0.55);
  }),

  object('keyboard', (a) => {
    const { snow, coral, yellow, turquoise, purple } = RAMPS;
    const at = space(256, 246, 20, 56);
    const board = warp(rect(-216, -104, 432, 208, 29), (x, z) => at(x, 26, z));
    sides(a, board, way(at, 0, -34, 0), purple);
    mass(a, board, purple, 7);
    a.flat(warp(rect(-202, -90, 404, 180, 17), (x, z) => at(x, 26, z)), purple.shade, 0.55);
    const rows = [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1.7], [2.3, 1, 1, 1, 1, 1, 1, 1, 2.2], [1.4, 1.3, 5, 1.3, 1.2, 1.3]];
    keycaps(a, layout(rows), (x, y) => at(-198 + x * 34.4, 26, -85.5 + y * 34.2), {
      lift: 12,
      soft: 6,
      gap: 0.13,
      paint: (key) => (key.row === 0 && key.at === 0 ? yellow : key.row === 2 && key.at === 9 ? coral : key.row === 4 && key.at === 2 ? turquoise : snow),
    });
  }),

  object('printer', (a) => {
    const { turquoise, coral, yellow, leaf } = RAMPS;
    const paper: Ramp = { light: '#FFFFFF', base: '#EAF0FF', deep: '#B9C8EE', shade: '#8FA1D6' };
    // Paper waits in the back.
    mass(a, facet([[126, 72, 18], [386, 72, 18], [398, 220, 4], [114, 220, 4]]), NIGHT, 9);
    mass(a, facet([[148, 32, 8], [364, 32, 8], [374, 220, 4], [138, 220, 4]]), paper, 7);
    // Lid and body.
    mass(a, facet([[88, 160, 30], [424, 160, 30], [480, 252, 34], [32, 252, 34]]), NIGHT, 8);
    mass(a, facet([[32, 214, 24], [480, 214, 24], [474, 418, 44], [38, 418, 44]]), STEEL, 14, () => {
      a.flat('M0 372H512V430H0Z', STEEL.deep, 0.4);
      a.line('M0 372H512', STEEL.shade, 4, 0.35);
    });
    a.pill(70, 240, 104, 28, turquoise);
    for (const [x, paint] of [[344, leaf], [382, yellow], [420, coral]] as const) a.ball(x, 254, 13, 13, paint, { gloss: false, shade: 0.12 });
    // The printed sheet comes out of the slot.
    a.flat(roundRect(92, 288, 328, 48, 24), NIGHT.shade);
    a.flat(roundRect(98, 294, 316, 38, 19), NIGHT.deep);
    mass(a, 'M126 312L386 312L408 474C302 486 210 486 104 474Z', { ...paper, light: '#F3F7FF' }, 6, () => {
      a.group('translate(130 316) scale(.84)', () => a.clip(roundRect(0, 11, 300, 166, 12), () => meadow(a)));
      a.flat('M90 300H420V334H90Z', a.linear([[0, NIGHT.shade, 0.55], [1, NIGHT.shade, 0]]));
    });
  }),

  object('headphones', (a) => {
    const { pink, yellow } = RAMPS;
    // The band: a padding under a round shell.
    a.line('M110 270C108 34 404 34 402 270', NIGHT.deep, 34);
    a.line('M107 270C105 28 401 28 399 270', NIGHT.base, 28);
    a.raw(`<path d="M113 262C113 37 393 37 393 262" fill="none" stroke="${NIGHT.light}" stroke-width="4" stroke-dasharray="10 11" stroke-linecap="round" opacity=".75"/>`);
    bars(a, [['M80 296C74 -26 438 -26 432 296', 44]], pink);
    // Seen from the front: slider, cushion towards the ear, shell and a cap on the outside, all mirrored.
    for (const side of [-1, 1]) {
      const part = (from: number, to: number, y: number, h: number, r: number, paint: Ramp, px: number, inside?: () => void) =>
        mass(a, roundRect(side < 0 ? 256 - to : 256 + from, y, to - from, h, r), paint, px, inside);
      part(156, 194, 216, 74, 12, STEEL, 6);
      part(204, 236, 302, 92, 16, yellow, 6);
      part(74, 142, 262, 180, 34, NIGHT, 10);
      // The shell has two halves, so a groove runs around it next to the cushion.
      part(126, 220, 246, 212, 46, pink, 13, () => {
        a.line(`M${256 + side * 153} 240V464`, pink.deep, 5, 0.75);
        a.line(`M${256 + side * 153 + 5} 240V464`, pink.light, 4, 0.6);
      });
    }
    a.shine(57, 302, 8, 32, 6, 0.65);
    a.shine(434, 300, 8, 28, 6, 0.5);
  }),

  object('camera', (a) => {
    const { turquoise, coral, yellow, sky } = RAMPS;
    // On top: release button, finder with its flash, dial.
    mass(a, roundRect(96, 104, 58, 40, 8), STEEL, 5);
    mass(a, roundRect(86, 82, 78, 40, 18), coral, 7);
    mass(a, roundRect(362, 92, 80, 56, 14), STEEL, 7, () => a.line('M376 88V150M390 88V150M404 88V150M418 88V150', STEEL.deep, 4, 0.8));
    mass(a, facet([[186, 60, 28], [326, 60, 28], [356, 170, 8], [156, 170, 8]]), turquoise, 10);
    const body = roundRect(28, 124, 456, 314, 60);
    mass(a, body, turquoise, 17, () => {
      a.flat('M0 210H512V360H0Z', a.linear([[0, mix(NIGHT.base, NIGHT.light, 0.45)], [0.35, NIGHT.base], [1, NIGHT.deep]], 12));
      a.line('M0 208H512', turquoise.deep, 6, 0.7);
      a.line('M0 363H512', turquoise.light, 5, 0.55);
      dusk(a, body, 17, NIGHT.shade, 0.24);
    });
    mass(a, roundRect(204, 84, 104, 46, 16), { light: '#FFFFFF', base: '#DDF3FF', deep: '#8FC7F2', shade: sky.shade }, 5);
    a.line('M226 120L244 92M250 120L268 92M274 120L292 92', '#8FC7F2', 4, 0.6);
    // The lens: a metal ring, a ring to turn, glass.
    a.ball(256, 292, 136, 136, STEEL, { gloss: false, shade: 0.06 });
    a.ball(256, 292, 116, 116, NIGHT, { gloss: false, shade: 0.05 });
    let notches = '';
    for (let i = 0; i < 40; i++) notches += `M${round(256 + 100 * Math.cos(rad(i * 9)))} ${round(292 + 100 * Math.sin(rad(i * 9)))}L${round(256 + 111 * Math.cos(rad(i * 9)))} ${round(292 + 111 * Math.sin(rad(i * 9)))}`;
    a.line(notches, NIGHT.shade, 5, 0.75);
    a.ball(256, 292, 92, 92, NIGHT, { gloss: false, shade: 0.05 });
    a.dot(256, 292, 80, 80, INK);
    a.dot(256, 292, 70, 70, a.radial([[0, '#9CC2FF'], [0.3, '#3F7BF2'], [0.7, '#2A3FA6'], [1, '#141C42']], 0.62, 0.68, 0.72));
    a.dot(256, 292, 34, 34, INK, 0.45);
    a.shine(226, 258, 26, 14, -38, 0.92);
    a.shine(290, 328, 10, 8, -38, 0.6);
    a.ball(436, 176, 13, 13, yellow, { gloss: false, shade: 0.12 });
  }),

  object('phone', (a) => {
    a.group('translate(9 10) scale(.96)', () => {
      const { coral, yellow, leaf, turquoise, pink, orange, purple, sky, snow } = RAMPS;
      const at = (d: string) => put(d, 250, 250, 8);
      // Buttons on the edge, then the case and the glass.
      mass(a, at(rect(114, -112, 21, 46, 8) + rect(114, -54, 21, 78, 8)), { ...yellow, base: yellow.deep, deep: yellow.shade }, 4);
      carve(a, at(rect(-117, -227, 234, 454, 52)), [9, 11], yellow, { shade: 0.03, bevel: 6 });
      a.flat(at(rect(-104, -214, 208, 428, 40)), INK);
      a.group('translate(250 250) rotate(8) translate(-96 -206)', () => {
        a.clip(roundRect(0, 0, 192, 412, 33), () => {
          a.flat('M0 0H192V412H0Z', a.radial([[0, '#86AEFF'], [0.6, '#3F6BE8'], [1, '#2744B0']], 0.36, 0.3, 0.9));
          const app = (x: number, y: number, paint: Ramp, d: string) => {
            a.ball(x, y, 24, 24, paint, { gloss: false, shade: 0.08 });
            a.flat(put(d, x, y), '#FFFFFF', 0.95);
          };
          const icons = {
            heart: 'M0 13C-18 1 -14 -12 -7 -12C-3 -12 0 -8 0 -6C0 -8 3 -12 7 -12C14 -12 18 1 0 13Z',
            star: put(star(0, 0, 14, 7, 5, -90, 0.3), 0, 0),
            zero: disc(0, 0, 12) + disc(0, 0, 6, 6, -1),
            one: rect(-4, -13, 8, 26, 4),
            play: facet([[-7, -12, 4], [13, 0, 4], [-7, 12, 4]]),
            drop: 'M0 -14C6 -5 10 0 10 5C10 11 5 14 0 14C-5 14 -10 11 -10 5C-10 0 -6 -5 0 -14Z',
            bubble: `${rect(-13, -11, 26, 18, 8)}M-7 4L3 6L-7 13Z`,
            bars: rect(-12, 0, 6, 12, 3) + rect(-3, -6, 6, 18, 3) + rect(6, -13, 6, 25, 3),
            bloom: [0, 72, 144, 216, 288].map((t) => put(disc(0, -8, 5.4, 6.4), 0, 0, t)).join(''),
          };
          const rows: [Ramp, keyof typeof icons][][] = [[[coral, 'heart'], [yellow, 'star'], [leaf, 'bubble']], [[orange, 'play'], [turquoise, 'zero'], [purple, 'one']], [[pink, 'bloom'], [sky, 'drop'], [coral, 'bars']]];
          rows.forEach((row, j) => row.forEach(([paint, name], i) => app(39 + i * 57, 86 + j * 64, paint, icons[name])));
          a.flat(roundRect(11, 318, 170, 66, 33), '#FFFFFF', 0.28);
          ([[leaf, 'one'], [snow, 'heart'], [yellow, 'zero']] as const).forEach(([paint, name], i) => {
            a.ball(43 + i * 53, 351, 23, 23, paint, { gloss: false, shade: 0.08 });
            a.flat(put(icons[name], 43 + i * 53, 351), paint === snow ? coral.base : '#FFFFFF', 0.95);
          });
          a.line('M72 399H120', '#FFFFFF', 5, 0.85);
          sheen(a, 192, 412);
        });
        a.dot(96, 24, 8, 8, INK);
        a.dot(94, 22, 2.6, 2.6, '#5A6BB0');
      });
    });
  }),

  object('speaker', (a) => {
    const { orange, yellow } = RAMPS;
    const at = space(236, 448, 24, 14);
    a.group(wall(at, -128, 424, 60), () => {
      box(a, [0, 0, 266, 424, 36], inward(at, 158), orange, { px: 11, bevel: 6 });
      const cone = (x: number, y: number, r: number) => {
        a.dot(x + r * 0.03, y + r * 0.06, r * 1.05, r * 1.05, orange.shade, 0.55);
        a.ball(x, y, r, r, STEEL, { gloss: false, shade: 0.06 });
        a.ball(x, y, r * 0.87, r * 0.87, NIGHT, { gloss: false, shade: 0.05 });
        a.dot(x, y, r * 0.71, r * 0.71, NIGHT.shade);
        a.dot(x + r * 0.01, y + r * 0.02, r * 0.68, r * 0.68, a.linear([[0, '#1B2450'], [0.55, '#35438A'], [1, '#6474C2']], 50));
        a.ball(x, y, r * 0.29, r * 0.29, yellow, { shade: 0.12 });
      };
      cone(133, 100, 64);
      cone(133, 284, 108);
      for (const [x, y] of [[32, 32], [234, 32], [32, 392], [234, 392]] as const) a.ball(x, y, 9, 9, { ...orange, base: orange.deep, deep: orange.shade }, { gloss: false, shade: 0.14 });
    });
  }),

  object('usb-key', (a) => {
    const { leaf, yellow } = RAMPS;
    const at = (d: string) => put(d, 264, 262, -38);
    // The metal plug goes into the computer.
    carve(a, at(rect(100, -54, 132, 108, 9)), [9, 13], STEEL, { shade: 0.06, bevel: 5 });
    for (const y of [-32, 10]) {
      a.flat(at(rect(158, y, 28, 23, 4)), NIGHT.shade);
      a.flat(at(rect(163, y + 5, 23, 18, 3)), NIGHT.base);
    }
    // A ring goes through the hole. Its near half is drawn again over the body.
    const loop = at(disc(-214, 0, 48));
    a.tube(loop, 15, STEEL);
    carve(a, at(rect(-214, -78, 322, 156, 58) + disc(-166, 0, 25, 25, -1)), [10, 15], leaf, { shade: 0.06, bevel: 6 });
    mass(a, at(disc(-167, 0, 43) + disc(-166, 0, 24, 24, -1)), { ...leaf, light: '#D6F3A4', base: '#8BDB6E' }, 5);
    mass(a, at(rect(-98, -34, 156, 68, 34)), { ...leaf, light: '#D6F3A4', base: '#8BDB6E' }, 6);
    a.flat(at(disc(82, 0, 10)), yellow.base);
    a.clip(at('M-300 -90L-150 -90L-150 0L-300 0Z'), () => a.tube(loop, 15, STEEL));
  }),
];
