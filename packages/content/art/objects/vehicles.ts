/**
 * Vehicles. All of them drive, sail or fly to the right, and we see them from the side and a little from the
 * front and from above. Every one has its own colour and its own outline. What rolls on four wheels shows the
 * two on the near side.
 */
import { oval } from './animals-wild.ts';
import { object } from '../define.ts';
import { put, rad, round, type Point } from './fruits.ts';
import { bars, facet, mass } from './nature.ts';
import { Art, mix, RAMPS, type Ramp } from '../../../art/src/kit.ts';

/* ---------- materials ---------- */

const RUBBER: Ramp = { light: '#7483C9', base: '#333F80', deep: '#232D66', shade: '#161D45' };
export const NIGHT: Ramp = { light: '#7483C9', base: '#3A4890', deep: '#27326E', shade: '#171F48' };
export const STEEL: Ramp = { light: '#FFFFFF', base: '#D5DEF5', deep: '#9CABDA', shade: '#56639A' };
const PEARL: Ramp = { light: '#FFFFFF', base: '#EAF0FF', deep: '#B6C6EF', shade: '#8C9FD6' };
const LAMP: Ramp = { light: '#FFFFFF', base: '#FFE68A', deep: '#F7B733', shade: '#D9861A' };

/* ---------- depth ---------- */

type Curve = [from: Point, b: Point, c: Point, to: Point];

/** The way across a vehicle, from its near side to its far side, as it looks from here. */
const AWAY: Point = [56, -19];

const between = ([ax, ay]: Point, [bx, by]: Point, t: number): Point => [ax + (bx - ax) * t, ay + (by - ay) * t];

/** The curves of one closed path made of absolute M, L, C, Q and Z commands. */
function curvesOf(d: string): Curve[] {
  const curves: Curve[] = [];
  let from: Point = [0, 0];
  let start = from;
  for (const [, command, rest] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const points = [...rest.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]): Point => [Number(x), Number(y)]);
    if (command === 'M') {
      from = start = points[0];
      continue;
    }
    const to = points.at(-1) ?? start;
    const [b, c] = command === 'C' ? points : command === 'Q' ? [between(from, points[0], 2 / 3), between(to, points[0], 2 / 3)] : [between(from, to, 1 / 3), between(from, to, 2 / 3)];
    if (Math.hypot(to[0] - from[0], to[1] - from[1]) > 0.2) curves.push([from, b, c, to]);
    from = to;
  }
  return curves;
}

/** Cuts a curve where it runs along `away`, because one part of it shows its side there and the other part hides it. */
function cut(curve: Curve, [vx, vy]: Point): Curve[] {
  const [k0, k1, k2] = [0, 1, 2].map((i) => (curve[i + 1][0] - curve[i][0]) * vy - (curve[i + 1][1] - curve[i][1]) * vx);
  const [a, b] = [k0 - 2 * k1 + k2, 2 * (k1 - k0)];
  const root = Math.sqrt(Math.max(0, b * b - 4 * a * k0));
  const t = (Math.abs(a) < 1e-6 ? [-k0 / b] : [(-b - root) / (2 * a), (-b + root) / (2 * a)]).find((value) => value > 0.02 && value < 0.98);
  if (t === undefined || b * b < 4 * a * k0) return [curve];
  const [p, q, r] = [0, 1, 2].map((i) => between(curve[i], curve[i + 1], t));
  const [s, u] = [between(p, q, t), between(q, r, t)];
  const middle = between(s, u, t);
  return [[curve[0], p, s, middle], [middle, u, r, curve[3]]];
}

/** The colour of a surface by where it faces: 0 is up to the sky, 90 to the right, away from the sun. */
const facing = (r: Ramp, turn: number) => (turn < 42 ? mix(mix(r.base, r.light, 0.62), r.base, Math.max(0, turn) / 42) : mix(r.base, r.deep, Math.min(1, (turn - 42) / 48)));

type Stop = [at: number, color: string];

/** Leaves out the stops of a gradient that lie on the way between their neighbours anyway. */
function thin(stops: Stop[]): Stop[] {
  const [[a, from], [b, to]] = [stops[0], stops.at(-1)!];
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const off = stops.map(([at, color]) => {
    const way = rgb(mix(from, to, b === a ? 0 : (at - a) / (b - a)));
    return Math.max(...rgb(color).map((value, i) => Math.abs(value - way[i])));
  });
  const far = off.indexOf(Math.max(...off.slice(1, -1)), 1);
  return stops.length > 2 && off[far] > 4 ? [...thin(stops.slice(0, far + 1)).slice(0, -1), ...thin(stops.slice(far))] : [stops[0], stops.at(-1)!];
}

/**
 * The sides of a thick shape: everything between its near face `d` and the same face further `away`. A side is
 * lit by where it faces, and round corners change from light to dark without a step. Draw the near face on top.
 */
function sides(a: Art, d: string, paint: Ramp, away = AWAY) {
  const [vx, vy] = away;
  const reach = Math.hypot(vx, vy);
  const [wx, wy] = [-vy / reach, vx / reach];
  const pieces = curvesOf(d).flatMap((curve) => cut(curve, away));
  const turning = pieces.reduce((sum, [[x0, y0], , , [x1, y1]]) => sum + x0 * y1 - x1 * y0, 0) < 0 ? -1 : 1;
  const heading = ([p, b, c, q]: Curve, t: number): Point => {
    const [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return [0, 1].map((i) => (u * (b[i] - p[i]) + v * (c[i] - b[i]) + w * (q[i] - c[i])) * turning) as Point;
  };
  const shows = (piece: Curve) => {
    const [mx, my] = heading(piece, 0.5);
    return my * vx - mx * vy > 0.01;
  };
  const first = pieces.findIndex((piece) => !shows(piece));
  const chains: Curve[][] = [[]];
  for (const piece of [...pieces.slice(first), ...pieces.slice(0, first)]) {
    if (shows(piece)) chains.at(-1)!.push(piece);
    else if (chains.at(-1)!.length) chains.push([]);
  }
  for (const chain of chains.filter((list) => list.length)) {
    const at = (p: Point, share: number) => `${round(p[0] + vx * share)} ${round(p[1] + vy * share)}`;
    const straight = ([p, b, , q]: Curve) => Math.abs((b[0] - p[0]) * (q[1] - p[1]) - (b[1] - p[1]) * (q[0] - p[0])) < 0.5;
    // The near edge starts a little inside the face, so that no light comes through the joint.
    const there = chain.map((piece) => (straight(piece) ? `L${at(piece[3], -0.06)}` : `C${at(piece[1], -0.06)} ${at(piece[2], -0.06)} ${at(piece[3], -0.06)}`)).join('');
    const back = [...chain].reverse().map((piece) => (straight(piece) ? `L${at(piece[0], 1)}` : `C${at(piece[2], 1)} ${at(piece[1], 1)} ${at(piece[0], 1)}`)).join('');
    const across = ([x, y]: Point) => x * wx + y * wy;
    const [from, to] = [across(chain[0][0]), across(chain.at(-1)![3])];
    const stops: Stop[] = [];
    for (const piece of chain)
      for (const t of straight(piece) ? [0, 1] : [0, 0.5, 1]) {
        const [mx, my] = heading(piece, t);
        const place = t === 0.5 ? across(between(between(piece[0], piece[3], 0.5), between(piece[1], piece[2], 0.5), 0.75)) : across(piece[t * 3]);
        stops.push([Math.round(((place - from) / (to - from)) * 1000) / 1000, facing(paint, (Math.atan2(my, mx) * 180) / Math.PI)]);
      }
    const id = a.def((key) => `<linearGradient id="${key}" gradientUnits="userSpaceOnUse" x1="${round(wx * from)}" y1="${round(wy * from)}" x2="${round(wx * to)}" y2="${round(wy * to)}">${thin(stops).map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join('')}</linearGradient>`);
    a.flat(`M${at(chain[0][0], -0.06)}${there}L${at(chain.at(-1)![3], 1)}${back}Z`, `url(#${id})`);
  }
}

/** Paints an area of a shape in another colour, in the same light as the rest of it. */
type Coat = (area: string, paint: Ramp) => void;

/** The same volume as `mass`. The outline is written down only once, and `coat` paints stripes that keep the shade. */
export function hull(a: Art, d: string, paint: Ramp, px: number, inside?: (coat: Coat) => void) {
  const shape = a.def((key) => `<path id="${key}" d="${d}"/>`);
  const edge = a.def((key) => `<clipPath id="${key}"><use href="#${shape}"/></clipPath>`);
  const layer = (color: string, share: number) => `<use href="#${shape}" fill="${color}"${share ? ` transform="translate(${round(-px * share)} ${round(-px * share * 1.15)})"` : ''}/>`;
  const layers = (r: Ramp) => layer(r.deep, 0) + layer(mix(r.deep, r.base, 0.55), 0.55) + layer(a.volume(r), 1);
  a.raw(`<g clip-path="url(#${edge})">${layers(paint)}`);
  inside?.((area, other) => a.clip(area, () => a.raw(layers(other))));
  a.raw('</g>');
}

/** A thick shape: its sides, then the near face. */
function block(a: Art, d: string, paint: Ramp, px: number, inside?: (coat: Coat) => void, away = AWAY) {
  sides(a, d, paint, away);
  hull(a, d, paint, px, inside);
}

/**
 * Puts a path onto the front of a vehicle: x runs from the near edge (0) to the far edge (100), y down as usual.
 * `edge` tells where the near edge is at each height.
 */
const front = (d: string, edge: (y: number) => number, [vx, vy] = AWAY) =>
  d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, across, y) => `${round(edge(Number(y)) + (Number(across) / 100) * vx)} ${round(Number(y) + (Number(across) / 100) * vy)}`);

/* ---------- parts ---------- */

/** A bar with round corners. */
export function bar(x: number, y: number, w: number, h: number, r = Math.min(w, h) / 2): string {
  const c = Math.min(r, w / 2, h / 2);
  const k = c * 0.4477;
  const p = (...values: number[]) => values.map(round).join(' ');
  const [right, low] = [x + w, y + h];
  return `M${p(x + c, y)}L${p(right - c, y)}C${p(right - k, y, right, y + k, right, y + c)}L${p(right, low - c)}C${p(right, low - k, right - k, low, right - c, low)}L${p(x + c, low)}C${p(x + k, low, x, low - k, x, low - c)}L${p(x, y + c)}C${p(x, y + k, x + k, y, x + c, y)}Z`;
}

/** Part of a circle, from one direction to another in degrees. 0 is right, 90 is down. */
function arc(x: number, y: number, r: number, from: number, to: number): string {
  const at = (turn: number) => `${round(x + r * Math.cos(rad(turn)))} ${round(y + r * Math.sin(rad(turn)))}`;
  return `M${at(from)}A${round(r)} ${round(r)} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to)}`;
}

/** Draws something once and places it several times: where, how big, and turned by how much. */
function repeat(a: Art, places: [x: number, y: number, scale?: number, turn?: number][], content: (b: Art) => void) {
  const id = a.def((key) => {
    const one = new Art(key);
    content(one);
    return `<g id="${key}">${one.inner()}</g>`;
  });
  for (const [x, y, scale = 1, turn = 0] of places)
    a.raw(`<use href="#${id}" transform="translate(${round(x)} ${round(y)})${turn ? ` rotate(${turn})` : ''}${scale === 1 ? '' : ` scale(${Math.round(scale * 1000) / 1000})`}"/>`);
}

/** A chunky wheel that measures 100 from hub to tread. The rim is a dish, so its shade lies on the side of the light. */
function wheel(a: Art, hub: Ramp, rim: Ramp) {
  sides(a, oval(0, 0, 100, 100), { ...RUBBER, light: '#4A579F', base: '#2A3470', deep: '#1A2250' }, [22, -7.5]);
  a.ball(0, 0, 100, 100, RUBBER, { gloss: false, shade: 0.055 });
  a.line(arc(0, 0, 81, 194, 274), RUBBER.light, 7.5, 0.75);
  a.dot(0, 0, 63, 63, RUBBER.shade);
  a.ball(0, 0, 57, 57, rim, { gloss: false, shade: 0.06 });
  a.dot(0, 0, 41, 41, a.linear([[0, rim.deep], [0.55, mix(rim.deep, rim.base, 0.7)], [1, rim.light]], 50));
  a.ball(0, 0, 22, 22, hub, { gloss: false, shade: 0.11 });
  a.shine(-7, -9, 6, 3.5, -35, 0.85);
}

/** The same wheel in several places and sizes. */
const wheels = (a: Art, places: [x: number, y: number, r: number][], hub: Ramp, rim: Ramp = STEEL) =>
  repeat(a, places.map(([x, y, r]) => [x, y, r / 100]), (b) => wheel(b, hub, rim));

/** The dark hollow over a wheel, with a lit lip. Draw it inside the body. */
function well(a: Art, x: number, y: number, r: number, paint: Ramp) {
  a.dot(x, y, r + 9, r + 9, mix(paint.base, paint.light, 0.4));
  a.dot(x + 2, y + 3, r + 6, r + 6, paint.deep);
  a.dot(x, y, r, r, NIGHT.shade);
}

/** Window glass, a little deeper than the metal around it. `d` may hold several windows; `streaks` are reflections. */
function pane(a: Art, d: string, streaks = '', depth = 5) {
  const shape = a.def((key) => `<path id="${key}" d="${d}"/>`);
  const edge = a.def((key) => `<clipPath id="${key}"><use href="#${shape}"/></clipPath>`);
  // Three times the same opening: the lit lip, the shaded lip a little higher, and the glass between them.
  const opening = (color: string, dx: number) => `<g clip-path="url(#${edge})"${dx ? ` transform="translate(${round(dx)} ${round(dx * 1.2)})"` : ''}><use href="#${shape}" fill="${color}"/>`;
  a.raw(opening('#DDF1FF', 0) + opening('#92B6DF', -depth * 0.5) + opening(a.linear([[0, '#EFFAFF'], [0.5, '#BFE5FF'], [1, '#7FC2F7']], 55), depth * 1.5));
  if (streaks) a.flat(streaks, '#FFFFFF', 0.55);
  a.raw('</g></g></g>');
}

/** Slanted reflections for a window that reaches from `top` to `bottom`: [x at the bottom, width] each. */
const streak = (top: number, bottom: number, ...list: [number, number][]) =>
  list.map(([x, wide]) => {
    const lean = round((bottom - top) * 0.55);
    return `M${x} ${bottom}L${x + lean} ${top}L${x + lean + wide} ${top}L${x + wide} ${bottom}Z`;
  }).join('');

/** Two lamps on the front of a vehicle, at the height `y`. */
function lamps(a: Art, y: number, r: number, edge: (y: number) => number, inset = 20, away = AWAY) {
  const share = 1 - inset / 50;
  repeat(a, [[away[0] * share, away[1] * share], [0, 0]], (b) => {
    mass(b, front(oval(inset, y, r * 0.8, r), edge, away), STEEL, 3);
    mass(b, front(oval(inset + 2, y + 1, r * 0.56, r * 0.74), edge, away), LAMP, 3);
  });
}

/** The flashing light of the ambulance and the fire engine, standing at (x, y). */
function beacon(a: Art, x: number, y: number, scale = 1) {
  mass(a, bar(x - 58 * scale, y - 25 * scale, 116 * scale, 25 * scale, 11 * scale), NIGHT, 5);
  mass(a, put('M-42 -18L-42 -31C-42 -51 -26 -61 -6 -61L6 -61C26 -61 42 -51 42 -31L42 -18Z', x, y, 0, scale), { ...RAMPS.blue, light: '#9CC4FF', base: '#2F7DF5' }, 7);
  a.shine(x - 16 * scale, y - 45 * scale, 13 * scale, 5 * scale, -14, 0.85);
}

/** A vehicle, made a little smaller than it was drawn, so that there is air around it. */
const vehicle = (id: string, [x, y]: Point, content: (a: Art) => void, scale = 0.95) => object(id, (a) => a.group(`translate(${x} ${y}) scale(${scale})`, content));

export default [
  vehicle('car', [13, 13], (a) => {
    const { blue, red } = RAMPS;
    const paint: Ramp = { ...blue, light: '#8DB6FF', base: '#2F6FF0' };
    const edge = () => 430;
    block(a, bar(70, 344, 320, 56, 22), NIGHT, 8);
    const body = 'M58 388C38 388 26 376 26 354L26 288C26 256 38 236 66 230L88 226C96 224 99 222 102 216L136 148C147 125 165 112 194 112L250 112C280 112 299 123 313 146L352 211C356 218 360 220 367 221L384 224C414 230 430 250 430 284L430 354C430 376 418 388 398 388Z';
    block(a, body, paint, 13, () => {
      // The flank below the crease faces the ground.
      a.flat('M0 290C120 278 330 278 512 298L512 420L0 420Z', paint.deep, 0.32);
      a.line('M30 284C130 272 330 272 428 292', paint.light, 5, 0.55);
      well(a, 118, 360, 69, paint);
      well(a, 340, 360, 69, paint);
      a.line('M219 226L219 366M310 226L310 288', paint.shade, 4.5, 0.5);
      a.line('M223 228L223 364M314 228L314 286', paint.light, 3, 0.4);
    });
    a.line('M112 208L142 150C152 129 168 118 196 118L250 118C274 118 290 126 302 142', '#FFFFFF', 5, 0.5);
    // Windscreen, then the windows of the doors.
    const [vx, vy] = AWAY;
    pane(a, facet([[311 + vx * 0.13, 143 + vy * 0.13, 7], [311 + vx * 0.89, 143 + vy * 0.89, 8], [350 + vx * 0.89, 208 + vy * 0.89, 8], [350 + vx * 0.13, 208 + vy * 0.13, 7]]), 'M360 220L336 130L352 126L376 216Z', 3);
    pane(a, facet([[152, 136, 26], [211, 136, 9], [211, 216, 9], [113, 216, 16]]) + facet([[227, 136, 9], [285, 136, 28], [333, 216, 16], [227, 216, 9]]), streak(130, 222, [134, 26], [234, 28], [274, 9]));
    mass(a, bar(234, 244, 38, 13), STEEL, 3);
    // Air slot and lamps.
    a.line(front('M26 330L74 330', edge), NIGHT.shade, 9, 0.75);
    lamps(a, 292, 24, edge, 16);
    mass(a, bar(20, 268, 16, 40), red, 4);
    block(a, bar(398, 340, 44, 32, 14), STEEL, 6);
    mass(a, bar(14, 340, 44, 32, 14), STEEL, 6);
    // Mirror.
    mass(a, put(bar(-17, -13, 34, 26, 11), 338, 212, 8), paint, 5);
    a.shine(331, 207, 7, 3.5, 4, 0.6);
    wheels(a, [[118, 362, 60], [340, 362, 60]], paint);
  }),

  vehicle('bus', [14, 13], (a) => {
    const { yellow, red, coral } = RAMPS;
    const pale: Ramp = { light: '#FFF6CF', base: '#FFE08A', deep: '#F4B544', shade: '#D98E22' };
    const edge = (y: number) => 418 + Math.max(0, Math.min(1, (y - 146) / 120)) * 12;
    block(a, bar(84, 340, 308, 56, 16), NIGHT, 8);
    const body = 'M48 384C30 384 20 374 20 356L20 146C20 120 34 106 60 106L372 106C402 106 416 118 418 146L424 236C426 258 430 268 430 290L430 356C430 374 420 384 402 384Z';
    const roof = 'M0 0L512 0L512 102L474 115L418 134L0 134Z';
    sides(a, body, yellow);
    a.clip(roof, () => sides(a, body, pale));
    a.flat(front('M0 262L100 262L100 286L0 286Z', edge), mix(coral.base, coral.deep, 0.8));
    hull(a, body, yellow, 13, (coat) => {
      coat(roof, pale);
      a.flat('M0 134L512 134L512 139L0 139Z', yellow.deep, 0.35);
      coat('M0 262L512 262L512 286L0 286Z', coral);
      a.flat('M0 286L512 286L512 400L0 400Z', yellow.deep, 0.28);
      well(a, 112, 366, 61, yellow);
      well(a, 282, 366, 61, yellow);
    });
    // Door with two leaves.
    mass(a, bar(350, 154, 60, 214, 12), NIGHT, 5);
    pane(a, `${bar(357, 162, 20, 184, 7)}${bar(383, 162, 20, 184, 7)}`, 'M340 310L420 200L420 246L340 356Z', 3);
    pane(a, [42, 118, 194, 270].map((x) => bar(x, 154, 62, 86, 15)).join(''), 'M34 262L122 142L154 142L66 262ZM192 262L280 142L312 142L224 262Z');
    pane(a, front(facet([[9, 154, 8], [91, 154, 10], [91, 246, 10], [9, 246, 8]]), edge), 'M440 250L462 120L476 120L454 250Z', 4);
    lamps(a, 318, 21, edge);
    block(a, bar(398, 346, 44, 30, 13), STEEL, 6);
    mass(a, bar(8, 346, 44, 30, 13), STEEL, 6);
    mass(a, bar(14, 298, 14, 36), red, 4);
    // Mirror on its arm.
    a.tube('M416 128C432 122 440 130 440 146', 7, NIGHT, { gloss: false });
    mass(a, bar(431, 142, 18, 44, 8), NIGHT, 4);
    a.shine(96, 119, 44, 5, 0, 0.9);
    wheels(a, [[112, 370, 53], [282, 370, 53]], yellow);
  }),

  vehicle('truck', [14, 26], (a) => {
    const { orange, yellow } = RAMPS;
    const paint: Ramp = { ...orange, light: '#FFC48A', base: '#FF8A2B', deep: '#E05F1B' };
    const stone: Ramp = { light: '#DDE3F8', base: '#A9B3DA', deep: '#7580B6', shade: '#4C5590' };
    const edge = (y: number) => 423 + Math.max(0, Math.min(1, (y - 160) / 84)) * 9;
    block(a, bar(34, 318, 356, 44, 14), NIGHT, 9);
    // The open box: its sides, the hollow, the load, then the near wall.
    const box = 'M14 152L290 152L282 304C281 314 274 320 264 320L112 320C98 320 90 316 82 306L46 262C36 250 32 240 30 226Z';
    sides(a, box, paint);
    sides(a, bar(8, 138, 290, 28, 12), paint);
    a.flat(facet([[26, 144, 4], [288, 144, 4], [332, 127, 4], [72, 127, 4]]), paint.shade);
    // Boulders: two different ones, each with a side to the sun and a side in the shade.
    a.raw(`<g clip-path="url(#${a.def((key) => `<clipPath id="${key}"><path d="M0 0H512V118L352 121L297 140V160H0Z"/></clipPath>`)})">`);
    repeat(a, [[206, 88, 1], [272, 114, 0.8]], (b) => hull(b, facet([[-52, 6, 8], [-34, -32, 8], [2, -48, 9], [36, -34, 8], [52, 4, 8], [40, 44, 8], [-40, 44, 8]]), stone, 7, () => {
      b.flat('M-60 4L-34 -34L2 -50L38 -36L8 -14L-26 -2Z', stone.light);
      b.flat('M38 -36L60 4L44 50L12 50L8 -14Z', stone.deep, 0.75);
    }));
    repeat(a, [[126, 106, 0.95], [292, 140, 0.6], [84, 132, 0.68], [164, 128, 0.86], [238, 130, 0.78]], (b) => hull(b, facet([[-46, 30, 8], [-48, -8, 8], [-16, -42, 9], [22, -40, 8], [48, -10, 8], [46, 40, 8], [-30, 46, 8]]), stone, 7, () => {
      b.flat('M-54 -8L-16 -46L24 -44L10 -16L-24 2Z', stone.light);
      b.flat('M24 -44L54 -10L52 50L4 52L10 -16Z', stone.deep, 0.75);
    }));
    a.raw('</g>');
    hull(a, box, paint, 12, () => {
      a.line('M100 180L112 330M160 180L166 330M220 180L220 330', paint.shade, 7, 0.35);
      a.line('M106 180L118 330M166 180L172 330M226 180L226 330', paint.light, 4, 0.5);
    });
    mass(a, bar(8, 138, 290, 28, 12), paint, 7);
    a.shine(66, 146, 30, 4, 0, 0.7);
    // Cab.
    block(a, 'M310 134L394 134C412 134 420 142 423 160L432 244L432 364C432 378 424 386 410 386L296 386L296 150C296 140 301 134 310 134Z', paint, 12, () => {
      a.flat('M0 288L512 288L512 400L0 400Z', paint.deep, 0.35);
      well(a, 364, 370, 60, paint);
    });
    pane(a, facet([[316, 158, 9], [402, 158, 16], [411, 232, 10], [316, 232, 9]]), streak(150, 236, [314, 22], [352, 9]));
    pane(a, front(facet([[9, 158, 7], [91, 158, 9], [91, 236, 9], [9, 236, 7]]), edge), 'M444 240L464 120L478 120L458 240Z', 4);
    mass(a, bar(316, 250, 34, 12), STEEL, 3);
    lamps(a, 300, 21, edge);
    block(a, bar(400, 338, 44, 32, 13), STEEL, 6);
    wheels(a, [[108, 370, 54], [364, 370, 54]], yellow);
  }),

  vehicle('ambulance', [14, 32], (a) => {
    const { red, blue } = RAMPS;
    const edge = () => 430;
    block(a, bar(84, 340, 308, 56, 16), NIGHT, 8);
    const body = 'M46 384C28 384 18 374 18 356L18 134C18 106 32 92 60 92L256 92C284 92 298 100 311 122L350 190C357 202 366 207 382 211C414 219 430 238 430 270L430 356C430 374 420 384 402 384Z';
    block(a, body, PEARL, 13, (coat) => {
      a.flat('M0 278L512 278L512 400L0 400Z', PEARL.deep, 0.35);
      coat('M0 250L512 250L512 278L0 278Z', red);
      a.flat('M0 272L512 272L512 278L0 278Z', red.deep);
      well(a, 112, 366, 62, PEARL);
      well(a, 340, 366, 62, PEARL);
      a.line('M224 116L224 366', PEARL.shade, 4.5, 0.55);
    });
    a.flat(front('M0 250L100 250L100 278L0 278Z', edge), mix(red.base, red.deep, 0.75));
    // The blue light stands in the middle of the roof.
    beacon(a, 190, 86);
    const [vx, vy] = AWAY;
    pane(a, facet([[307 + vx * 0.13, 115 + vy * 0.13, 7], [307 + vx * 0.89, 115 + vy * 0.89, 8], [349 + vx * 0.89, 188 + vy * 0.89, 8], [349 + vx * 0.13, 188 + vy * 0.13, 7]]), 'M358 200L334 104L350 100L374 196Z', 3);
    pane(a, facet([[240, 122, 10], [282, 122, 20], [330, 204, 14], [240, 204, 10]]), streak(116, 210, [238, 24], [276, 9]));
    mass(a, bar(240, 220, 34, 12), STEEL, 3);
    mass(a, put('M0 44C-58 6 -56 -42 -25 -42C-12 -42 -4 -34 0 -24C4 -34 12 -42 25 -42C56 -42 58 6 0 44Z', 121, 174, 0, 1.1), red, 7);
    a.shine(96, 147, 11, 6, -36, 0.75);
    lamps(a, 308, 21, edge, 18);
    block(a, bar(398, 346, 44, 30, 13), STEEL, 6);
    mass(a, bar(6, 346, 44, 30, 13), STEEL, 6);
    mass(a, bar(12, 208, 14, 34), red, 4);
    wheels(a, [[112, 370, 54], [340, 370, 54]], blue);
  }),

  vehicle('fire-truck', [14, 28], (a) => {
    const { red, yellow, cream } = RAMPS;
    const steel: Ramp = { ...STEEL, base: '#C9D4F2', deep: '#8C9CD0' };
    const edge = (y: number) => 423 + Math.max(0, Math.min(1, (y - 166) / 82)) * 9;
    block(a, bar(84, 340, 308, 56, 16), NIGHT, 8);
    const body = 'M44 384C28 384 18 374 18 358L18 232C18 220 26 212 38 212L292 212L292 164C292 148 300 140 316 140L392 140C412 140 420 148 423 166L432 248L432 358C432 374 422 384 406 384Z';
    block(a, body, red, 12, (coat) => {
      a.flat('M0 338L512 338L512 400L0 400Z', red.deep, 0.35);
      coat('M0 318L512 318L512 336L0 336Z', { light: '#FFFDF2', base: '#FFF3C4', deep: '#F3CE86', shade: '#D9A85C' });
      well(a, 112, 366, 62, red);
      well(a, 350, 366, 62, red);
      a.line('M292 214L292 330', red.shade, 5, 0.45);
    });
    a.flat(front('M0 318L100 318L100 336L0 336Z', edge), '#F3CE86');
    // The ladder is hinged on a turntable behind and rests on the cab in front.
    a.ball(132, 201, 58, 14, NIGHT, { gloss: false, shade: 0.12 });
    mass(a, 'M98 202L106 148C107 142 112 138 118 138L142 138C148 138 153 142 154 148L166 202Z', yellow, 6);
    const ladder = (d: string) => put(d, 62, 168, -12.5);
    repeat(a, Array.from({ length: 11 }, (_, i) => ladder(`${26 + i * 37} 0`).split(' ').map(Number) as Point), (b) => b.tube('M-4 -18L4 18', 9, steel, { gloss: false }));
    for (const y of [-21, 21]) a.tube(ladder(`M0 ${y}L422 ${y}`), 14, steel);
    a.ball(130, 154, 11, 11, NIGHT, { shade: 0.12 });
    beacon(a, 398, 134, 0.62);
    pane(a, facet([[314, 162, 9], [400, 162, 16], [410, 240, 10], [314, 240, 9]]), streak(156, 246, [310, 22], [348, 9]));
    pane(a, front(facet([[9, 162, 7], [91, 162, 9], [91, 244, 9], [9, 244, 7]]), edge), 'M444 244L464 124L478 124L458 244Z', 4);
    mass(a, bar(314, 258, 34, 12), STEEL, 3);
    // Roller shutter, and the hose on its reel.
    mass(a, bar(38, 232, 104, 66, 10), STEEL, 5, () => a.line('M30 249L180 249M30 265L180 265M30 281L180 281', STEEL.deep, 3.5, 0.8));
    a.flat(bar(156, 230, 122, 80, 14), red.shade);
    const hose: Ramp = { ...cream, base: '#FFE9BE', deep: '#E5B36C' };
    a.tube('M232 280C256 282 262 270 262 256', 10, hose, { gloss: false });
    mass(a, facet([[256, 258, 2], [268, 258, 2], [265, 238, 2], [259, 238, 2]]), yellow, 2);
    repeat(a, [[206, 270], [206, 270, 0.64]], (b) => b.ring(0, 0, 33, 33, 12, hose));
    a.ball(206, 270, 10, 10, STEEL, { gloss: false, shade: 0.12 });
    lamps(a, 288, 19, edge);
    block(a, bar(398, 346, 44, 30, 13), STEEL, 6);
    mass(a, bar(6, 346, 44, 30, 13), STEEL, 6);
    wheels(a, [[112, 370, 54], [350, 370, 54]], yellow);
  }),

  object('tractor', (a) => {
    const { leaf, coral, cream } = RAMPS;
    const rim: Ramp = { ...cream, light: '#FFFFFF', base: '#FFEFD2', deep: '#EFC993' };
    const dark: Ramp = { ...leaf, base: leaf.deep, deep: leaf.shade };
    const away: Point = [40, -14];
    const edge = (y: number) => 446 + (y - 260) * 0.06;
    // Far posts, seat and steering wheel.
    const posts = (paint: Ramp, dx = 0, dy = 0) => a.tube(`M${114 + dx} ${106 + dy}L${108 + dx} ${236 + dy}M${260 + dx} ${106 + dy}L${274 + dx} ${242 + dy}`, 13, paint, { gloss: false });
    posts(dark, ...away);
    a.tube('M268 240L246 190', 9, NIGHT, { gloss: false });
    a.tube('M226 198L266 180', 10, NIGHT, { gloss: false });
    mass(a, 'M144 144C156 140 166 146 168 158L176 206L218 206C232 206 238 214 238 224L238 246L152 246L136 160C134 152 138 146 144 144Z', coral, 7);
    // Exhaust.
    a.tube('M378 236L378 142C378 130 382 124 394 122', 15, NIGHT);
    mass(a, bar(367, 166, 26, 54, 11), NIGHT, 5);
    block(a, bar(206, 332, 196, 50, 16), NIGHT, 9, undefined, away);
    // Bonnet with slots at the side and in front.
    block(a, 'M228 236L406 236C432 236 444 248 446 272L450 332C450 346 442 354 428 354L228 354Z', leaf, 12, () => {
      a.flat('M0 300L512 300L512 400L0 400Z', leaf.deep, 0.35);
      a.line('M318 266L318 310M340 266L340 310M362 266L362 310M384 266L384 310', leaf.shade, 9, 0.75);
    }, away);
    a.line(front('M22 304L78 304M22 318L78 318M22 332L78 332', edge, away), leaf.shade, 6);
    lamps(a, 274, 15, edge, 22, away);
    a.shine(298, 248, 34, 4.5, 0, 0.6);
    posts(leaf);
    block(a, bar(84, 76, 206, 36, 18), leaf, 8, undefined, away);
    a.shine(128, 87, 28, 4.5, 0, 0.65);
    // The big wheel under its mudguard. Its lugs reach over the whole width of the tyre.
    const [x, y, r] = [152, 336, 98];
    a.tube(arc(x + 14, y - 5, 124, 190, 344), 26, dark, { gloss: false });
    a.tube(arc(x, y, 124, 186, 342), 26, leaf);
    const lug = a.def((key) => `<path id="${key}" d="${facet([[-10, -115, 4], [10, -115, 4], [13, -88, 4], [-13, -88, 4]])}"/>`);
    const lugs = a.def((key) => `<g id="${key}">${Array.from({ length: 18 }, (_, i) => `<use href="#${lug}"${i ? ` transform="rotate(${i * 20})"` : ''}/>`).join('')}</g>`);
    const tread = (color: string, dx: number, dy: number) => a.raw(`<use href="#${lugs}" x="${round(x + dx)}" y="${round(y + dy)}" fill="${color}"/>`);
    for (let i = 9; i > 0; i--) tread(i > 4 ? '#1A2250' : '#222B62', i * 2.4, i * -0.8);
    wheels(a, [[x, y, r], [408, 388, 60]], coral, rim);
    tread(RUBBER.deep, 0, 0);
    tread('#3F4C92', -2, -2.5);
  }),

  vehicle('bicycle', [13, -2], (a) => {
    const { yellow, bark, wood, red } = RAMPS;
    const paint: Ramp = { light: '#FFC2DC', base: '#FF6FA8', deep: '#D93F85', shade: '#9C2A6C' };
    const far: Ramp = { ...STEEL, base: STEEL.deep, deep: STEEL.shade };
    const [rear, near]: Point[] = [[112, 348], [400, 348]];
    // The far half of the handlebar and the far pedal.
    a.tube('M356 150C350 128 342 118 326 118L292 121', 13, far, { gloss: false });
    a.tube('M226 362L236 318', 12, far, { gloss: false });
    a.pill(216, 304, 44, 15, { ...NIGHT, base: NIGHT.deep, deep: NIGHT.shade }, { gloss: false });
    repeat(a, [rear, near], (b) => {
      const spokes = Array.from({ length: 14 }, (_, i) => `M0 0L${round(72 * Math.cos(rad(i * 360 / 14 + 6)))} ${round(72 * Math.sin(rad(i * 360 / 14 + 6)))}`).join('');
      b.line(spokes, STEEL.deep, 3);
      b.ring(0, 0, 78, 78, 9, STEEL);
      b.ring(0, 0, 92, 92, 18, RUBBER);
      b.ball(0, 0, 13, 13, STEEL, { shade: 0.12, gloss: false });
    });
    // Mudguards.
    a.tube(arc(rear[0], rear[1], 103, 196, 318), 13, paint);
    a.tube(arc(near[0], near[1], 103, 208, 342), 13, paint);
    mass(a, bar(6, 296, 16, 28, 7), red, 4);
    // Chain and frame.
    a.line('M112 337L226 334M112 359L226 390', NIGHT.base, 5);
    bars(a, [['M226 362L112 348L190 230', 14], ['M186 214L226 362L350 226', 21], ['M190 232L342 194', 21], ['M340 182L354 234', 24], ['M354 232L370 288C376 312 386 332 400 348', 18]], paint);
    a.ring(226, 362, 32, 32, 10, yellow);
    a.tube('M226 362L216 406', 13, STEEL);
    a.ball(226, 362, 13, 13, STEEL, { shade: 0.12, gloss: false });
    a.pill(194, 400, 50, 16, NIGHT);
    // Saddle on its post.
    a.tube('M185 212L177 184', 13, STEEL, { gloss: false });
    mass(a, 'M112 168C108 152 124 144 144 148C172 154 200 154 222 156C236 158 236 172 222 176C196 180 184 192 164 196C136 200 116 190 112 168Z', bark, 8);
    a.shine(140, 157, 15, 4, 8, 0.45);
    // Basket on its carrier.
    a.tube('M350 210L372 215L422 215', 9, STEEL, { gloss: false });
    mass(a, facet([[352, 134, 8], [452, 134, 8], [438, 214, 14], [364, 214, 14]]), wood, 8, () => {
      a.line('M340 156L460 156M340 176L460 176M340 196L460 196', wood.deep, 5, 0.6);
      a.line('M376 130L382 220M396 130L398 220M416 130L414 220M434 130L428 220', wood.deep, 4, 0.5);
    });
    mass(a, bar(344, 126, 116, 17), wood, 5);
    // Handlebar, grip and bell.
    a.tube('M341 184L332 148C326 130 316 126 300 127L264 131', 14, STEEL);
    a.tube('M262 131L292 128', 21, NIGHT);
    a.ball(316, 118, 15, 14, yellow, { shade: 0.12 });
  }),

  vehicle('train', [13, 24], (a) => {
    const { turquoise, coral, yellow } = RAMPS;
    const away: Point = [28, -10];
    const steam: Ramp = { light: '#FFFFFF', base: '#E9F2FF', deep: '#A9C6F2', shade: '#7F9EDB' };
    // Steam that has just left the chimney.
    repeat(a, [[302, 50, 1.06], [360, 60, 0.88], [400, 98, 0.68]], (b) => b.ball(0, 0, 36, 36, steam, { gloss: false, shade: 0.06 }));
    // Wagon.
    block(a, bar(20, 376, 122, 22, 8), NIGHT, 5, undefined, away);
    block(a, bar(14, 246, 128, 134, 16), yellow, 9, () => a.flat('M0 344L512 344L512 400L0 400Z', yellow.deep, 0.35), away);
    block(a, bar(4, 224, 148, 32, 15), coral, 7, undefined, away);
    pane(a, bar(30, 272, 42, 52, 11) + bar(84, 272, 42, 52, 11), streak(266, 330, [26, 16], [80, 16]), 4);
    a.tube('M146 386L196 386', 12, NIGHT, { gloss: false });
    // Frame and boiler. Its bands curve towards us.
    block(a, bar(190, 364, 262, 28, 9), coral, 6, undefined, away);
    a.solid('M290 232L438 232C449 232 457 260 457 293C457 326 449 354 438 354L290 354Z', turquoise, { light: [-0.3, -1.2], shade: 0.09, inside: () => a.line('M380 228C362 258 362 328 380 358', yellow.base, 10) });
    a.ball(438, 293, 19, 61, { ...turquoise, base: mix(turquoise.base, turquoise.deep, 0.5) }, { gloss: false, shade: 0.05 });
    a.ball(440, 293, 13, 44, NIGHT, { gloss: false, shade: 0.12 });
    a.ball(442, 293, 6, 14, yellow, { gloss: false, shade: 0.2 });
    // Dome and chimney.
    mass(a, 'M320 238L320 214C320 188 360 188 360 214L360 238C350 244 330 244 320 238Z', yellow, 6);
    a.shine(330, 208, 4, 9, 16, 0.8);
    mass(a, 'M386 242L383 172C382 158 378 148 372 140L432 140C426 148 422 158 421 172L418 240C410 247 394 247 386 240Z', NIGHT, 7);
    mass(a, bar(364, 122, 76, 24, 11), coral, 6);
    // Cab.
    block(a, 'M200 176L272 176C277 176 280 179 280 184L280 372L192 372L192 184C192 179 195 176 200 176Z', turquoise, 9, () => a.flat('M0 344L512 344L512 400L0 400Z', turquoise.deep, 0.35), away);
    block(a, bar(178, 150, 120, 34, 15), coral, 7, undefined, away);
    pane(a, 'M210 272L210 230C210 208 262 208 262 230L262 272C262 278 258 282 252 282L220 282C214 282 210 278 210 272Z', streak(206, 288, [208, 18]), 4);
    // The cowcatcher: a wedge of slanted bars.
    const wedge = facet([[442, 372, 4], [458, 372, 4], [494, 450, 7], [442, 450, 7]]);
    const slope: Point = [16, -6];
    sides(a, wedge, yellow, slope);
    hull(a, wedge, yellow, 5, () => a.flat(facet([[454, 392, 3], [460, 392, 3], [480, 438, 4], [454, 438, 4]]), yellow.shade));
    for (const t of [0.3, 0.7]) a.line(`M${round(461 + slope[0] * t)} ${round(381 + slope[1] * t)}L${round(491 + slope[0] * t)} ${round(445 + slope[1] * t)}`, yellow.shade, 3.5, 0.8);
    wheels(a, [[48, 429, 27], [112, 429, 27], [236, 414, 42], [328, 414, 42], [404, 430, 26]], yellow);
    // The rod that turns both big wheels.
    a.tube('M236 428L328 428', 13, STEEL);
    for (const x of [236, 328]) a.ball(x, 428, 8, 8, NIGHT, { gloss: false });
  }),

  object('airplane', (a) => {
    const { blue, yellow } = RAMPS;
    const paint: Ramp = { ...blue, light: '#8DB6FF', base: '#2F6FF0' };
    const at = (d: string) => put(d, 278, 226, -14, 0.94);
    // Far wing, then the fin.
    mass(a, at('M56 -52L-34 -156C-40 -163 -48 -166 -58 -166L-80 -166C-90 -166 -94 -158 -89 -148L-42 -52Z'), { ...paint, light: paint.base, base: blue.deep, deep: blue.shade }, 7);
    hull(a, at('M-216 -36L-242 -150C-244 -160 -238 -168 -228 -168L-196 -168C-184 -168 -176 -163 -170 -153L-100 -44Z'), paint, 9, (coat) => coat(at('M-260 -130L-120 -130L-120 -102L-260 -102Z'), yellow));
    const body = at('M-222 -50C-176 -68 -70 -78 40 -78L112 -78C186 -78 234 -42 234 2C234 44 186 74 112 74L20 74C-86 74 -176 24 -226 -18C-240 -30 -238 -44 -222 -50Z');
    hull(a, body, PEARL, 14, (coat) => {
      coat(at('M-260 -10C-120 38 80 34 260 16L260 120L-260 120Z'), paint);
      coat(at('M-260 -10C-120 38 80 34 260 16L260 28C80 46 -120 50 -260 2Z'), yellow);
    });
    pane(a, at('M146 -64C186 -60 214 -38 222 -14C224 -7 220 -2 213 -2L162 -2C147 -2 138 -11 138 -24L138 -52C138 -61 139 -65 146 -64Z'), at('M158 0L172 -70L190 -70L176 0Z'), 4);
    pane(a, [-120, -76, -32, 12, 56, 100].map((x) => oval(...(at(`${x} ${-26 + Math.abs(x) * 0.02}`).split(' ').map(Number) as Point), 14, 16)).join(''), '', 3);
    // Near tailplane, engine and wing.
    mass(a, at('M-134 -14L-196 48C-202 54 -210 58 -220 58L-242 58C-252 58 -256 50 -250 42L-206 -14Z'), paint, 7);
    mass(a, at(bar(-30, 80, 122, 62, 30)), PEARL, 9);
    mass(a, at(oval(80, 111, 16, 32)), yellow, 5);
    mass(a, at(oval(83, 111, 11, 24)), NIGHT, 4);
    mass(a, at('M88 32L-58 182C-68 192 -80 198 -96 198L-128 198C-142 198 -146 188 -139 176L-56 32Z'), paint, 11);
  }),

  object('boat', (a) => {
    const { coral, turquoise, yellow, bark, wood } = RAMPS;
    // Sails first: the mast stands in front of their edges.
    hull(a, 'M250 66C186 120 122 210 82 308C78 318 84 324 94 324L256 324L256 70C256 62 254 62 250 66Z', PEARL, 11, (coat) => {
      coat('M0 226C80 242 180 242 270 226L270 266C180 282 80 282 0 266Z', turquoise);
      a.line('M100 168C160 176 210 174 270 162M40 290C120 302 200 302 270 292', PEARL.deep, 4, 0.8);
    });
    hull(a, 'M254 88C340 132 410 222 436 300C439 310 434 316 424 316L254 316Z', yellow, 11, () => a.line('M250 262C310 262 370 254 420 240', yellow.deep, 5, 0.6));
    mass(a, 'M256 36C282 26 296 48 324 37C328 35 330 39 328 43L320 62C318 68 314 72 308 72C290 74 278 62 256 72Z', coral, 5);
    // Rudder, and the inside of the boat with two benches.
    mass(a, facet([[14, 362, 8], [50, 362, 6], [94, 462, 10], [46, 462, 14]]), bark, 6);
    const opening = 'M36 352L66 340C200 336 360 330 486 310C424 372 90 392 36 352Z';
    a.clip(opening, () => {
      a.flat(opening, bark.shade);
      a.flat('M60 372C200 400 400 380 500 330L500 420L60 420Z', bark.deep);
      mass(a, facet([[120, 336, 3], [160, 334, 3], [178, 392, 3], [130, 392, 3]]), wood, 4);
      mass(a, facet([[340, 326, 3], [374, 322, 3], [372, 380, 3], [332, 386, 3]]), wood, 4);
    });
    a.line('M37 353L66 340C200 336 360 330 485 311', wood.deep, 9);
    a.tube('M250 362L250 34', 15, wood);
    a.tube('M80 334L252 334', 12, wood);
    // Hull with its painted stripes and a wooden rail.
    const shell = 'M36 352C90 392 424 372 486 310C484 364 450 424 400 450C384 458 368 462 348 462L144 462C96 462 54 424 36 352Z';
    hull(a, shell, coral, 14, (coat) => {
      coat('M0 404C120 436 380 428 512 380L512 520L0 520Z', yellow);
      coat('M0 422C120 452 380 446 512 398L512 520L0 520Z', turquoise);
    });
    a.tube('M36 353C90 392 424 372 485 311', 13, wood);
  }),

  object('submarine', (a) => {
    const { yellow, turquoise, coral, blue } = RAMPS;
    // The screw and the fins at the tail.
    for (const y of [274, 362]) mass(a, oval(48, y, 15, 44), coral, 5);
    mass(a, 'M104 274L74 204C69 191 77 182 90 182L128 182C140 182 148 187 153 198L182 258Z', coral, 7);
    mass(a, 'M104 362L74 432C69 445 77 454 90 454L128 454C140 454 148 449 153 438L182 378Z', coral, 7);
    a.ball(58, 318, 19, 17, NIGHT, { shade: 0.12 });
    // Periscope and tower.
    a.tube('M330 132L330 66C330 54 337 47 349 47L366 47', 17, STEEL);
    mass(a, bar(360, 27, 32, 40, 9), NIGHT, 5);
    mass(a, oval(391, 47, 7, 15), { ...blue, light: '#9CC4FF', base: '#2F7DF5' }, 3);
    hull(a, 'M214 246L232 158C235 144 244 136 258 136L344 136C358 136 367 143 371 156L398 246Z', yellow, 10, () => a.line('M190 228C224 214 258 206 292 205C330 204 366 208 404 222', yellow.deep, 13, 0.5));
    mass(a, bar(222, 118, 160, 26, 13), coral, 5);
    // The body: round at the front, pointed at the tail.
    hull(a, 'M62 318C98 256 186 212 292 210C402 208 478 256 480 320C482 386 404 434 292 434C186 434 98 380 62 318Z', yellow, 15, (coat) => {
      coat('M0 352C150 400 360 400 512 346L512 512L0 512Z', turquoise);
      a.line('M0 352C150 400 360 400 512 346', yellow.shade, 4.5, 0.45);
    });
    for (const x of [188, 284, 380]) {
      a.ring(x, 304, 39, 39, 12, PEARL);
      a.dot(x, 304, 28, 28, blue.shade);
      a.dot(x + 1.5, 306, 26, 26, a.radial([[0, '#6FB2FF'], [0.6, '#2F6FF0'], [1, '#1B46B8']], 0.62, 0.7, 0.8));
      a.shine(x - 12, 292, 11, 6.5, -36, 0.9);
    }
    mass(a, 'M232 372L336 372C350 372 355 381 348 391L328 419C323 426 316 429 307 429L259 429C249 429 242 425 238 416L224 387C220 378 223 372 232 372Z', coral, 7);
  }),
  object('rocket', (a) => {
    const { coral, yellow, blue } = RAMPS;
    const red: Ramp = { ...coral, base: '#FB5A5E', deep: '#D43A55' };
    const upright = { light: [-1, -0.2] as Point, shade: 0.09 };
    const fin = 'M178 286C122 312 82 372 74 462C73 480 90 488 104 476C132 452 164 440 204 436L214 380Z';
    mass(a, fin, red, 11);
    mass(a, fin.replace(/([\d.]+) ([\d.]+)/g, (_, x, y) => `${512 - Number(x)} ${y}`), red, 11);
    mass(a, 'M204 396L308 396L320 438C302 450 210 450 192 438Z', NIGHT, 8);
    const body = 'M244 30C250 22 262 22 268 30C322 84 354 158 354 240C354 306 340 364 318 406C296 418 216 418 194 406C172 364 158 306 158 240C158 158 190 84 244 30Z';
    a.solid(body, PEARL, { ...upright, inside: () => {
      a.clip('M100 0L412 0L412 122C340 150 172 150 100 122Z', () => a.solid(body, red, upright));
      a.clip('M100 330C172 352 340 352 412 330L412 356C340 378 172 378 100 356Z', () => a.solid(body, yellow, upright));
    } });
    a.ring(256, 222, 58, 58, 17, yellow);
    a.dot(256, 222, 41, 41, blue.shade);
    a.dot(258, 225, 39, 39, a.radial([[0, '#6FB2FF'], [0.6, '#2F6FF0'], [1, '#1B46B8']], 0.62, 0.7, 0.8));
    a.shine(238, 200, 16, 9, -36, 0.9);
    mass(a, 'M256 348C270 348 277 366 277 392L275 462C274 486 238 486 237 462L235 392C235 366 242 348 256 348Z', red, 7);
    a.shine(215, 96, 7, 24, 27, 0.65);
  }),

  object('helicopter', (a) => {
    const { purple, yellow } = RAMPS;
    const dark: Ramp = { ...purple, base: purple.deep, deep: purple.shade };
    // Far skid.
    a.tube('M210 422L440 422C458 422 470 414 478 402M266 350L254 422M396 350L408 422', 13, { ...NIGHT, base: NIGHT.deep, deep: NIGHT.shade }, { gloss: false });
    // Tail with its fin.
    mass(a, 'M70 208L36 128C31 116 38 108 50 108L70 108C81 108 88 113 92 123L124 214Z', dark, 6);
    hull(a, 'M212 214L50 184C38 182 30 190 32 202L34 214C36 224 42 230 52 232L212 312Z', purple, 9, (coat) => coat('M0 214L230 262L230 284L0 232Z', yellow));
    // Engine and mast.
    mass(a, bar(204, 146, 150, 46, 22), dark, 7);
    mass(a, 'M262 152L268 108L292 108L298 152Z', NIGHT, 5);
    hull(a, 'M186 238C196 194 238 168 300 164L340 164C414 164 474 210 482 278C488 334 448 372 384 376L266 376C214 376 180 340 178 296C177 276 180 256 186 238Z', purple, 14, (coat) => {
      coat('M0 296C160 316 340 324 512 300L512 326C340 350 160 340 0 318Z', yellow);
      a.line('M212 358L212 218C212 200 222 190 240 190L296 190C306 190 312 196 312 206L312 366', purple.shade, 4.5, 0.55);
    });
    pane(a, 'M346 184C406 186 456 222 462 276C464 292 454 300 440 300L346 300C334 300 328 294 328 282L328 202C328 190 334 184 346 184Z', streak(180, 306, [330, 34], [386, 12]));
    pane(a, bar(226, 204, 72, 74, 18), streak(198, 284, [216, 26]));
    mass(a, bar(270, 296, 28, 11), STEEL, 3);
    // Rotor blades and tail rotor.
    for (const [from, to] of [[-226, 4], [-4, 212]]) mass(a, put(facet([[from, from < -9 ? -7 : -10, 6], [to, to > 9 ? -7 : -10, 6], [to, to > 9 ? 7 : 10, 6], [from, from < -9 ? 7 : 10, 6]]), 280, 102, -3), NIGHT, 4);
    a.ball(280, 100, 22, 15, yellow, { shade: 0.12 });
    for (const turn of [25, 115]) mass(a, put(bar(-42, -7, 84, 14, 5), 62, 170, turn), NIGHT, 3);
    a.ball(62, 170, 11, 11, yellow, { shade: 0.12 });
    a.tube('M176 442L414 442C434 442 448 434 458 420M238 370L226 442M372 372L386 442', 15, NIGHT);
  }),
];
