/**
 * The Easter pack: eggs and sweets, and what spring brings.
 * One picture is one thing, so that they can also be counted. The basket and the nest hold three eggs each.
 * Only the lamb has the family face. The rabbit is a sweet: its face is moulded in chocolate like the rest of it.
 */
import { object } from '../define.ts';
import { blade, far, fluff, mirror, snout } from './animals-farm.ts';
import { flip, follow, limb, move, outline, oval, trace, twin, type Joint } from './animals-wild.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { chance, fill, hoop, line, poly, tone } from './pack-farm.ts';
import { mix, polygon, RAMPS, roundRect, type Art, type Ramp } from '../../../art/src/kit.ts';

/* ---------- materials ---------- */

const GOLD: Ramp = { light: '#FFF3B8', base: '#FFC936', deep: '#EF9420', shade: '#A8580F' };
const WHITE: Ramp = { light: '#FFFFFF', base: '#FFFAF3', deep: '#E3D0EC', shade: '#B79AD6' };
const CHOCOLATE: Ramp = { light: '#B57047', base: '#7F4229', deep: '#57291D', shade: '#371713' };

/* ---------- volume ---------- */

/** Paints areas of a form in another colour. They take the light and the shade of the whole form. */
type Coat = (areas: string, paint: Ramp) => void;

/** A solid whose core shade is `px` wide. Its outline is stored once and used for every step of the volume, which keeps the files small. */
function form(a: Art, d: string, paint: Ramp, px: number, inside?: (coat: Coat) => void) {
  const id = a.def((key) => `<path id="${key}" d="${d}"/>`);
  const clip = a.def((key) => `<clipPath id="${key}"><use href="#${id}"/></clipPath>`);
  const layer = (color: string, k: number) => `<use href="#${id}" fill="${color}"${k ? ` transform="translate(${round(-px * k)} ${round(-px * k * 1.15)})"` : ''}/>`;
  const steps = (r: Ramp) => a.raw(layer(r.deep, 0) + (px > 3 ? layer(mix(r.deep, r.base, 0.55), 0.55) : '') + layer(a.volume(r), 1));
  a.raw(`<g clip-path="url(#${clip})">`);
  steps(paint);
  inside?.((areas, other) => a.clip(areas, () => steps(other)));
  a.raw('</g>');
}

/** The place of a point after `put`, for highlights and other round marks. */
const spot = (x: number, y: number, ...at: [x: number, y: number, turn?: number, scale?: number]): Point => put(`${x} ${y}`, ...at).split(' ').map(Number) as Point;

/** Round grains that share one line: sugar, specks. */
const grains = (list: Point[]) => list.map(([x, y]) => `M${round(x)} ${round(y)}l0 .1`).join('');

/* ---------- eggs ---------- */

/** Half of the width of an egg at the share `v` of its height: 0 is its tip, 1 its blunt end. */
function girth(v: number): number {
  const [xs, ys] = v < 0.605 ? [[0, 0.62, 1, 1], [0, 0, 0.34, 0.605]] : [[1, 1, 0.58, 0], [0.605, 0.85, 1, 1]];
  const at = (p: number[], t: number) => (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3];
  let [low, high] = [0, 1];
  for (let i = 0; i < 20; i++) {
    const t = (low + high) / 2;
    if (at(ys, t) < v) low = t;
    else high = t;
  }
  return at(xs, low);
}

/**
 * An egg around the origin that stands upright, and the pattern on it. `v` runs from its tip (0) to its foot (1), `lon` goes around it: 0 faces us.
 * Everything is made of pairs, so that `put` can lay the egg anywhere.
 */
function shell(high: number, wide = high * 0.38, tilt = 0.2) {
  const y = (v: number) => (v - 0.5) * high;
  const r = (v: number) => wide * girth(v);
  const on = (lon: number, v: number): Point => [round(r(v) * Math.sin(rad(lon))), round(y(v) + r(v) * tilt * Math.cos(rad(lon)))];
  const hem = (v: number, back = false) => hoop(0, y(v), r(v), r(v) * tilt, back ? 90 : -90, back ? -90 : 90);
  const [x, top, up, low, mid] = [wide, -high / 2, y(0.34), y(0.85), y(0.605)].map(round);
  const [side, tip, foot] = [wide * 2, wide * 0.62, wide * 0.58].map(round);
  return {
    on,
    hem,
    d: `M0 ${top}C${tip} ${top} ${x} ${up} ${x} ${mid}C${x} ${low} ${foot} ${-top} 0 ${-top}C${-foot} ${-top} ${-x} ${low} ${-x} ${mid}C${-x} ${up} ${-tip} ${top} 0 ${top}Z`,
    /** Everything between two heights. */
    belt: (v0: number, v1: number) => `M${-side} ${round(y(v0))}${hem(v0).replace('M', 'L')}L${side} ${round(y(v0))}L${side} ${round(y(v1))}${hem(v1, true).replace('M', 'L')}L${-side} ${round(y(v1))}Z`,
    /** Round dots. They get narrow towards the sides. */
    dots: (v: number, lons: number[], size: number) => lons.map((lon) => oval(...on(lon, v), size * Math.max(0.35, Math.cos(rad(lon))), size)).join(''),
    /** A zigzag around the egg with soft corners. */
    zigzag: (v: number, swing: number, teeth: number, thick: number) => {
      const [over, under] = [-thick, thick].map((shift) => Array.from({ length: teeth * 2 + 1 }, (_, i) => on(-100 + (i * 200) / (teeth * 2), v + (i % 2 ? -swing : swing) + shift)));
      return polygon([...over, ...under.reverse()], 0.1);
    },
  };
}

/** Evenly spread places around the front of an egg. */
const around = (count: number, reach = 72) => Array.from({ length: count }, (_, i) => -reach + (i * reach * 2) / (count - 1));

/* ---------- ribbon ---------- */

/** The two loose ends of a bow. They wave a little. */
function ends(x: number, y: number, s: number, { turn = 0, tails = 1 } = {}): string[] {
  const end = put('M-4 4C14 26 20 50 42 72C52 82 64 90 76 97L82 122L97 106L118 101C98 88 84 74 74 54C62 28 44 8 16 -4Z', 0, 0, 0, tails);
  return [end, flip(end)].map((d) => put(d, x, y, turn, s));
}

/** A bow of satin around (x, y). We look into its two loops. `tails` is the length of its loose ends: 0 for none. */
function bow(a: Art, x: number, y: number, s: number, paint: Ramp, { turn = 0, tails = 1 } = {}) {
  const at = (d: string) => put(d, x, y, turn, s);
  const both = [(d: string) => at(d), (d: string) => at(flip(d))];
  if (tails) ends(x, y, s, { turn, tails }).forEach((d, i) => form(a, d, paint, 5 * s, () => {
    a.line(both[i](put('M8 6C28 24 42 60 80 90', 0, 0, 0, tails)), paint.deep, 3.5 * s, 0.6);
    a.dot(x, y + 8 * s, 42 * s, 32 * s, glow(a, paint.shade, 0.8));
  }));
  for (const m of both) form(a, m('M0 -7C16 -48 62 -86 102 -78C136 -70 138 -8 112 14C84 34 28 24 0 10Z'), paint, 8 * s, () => {
    a.flat(m('M30 -9C48 -38 80 -60 99 -53C112 -46 108 -16 90 -6C70 4 46 3 30 -9Z'), mix(paint.deep, paint.shade, 0.6));
    a.flat(m('M30 -9C48 -38 80 -60 99 -53C82 -51 58 -34 42 -5Z'), paint.shade, 0.5);
    a.line(m('M13 8C34 16 62 19 88 13'), paint.deep, 4 * s, 0.55);
  });
  form(a, at('M-24 -18C-22 -30 22 -30 24 -18C28 -6 28 8 24 20C20 30 -20 30 -24 20C-28 8 -28 -6 -24 -18Z'), paint, 6 * s, () => a.line(at('M-10 -20C-14 -6 -14 8 -10 22M10 -20C14 -6 14 8 10 22'), paint.deep, 3.5 * s, 0.55));
  a.shine(x - 6 * s, y - 15 * s, 9 * s, 4 * s, -12, 0.75);
}

/* ---------- moulds ---------- */

/** A line that was pressed into chocolate: its lower right edge catches the light. */
function carve(a: Art, d: string, width: number, paint: Ramp) {
  a.line(move(d, width * 0.36, width * 0.46), paint.light, width, 0.8);
  a.line(d, paint.shade, width, 0.9);
}

/** Draws everywhere but in `hole`. */
function without(a: Art, hole: string, content: () => void) {
  const id = a.def((key) => `<clipPath id="${key}"><path clip-rule="evenodd" d="M-99 -99H700V700H-99Z${hole}"/></clipPath>`);
  a.raw(`<g clip-path="url(#${id})">`);
  content();
  a.raw('</g>');
}

/** The raised pattern of a mould: a shadow in the grooves, a bright edge towards the sun and a dark one on the other side. */
function relief(a: Art, d: string, paint: Ramp, px: number, face = a.volume(paint)) {
  const id = a.def((key) => `<path id="${key}" d="${d}"/>`);
  const shift = (k: number) => (k ? ` transform="translate(${round(px * k)} ${round(px * k * 1.15)})"` : '');
  const [whole, top] = [0, -0.8].map((k) => a.def((key) => `<clipPath id="${key}"><use href="#${id}"${shift(k)}/></clipPath>`));
  const use = (color: string, k: number, opacity = 1) => `<use href="#${id}" fill="${color}"${shift(k)}${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`;
  a.raw(`${use(paint.shade, 0.85, 0.45)}<g clip-path="url(#${whole})">${use(mix(paint.base, paint.deep, 0.75), 0)}<g clip-path="url(#${top})">${use(mix(paint.light, '#FFFFFF', 0.45), 0)}${use(face, 0.5)}</g></g>`);
}

/** A hollow that was pressed into chocolate. */
function press(a: Art, d: string, px: number, paint: Ramp) {
  a.flat(move(d, px * 0.5, px * 0.62), paint.light, 0.8);
  a.clip(d, () => {
    a.flat(d, paint.shade);
    a.flat(move(d, px, px * 1.15), mix(paint.deep, paint.shade, 0.35));
  });
}

export default [
  object('easter-egg', (a) => {
    const { purple, yellow, pink } = RAMPS;
    const egg = shell(452, 172);
    const at = (d: string) => put(d, 256, 257);
    form(a, at(egg.d), purple, 19, (coat) => {
      coat(at(egg.belt(0.18, 0.295) + egg.belt(0.685, 0.8)), pink);
      coat(at(egg.belt(0.16, 0.192) + egg.belt(0.283, 0.315) + egg.belt(0.665, 0.697) + egg.belt(0.788, 0.82) + egg.zigzag(0.49, 0.062, 4, 0.034)), yellow);
      coat(at(egg.dots(0.2375, around(7), 11) + egg.dots(0.7425, around(7), 12.5) + egg.dots(0.405, [-50, 0, 50], 14) + egg.dots(0.575, [-75, -25, 25, 75], 14) + egg.dots(0.085, [-60, -20, 20, 60], 9) + egg.dots(0.895, [-60, -30, 0, 30, 60], 11)), WHITE);
    });
    a.shine(162, 160, 19, 50, 26, 0.8);
  }),

  object('easter-basket', (a) => {
    const cane: Ramp = { light: '#FBD3A0', base: '#D18E4E', deep: '#A05F35', shade: '#5F3425' };
    const { turquoise, pink, yellow, purple, leaf, coral } = RAMPS;
    const [cx, top, low, flat] = [256, 322, 452, 0.24];
    const radius = (t: number) => 178 + 40 * t * (1 - t) - 40 * t * t;
    /** A place on the side: `lon` goes around, `t` from the rim down to the foot. */
    const at = (lon: number, t: number) => {
      const turn = rad(Math.max(-90, Math.min(90, lon)));
      return `${Math.round(cx + radius(t) * Math.sin(turn))} ${Math.round(top + (low - top) * t + radius(t) * flat * Math.cos(turn))}`;
    };
    /** Strands that cross at a slant, along a curve: `out` goes to its outer side. */
    const plait = (point: (t: number, out: number) => Point, from: number, to: number, count: number, wide: number, lit: (t: number) => number) => {
      const step = (to - from) / count;
      a.line(line(Array.from({ length: count + 1 }, (_, i) => point(from + i * step, 0))), cane.shade, wide * 2);
      fill(a, Array.from({ length: count }, (_, i): [string, string] => {
        const t = from + (i + 0.5) * step;
        const p = (dt: number, out: number) => point(t + dt * step, out * wide).map(Math.round).join(' ');
        return [`M${p(-0.95, -0.85)}C${p(0.05, -1.75)} ${p(0.2, 0.25)} ${p(0.95, 0.85)}C${p(-0.05, 1.75)} ${p(-0.2, -0.25)} ${p(-0.95, -0.85)}Z`, tone(cane, lit(t))];
      }));
    };
    a.flat(oval(cx, top, 174, 174 * flat), a.linear([[0, '#5A2F22'], [1, '#A2673C']]));
    const ring = (t: number, out: number): Point => [cx + (178 + out * 0.6) * Math.sin(rad(t)), top + (178 * flat + out * 0.95) * Math.cos(rad(t))];
    plait(ring, 98, 262, 12, 11, () => 0.4);
    const arch = (t: number, out: number): Point => [cx - (174 + out) * Math.cos(rad(t)), top - (250 + out) * Math.sin(rad(t))];
    plait(arch, 0, 180, 21, 13, (t) => 0.95 - Math.max(0, t - 50) / 160);
    const blades = (list: [x: number, y: number, lean: number, high: number][], half: number) => list.map(([x, y, lean, high]) => `M${x - half} ${y}Q${Math.round(x - half * 0.6 + lean * 0.2)} ${Math.round(y - high * 0.6)} ${x + lean} ${y - high}Q${Math.round(x + half + lean * 0.4)} ${Math.round(y - high * 0.5)} ${x + half} ${y}Z`).join('');
    a.flat(blades([[118, 322, -10, 66], [140, 326, -4, 84], [206, 320, 6, 70], [308, 320, -4, 66], [374, 324, 8, 80], [394, 322, 12, 62]], 8), leaf.deep);
    const egg = shell(176, 66);
    const painted = (x: number, y: number, turn: number, paint: Ramp, pattern: (coat: Coat, go: (d: string) => string) => void) => {
      const go = (d: string) => put(d, x, y, turn);
      form(a, go(egg.d), paint, 9, (coat) => pattern(coat, go));
      a.shine(...spot(-27, -36, x, y, turn), 8, 20, turn + 24, 0.8);
    };
    painted(256, 236, 0, pink, (coat, go) => coat(go(egg.belt(0.24, 0.29) + egg.zigzag(0.4, 0.045, 5, 0.028) + egg.belt(0.52, 0.57)), WHITE));
    painted(166, 270, -17, turquoise, (coat, go) => coat(go(egg.dots(0.15, [18], 8) + egg.dots(0.3, [2, 46], 8.5) + egg.dots(0.45, [-24, 22, 66], 9) + egg.dots(0.6, [-46, 0, 44], 9)), WHITE));
    painted(346, 270, 17, yellow, (coat, go) => {
      coat(go(egg.belt(0.18, 0.28) + egg.belt(0.46, 0.56)), purple);
      coat(go(egg.dots(0.37, around(5, 60), 7)), coral);
    });
    a.flat(blades([[106, 344, -10, 46], [152, 360, -12, 62], [216, 370, -14, 76], [262, 370, 6, 60], [302, 370, 16, 78], [366, 358, 12, 60], [410, 342, 10, 44]], 9), leaf.base);
    a.flat(blades([[126, 352, -6, 52], [184, 366, 8, 60], [238, 372, 10, 80], [282, 370, -8, 64], [332, 366, -6, 62], [390, 352, 6, 54]], 9), mix(leaf.base, leaf.light, 0.55));
    // The side: every cane runs over one stake and under the next one.
    const profile = Array.from({ length: 6 }, (_, i) => i / 5);
    const side = `${hoop(cx, top, radius(0), radius(0) * flat)}${profile.slice(1).map((t) => `L${at(90, t)}`).join('')}${hoop(cx, low, radius(1), radius(1) * flat, 90, -90).replace(/^M[-\d.]+ [-\d.]+/, '')}${[...profile].reverse().slice(1).map((t) => `L${at(-90, t)}`).join('')}Z`;
    a.clip(side, () => {
      a.flat(side, cane.shade);
      const rows = 5;
      const parts: [string, string][] = [];
      const shine: string[] = [];
      for (let row = 0; row < rows; row++) for (let i = -5; i <= 5; i++) {
        const mid = i * 18;
        const over = (row + i) % 2 === 0;
        const [t0, t1, m] = [(row + 0.05) / rows, (row + 0.97) / rows, (row + 0.51) / rows];
        const lit = 0.84 - ((mid + 34) / 118) ** 2 * 0.75 - (row ? 0 : 0.3);
        const [half, lift, bulge] = over ? [13, 0.05, 0.03] : [4.4, 0.08, 0.02];
        parts.push([`M${at(mid - half, m - lift)}Q${at(mid, t0 - bulge)} ${at(mid + half, m - lift)}L${at(mid + half, m + lift)}Q${at(mid, t1 + bulge)} ${at(mid - half, m + lift)}Z`, tone(cane, over ? lit : lit - 0.4)]);
        if (over && Math.abs(mid) < 80) shine.push(`M${at(mid - half + 4, m - 0.05)}Q${at(mid, t0 + 0.02)} ${at(mid + half - 6, m - 0.05)}`);
      }
      fill(a, parts);
      a.line(shine.join(''), '#FFF0D2', 4, 0.6);
    });
    plait(ring, -92, 92, 18, 13, (t) => 0.88 - Math.max(0, t + 40) / 190);
    // Cane is wound around the ends of the handle.
    for (const x of [-1, 1]) {
      a.flat(roundRect(cx + x * 177 - 17, top - 29, 34, 51, 5), cane.shade);
      form(a, [0, 1, 2, 3].map((i) => roundRect(cx + x * 177 - 18, top - 30 + i * 13, 36, 12, 6)).join(''), x < 0 ? { ...cane, base: '#E2A668' } : { ...cane, light: '#D9984F', base: '#C07F43' }, 3.2);
    }
    bow(a, 256, 74, 0.86, coral, { tails: 0.9 });
  }),

  object('chocolate-bunny', (a) => {
    const paint = CHOCOLATE;
    // A moulded figure stands on a small foot of its own.
    const foot = 'M106 452C106 436 176 428 256 428C336 428 406 436 406 452L408 468C408 486 340 494 256 494C172 494 104 486 104 468Z';
    form(a, foot, { ...paint, base: '#6B3522' }, 7, () => {
      a.dot(256, 451, 150, 21, a.linear([[0, '#A9643E'], [1, '#82452B']], 20));
      a.dot(262, 462, 116, 14, paint.shade, 0.55);
    });
    // The ears. Somebody could not wait and took a bite.
    const ear = blade([216, 176], [180, 24], 76, { bend: -8, tip: 0.66, root: 0.6, belly: 0.5 });
    const inner = blade([213, 154], [184, 50], 34, { bend: -8, tip: 0.62, root: 0.5, belly: 0.5 });
    form(a, ear, paint, 9, () => press(a, inner, 5, paint));
    const hole = 'M400 124C378 124 363 113 365 98C350 97 341 85 345 71C333 67 327 55 333 42C330 36 331 28 336 22L340 8L400 8Z';
    without(a, hole, () => form(a, mirror(ear, 256), paint, 9, () => {
      press(a, mirror(inner, 256), 5, paint);
      a.line(hole, '#C78A60', 17);
      a.line(grains([[337, 54], [349, 83], [370, 108], [356, 90]]), '#8E5233', 4, 0.8);
    }));
    // The body, two strong legs and two small arms.
    const body = twin(256, [[256, 268], [310, 282], [348, 344], [362, 410], [336, 458], [256, 466]]);
    const head = twin(256, [[256, 118], [318, 134], [354, 196], [340, 256], [302, 284], [256, 290]]);
    form(a, body, paint, 15);
    for (const side of [-1, 1]) {
      form(a, oval(256 + side * 78, 402, 48, 56, side * -8), paint, 9);
      form(a, oval(256 + side * 58, 452, 56, 23), paint, 7, () => carve(a, `M${256 + side * 74 - 9} 440L${256 + side * 74 - 8} 451M${256 + side * 74 + 9} 440L${256 + side * 74 + 9} 451`, 4.5, paint));
      form(a, limb([[256 + side * 50, 308, 19], [256 + side * 55, 346, 19], [256 + side * 33, 378, 17]]), paint, 6);
    }
    a.clip(body, () => a.flat(move(head, 5, 20), paint.shade, 0.5));
    form(a, head, paint, 13, () => carve(a, 'M200 240L172 234M200 252L174 254M312 240L338 234M312 252L336 254', 4.5, paint));
    // The face is part of the mould.
    for (const side of [-1, 1]) {
      const x = 256 + side * 46;
      a.dot(x + 1.5, 201, 17, 21, paint.shade, 0.75);
      a.dot(x + 3, 205, 15, 18, paint.light, 0.6);
      form(a, oval(x, 200, 14, 18), { ...paint, light: '#A05F3C', base: '#6A3421' }, 4);
      a.shine(x - 4, 191, 4.6, 6, 24, 0.75);
    }
    carve(a, 'M256 240L256 252M256 252C250 266 232 266 226 254M256 252C262 266 280 266 286 254', 6, paint);
    form(a, 'M236 226Q256 216 276 226Q274 241 256 248Q238 241 236 226Z', paint, 4);
    a.shine(248, 227, 7, 3, -8, 0.8);
    // The ribbon with its bell.
    bow(a, 256, 304, 0.58, GOLD, { tails: 0 });
    a.dot(259, 341, 20, 20, paint.shade, 0.6);
    a.ball(256, 335, 20, 20, GOLD, { shade: 0.12 });
    a.line('M243 335Q256 341 269 335', GOLD.shade, 4);
    a.dot(256, 346, 4, 3.6, GOLD.shade);
    a.line('M174 190C180 164 194 148 214 140', '#FFFFFF', 11, 0.75);
    a.shine(170, 216, 5, 8, 10, 0.6);
    a.line('M172 112C168 90 168 72 172 58', '#FFFFFF', 7, 0.6);
    a.line('M142 396C144 382 150 370 160 362', '#FFFFFF', 8, 0.6);
    a.line('M118 470C136 478 156 482 178 484', '#FFFFFF', 5, 0.4);
  }),

  object('chocolate-egg', (a) => {
    const paint = CHOCOLATE;
    const foil: Ramp = { light: '#FFB9D8', base: '#F0559A', deep: '#BC2374', shade: '#761753' };
    const silver: Ramp = { light: '#FFFFFF', base: '#DFE3F7', deep: '#9EA4D4', shade: '#6F75AE' };
    const egg = shell(452, 172);
    const at = (d: string) => put(d, 256, 250);
    const fold: Point[] = [[78, 254], [94, 282], [128, 296], [168, 310], [212, 313], [256, 319], [300, 314], [344, 311], [384, 296], [418, 281], [434, 254]];
    form(a, at(egg.d), paint, 18, () => {
      carve(a, at(line(Array.from({ length: 13 }, (_, i) => egg.on(-90 + i * 15, 0.255 + (i % 2 ? -0.04 : 0.04))))), 7, paint);
      carve(a, at(egg.hem(0.14) + egg.hem(0.365)), 7, paint);
      a.line(trace(fold.map(([x, y]): Point => [x, y - 8])), paint.shade, 14, 0.4);
      a.line('M382 128C402 164 414 200 418 240', '#C98A5E', 7, 0.5);
    });
    a.shine(170, 146, 17, 46, 28, 0.85);
    a.shine(136, 214, 7, 14, 16, 0.65);
    // Foil lies close to the lower half. It creases where it was pulled, and every little face mirrors another part of the room.
    const flank = [0.52, 0.6, 0.7, 0.8, 0.89, 0.96].map((v): Point => [egg.on(90, v)[0] * 1.03, 252 + (v - 0.5) * 456]);
    const cup = `${trace([...flank.map(([x, y]): Point => [256 + x, y]), [256, 482], ...[...flank].reverse().map(([x, y]): Point => [256 - x, y])])}${line(fold).replace('M', 'L')}Z`;
    form(a, cup, foil, 16, () => {
      a.flat('M88 340L118 366L132 424ZM196 372L212 470L180 440ZM318 372L330 420L296 474ZM150 412L190 424L214 474ZM246 424L272 438L252 478Z', '#FFFFFF', 0.45);
      a.flat('M132 424L118 366L166 390L186 456ZM212 470L226 392L246 424L252 478ZM330 420L352 396L372 424Z', '#FFD0E5', 0.5);
      a.flat('M190 424L212 380L212 470ZM272 438L318 372L296 474ZM404 330L436 330L396 404ZM372 424L396 404L346 452ZM84 330L132 424L100 390Z', foil.deep, 0.6);
      a.flat('M404 330L396 404L384 360ZM318 372L296 474L304 410Z', foil.shade, 0.5);
      a.flat('M112 378L128 386L148 436L130 414ZM246 428L256 432L248 466Z', '#FFFFFF', 0.9);
    });
    // Where it was opened, the foil is folded out: its silver side shows, crumpled and torn.
    const torn: Point[][] = [
      [[48, 262], [22, 300], [54, 326]],
      [[88, 320], [86, 366], [122, 372]],
      [[142, 336], [158, 396], [186, 378]],
      [[196, 346], [212, 368], [232, 368]],
      [[240, 350], [264, 420], [292, 386]],
      [[298, 346], [316, 370], [330, 362]],
      [[338, 338], [372, 398], [386, 356]],
      [[392, 330], [412, 356], [426, 332]],
      [[430, 312], [470, 338], [478, 306]],
      [[458, 288], [490, 272], [462, 250]],
    ];
    const hem = `${line([fold[0], ...torn.flat()])}${line([...fold].reverse()).replace('M', 'L')}Z`;
    a.clip(cup, () => a.flat(move(hem, 5, 15), foil.shade, 0.5));
    a.flat(hem, silver.base);
    const lit = [0.7, 1, 0.85, 0.5, 1, 0.6, 0.9, 0.45, 0.7, 0.45];
    fill(a, torn.flatMap(([valley, tip, side], i): [string, string][] => {
      const next = torn[i + 1]?.[0] ?? fold[10];
      const [from, to] = [fold[i], fold[i + 1]];
      const top: Point = [(from[0] + to[0]) / 2 - 4, (from[1] + to[1]) / 2 + 3];
      return [
        [poly(from, top, tip, valley), tone(silver, lit[i])],
        [poly(top, side, tip), mix(tone(silver, lit[i] - 0.5), foil.light, 0.35)],
        [poly(top, to, side), tone(silver, lit[i] - 0.15)],
        [poly(to, next, side), mix(tone(silver, lit[i] - 0.8), foil.base, 0.18)],
      ];
    }));
    a.line(line(fold), silver.deep, 7);
    a.line(line(fold.map(([x, y]): Point => [x - 1, y - 2])), '#FFFFFF', 5);
  }),

  object('easter-bell', (a) => {
    const turn = -12;
    const [px, py] = [222, 146];
    const at = (d: string) => put(d, px, py, turn);
    const f = 0.2;
    const inside: Ramp = { light: '#D9862A', base: '#B0600F', deep: '#7A360C', shade: '#4A1C0C' };
    const { turquoise } = RAMPS;
    const profile: Point[] = [[0, 2], [40, 6], [86, 26], [108, 66], [116, 122], [130, 178], [158, 226], [186, 262], [189, 276]];
    /** Half of the width of the bell at the height `y`. */
    const wide = (y: number) => {
      const i = Math.max(1, profile.findIndex(([, v]) => v >= y));
      const [[x0, y0], [x1, y1]] = [profile[i - 1], profile[i]];
      return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
    };
    const on = (lon: number, y: number): Point => spot(wide(y) * Math.sin(rad(lon)), y - wide(y) * f * Math.cos(rad(lon)), px, py, turn);
    // We look up into the bell a little.
    form(a, at(oval(0, 276, 189, 189 * f)), GOLD, 5);
    const mouth = at(oval(0, 277, 168, 168 * f * 0.94));
    a.flat(mouth, a.linear([[0, inside.shade], [1, inside.base]], 80));
    a.clip(mouth, () => a.dot(...spot(60, 304, px, py, turn), 90, 26, glow(a, '#F0A030', 0.6)));
    a.tube(at('M-6 190L20 296'), 17, { ...GOLD, base: '#E8A021', deep: '#A8580F' }, { gloss: false });
    const [bx, by] = spot(22, 306, px, py, turn);
    a.ball(bx, by, 34, 34, GOLD, { shade: 0.1 });
    a.line(at(hoop(0, 277, 186, -186 * f)), GOLD.deep, 5);
    const right = trace(profile);
    const left = trace([...profile].reverse().map(([x, y]) => [-x, y])).replace('M', 'L');
    form(a, at(`${right}${hoop(0, 276, 189, -189 * f, 90, -90).replace(/^M[-\d.]+ [-\d.]+/, '')}${left}Z`), GOLD, 17, () => {
      const band = (y: number) => at(hoop(0, y, wide(y) + 6, -(wide(y) + 6) * f));
      for (const y of [72, 86, 194, 238]) {
        a.line(band(y + 5), GOLD.deep, 7, 0.9);
        a.line(band(y), '#FFF3B8', 5, 0.95);
      }
      // A row of beads runs around the bell.
      for (const lon of [-68, -49, -30, -10, 10, 30, 49, 68]) {
        const [x, y] = on(lon, 217);
        const narrow = 9.5 * Math.cos(rad(lon * 0.8));
        a.dot(x + 1.5, y + 3, narrow, 9.5, GOLD.shade, 0.55);
        a.dot(x, y, narrow, 9.5, '#FFDB63');
        a.dot(x - narrow * 0.3, y - 3, narrow * 0.42, 3.4, '#FFFFFF', 0.9);
      }
      for (const d of ends(px, py - 14, 1.2, { turn: -5 })) a.flat(move(d, 6, 11), GOLD.shade, 0.35);
      // Metal mirrors the room.
      a.line(trace([on(-27, 112), on(-27, 140), on(-28, 168)]), '#FFFFFF', 15, 0.85);
      a.line(trace([on(62, 146), on(62, 160), on(62, 176)]), '#FFFFFF', 7, 0.5);
      a.line(trace([on(-58, 252), on(-44, 254), on(-30, 255)]), '#FFFFFF', 7, 0.75);
    });
    bow(a, px, py - 14, 1.2, turquoise, { turn: -5 });
  }),

  object('maamoul', (a) => {
    const dough: Ramp = { light: '#FFF0CE', base: '#F2CC90', deep: '#D49C5B', shade: '#9A6536' };
    const sugared: Ramp = { light: '#FFFFFF', base: '#FBE5BF', deep: '#E9C388', shade: dough.shade };
    const [cx, cy, wide, flat] = [256, 268, 218, 0.8];
    /** A place on the low dome: `r` runs from its middle to the ground. */
    const on = (r: number, t: number): Point => [round(cx + wide * r * Math.cos(rad(t))), round(cy + wide * r * flat * Math.sin(rad(t)) - 58 * (1 - r ** 3))];
    const teeth = 22;
    const step = 360 / teeth;
    /** A ridge from `r0` to `r1`, `half` degrees wide to each side. */
    const ridge = (t: number, r0: number, r1: number, half: number, foot = 0.8) => outline([[...on(r0, t), 0.3], on(r0 + (r1 - r0) * 0.5, t - half), on(r0 + (r1 - r0) * 0.86, t - half * foot), on(r1, t), on(r0 + (r1 - r0) * 0.86, t + half * foot), on(r0 + (r1 - r0) * 0.5, t + half)]);
    const edge = `M${on(0.985, 0).join(' ')}${Array.from({ length: teeth }, (_, i) => {
      const [p, q] = [on(0.985, i * step), on(0.985, (i + 1) * step)];
      const r = round(Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.7);
      return `A${r} ${r} 0 0 1 ${q.join(' ')}`;
    }).join('')}Z`;
    a.group('translate(0 15)', () => form(a, edge, { ...dough, light: '#E3AC69', base: '#CF9350', deep: '#A86C35' }, 9));
    form(a, edge, { ...dough, base: '#E9BB79' }, 12, () => {
      // The ridges at the back are seen from the side: they are low and cast less shade.
      const rim = Array.from({ length: teeth }, (_, i) => ({ far: i >= 12 && i <= 20, d: ridge((i + 0.5) * step, 0.72, 1.01, 6.3, 0.95) }));
      relief(a, rim.filter(({ far }) => far).map(({ d }) => d).join(''), dough, 2.8, a.linear([[0, '#FBE2B4'], [0.5, dough.base]], 0));
      relief(a, rim.filter(({ far }) => !far).map(({ d }) => d).join(''), dough, 4.4);
      const top = outline(Array.from({ length: 12 }, (_, i) => on(0.71, i * 30)));
      a.flat(top, dough.deep, 0.35);
      relief(a, outline(Array.from({ length: 8 }, (_, i) => on(0.12, i * 45))) + Array.from({ length: 12 }, (_, i) => ridge(i * 30 + 15, 0.17, 0.67, 11.6)).join(''), sugared, 6);
      a.line(Array.from({ length: 12 }, (_, i) => `M${on(0.34, i * 30 + 15).join(' ')}L${on(0.54, i * 30 + 15).join(' ')}`).join(''), dough.deep, 4, 0.5);
      // Icing sugar.
      const dust = (count: number, seed: number, reach: number) => grains(Array.from({ length: count }, (_, i): Point => {
        const [x, y] = on(Math.sqrt(chance(i * 3 + seed)) * reach, chance(i * 7 + seed) * 360);
        return [x - 10, y - 10];
      }));
      a.line(dust(80, 1, 0.94), '#FFFFFF', 3.4, 0.95);
      a.line(dust(40, 20, 0.8), '#FFFFFF', 5, 0.9);
      a.line(dust(14, 50, 0.6), '#FFFFFF', 7, 0.85);
    });
  }),

  object('lamb', (a) => {
    const wool: Ramp = { light: '#FFFCF6', base: '#FDEED8', deep: '#E4C49E', shade: '#C09876' };
    const skin: Ramp = { light: '#FFE2C6', base: '#E8B48E', deep: '#C08565', shade: '#8C584C' };
    const hoof: Ramp = { light: '#A79DC6', base: '#6F6796', deep: '#524A78', shade: '#37305A' };
    const at = 'translate(340 180) rotate(4)';
    const head = 'M0 -90C48 -90 80 -58 80 -12C80 42 50 92 0 92C-50 92 -80 42 -80 -12C-80 -58 -48 -90 0 -90Z';
    /** A long thin leg with a knee. */
    const leg = (x: number, low: number, paint: Ramp, shoe: Ramp) => form(a, outline([[x, 320], [x + 38, 320], [x + 36, 388], [x + 38, 404], [x + 32, 426], [x + 35, low - 26], [x + 39, low - 8], [x + 32, low, 0.4], [x + 3, low, 0.4], [x - 4, low - 8], [x + 1, low - 26], [x + 4, 426], [x - 2, 404], [x, 388]]), paint, 7, (coat) => {
      coat(`M${x - 10} ${low - 28}Q${x + 18} ${low - 38} ${x + 50} ${low - 28}L${x + 50} ${low + 5}L${x - 10} ${low + 5}Z`, shoe);
      a.line(`M${x + 19} ${low - 17}L${x + 19} ${low + 4}`, shoe.shade, 4, 0.6);
    });
    const curls = (list: Point[], s: number) => a.line(list.map(([x, y]) => put('M-13 3C-13 -14 13 -14 13 3C13 13 -3 14 -3 4', x, y, 0, s)).join(''), wool.deep, 5.5 * s, 0.9);
    const under = (dx: number, dy: number) => a.group(`translate(${dx} ${dy}) ${at}`, () => a.flat(head, wool.deep), 0.9);
    leg(164, 468, far(skin), far(hoof));
    leg(262, 468, far(skin), far(hoof));
    leg(112, 482, skin, hoof);
    leg(222, 482, skin, hoof);
    form(a, fluff(72, 296, 27, 48, 9), wool, 8, () => curls([[66, 280], [72, 318]], 0.8));
    form(a, fluff(194, 290, 116, 76, 13, 6), wool, 13, () => {
      under(-4, 18);
      curls([[124, 264], [168, 240], [158, 294], [210, 320], [120, 324], [226, 262]], 1);
    });
    form(a, fluff(300, 276, 60, 54, 9, 10), wool, 9, () => under(3, 22));
    a.tube('M292 240C296 308 364 318 378 248', 18, RAMPS.sky);
    a.group(at, () => {
      const ear = 'M-58 -32C-88 -48 -126 -28 -134 10C-110 28 -78 22 -58 4Z';
      const inner = 'M-68 -20C-90 -30 -112 -16 -120 8C-102 16 -82 13 -68 -1Z';
      for (const m of [(d: string) => d, (d: string) => mirror(d)]) form(a, m(ear), skin, 6, () => a.flat(m(inner), '#F9A8B8'));
      form(a, head, skin, 11, () => {
        a.dot(4, -56, 78, 26, skin.deep, 0.45);
        a.cheeks(0, 38, 112, 20, 0.42);
      });
      form(a, fluff(0, -78, 62, 32, 9, 10), wool, 8, () => curls([[-26, -82], [18, -86]], 0.8));
      a.eyes(0, 4, 96, 18);
      snout(a, 0, 40, 0.95, '#C9506E');
    });
    // A spring flower on the ribbon.
    form(a, [0, 72, 144, 216, 288].map((t) => oval(...spot(0, -14, 322, 300, t), 12.5, 12.5)).join(''), RAMPS.pink, 4);
    a.ball(322, 300, 9.5, 9.5, 'yellow', { shade: 0.12 });
  }),

  object('tulip', (a) => {
    const { red } = RAMPS;
    const green: Ramp = { light: '#B6E88F', base: '#4DB568', deep: '#278C64', shade: '#176858' };
    /** A long leaf along a spine: folded in the middle, with veins from end to end. */
    const leaf = (spine: Joint[]) => {
      const last = spine.length - 1;
      const vein = (share: number, from = 0.4, to = last - 0.35) => trace(Array.from({ length: 5 }, (_, i): Point => {
        const { x, y, dx, dy, half } = follow(spine, from + ((to - from) * i) / 4);
        return [x + dy * half * share, y - dx * half * share];
      }));
      form(a, limb(spine), green, 8, () => {
        a.flat(`${vein(0, 0, last)}${trace(Array.from({ length: 5 }, (_, i): Point => {
          const { x, y, dx, dy, half } = follow(spine, last - (last * i) / 4);
          return [x - dy * half * 1.4, y + dx * half * 1.4];
        })).replace('M', 'L')}Z`, green.deep, 0.32);
        a.line(vein(-0.5) + vein(0.5), green.deep, 3.5, 0.4);
        a.line(vein(0, 0.2, last - 0.1), green.light, 5, 0.75);
      });
    };
    leaf([[258, 470, 9], [300, 418, 27], [346, 346, 34], [390, 280, 29], [438, 256, 15], [470, 290, 0]]);
    a.tube('M256 236C250 320 262 400 254 486', 26, 'leaf');
    leaf([[256, 474, 11], [206, 424, 28], [152, 354, 35], [108, 274, 27], [78, 190, 0]]);
    const back: Ramp = { ...red, light: '#E8534F', base: '#D33A48', deep: '#A8254A' };
    const streak = (d: string) => a.flat(d, red.deep, 0.3);
    form(a, 'M256 246C186 226 170 130 214 40C246 70 262 120 262 246Z', back, 10);
    form(a, 'M256 246C326 226 342 130 298 40C266 70 250 120 250 246Z', back, 10);
    form(a, 'M256 262C176 258 130 196 146 116C150 88 160 66 172 50C222 88 250 160 256 262Z', red, 10);
    form(a, 'M256 262C336 258 382 196 366 116C362 88 352 66 340 50C290 88 262 160 256 262Z', red, 10, () => streak('M336 84C348 128 348 176 326 222C338 176 340 130 336 84Z'));
    form(a, 'M256 262C196 256 178 190 200 132C212 100 234 76 256 60C278 76 300 100 312 132C334 190 316 256 256 262Z', red, 10, () => {
      streak('M256 92C260 132 260 176 256 218C252 176 252 132 256 92ZM226 124C218 158 220 188 234 218C228 186 224 156 226 124ZM286 124C294 158 292 188 278 218C284 186 288 156 286 124Z');
      a.line('M212 138C220 114 234 94 252 78', red.light, 5, 0.8);
    });
    a.shine(170, 134, 10, 34, 12, 0.8);
    a.shine(166, 186, 5, 9, 0, 0.6);
  }),

  object('nest', (a) => {
    const twig: Ramp = { light: '#E6BD8B', base: '#AD774C', deep: '#7A4C34', shade: '#432620' };
    const blue: Ramp = { light: '#EDFAFF', base: '#9FDBF7', deep: '#57ABE2', shade: '#2F7DC0' };
    const { leaf } = RAMPS;
    const [cx, cy, wide, flat] = [240, 272, 194, 0.42];
    /** A place on the nest: `lon` goes around it, `t` runs from the inner edge of the rim (-1) over its top (0) to the ground (1). */
    const on = (lon: number, t: number, out = 0): Point => {
      const r = (t < 0 ? wide + t * 40 : wide * Math.sqrt(1 - (t * 0.78) ** 2)) + out;
      return [cx + r * Math.sin(rad(lon)), cy + (t < 0 ? t * 6 : t * 130) + r * flat * Math.cos(rad(lon))];
    };
    /** Twigs that lie across each other. They share one line, which is drawn dark, then in its own colour, then with its light. */
    const sticks = (d: string, width: number, color: string) => {
      const id = a.def((key) => `<path id="${key}" d="${d}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
      const layer = (paint: string, w: number, shift = 0, opacity = 1) => `<use href="#${id}" stroke="${paint}" stroke-width="${round(w)}"${shift ? ` transform="translate(${-shift} ${round(-shift * 1.3)})"` : ''}${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`;
      a.raw(layer(twig.shade, width + 2.5, -1.7) + layer(color, width) + layer('#FFE3B8', width * 0.24, width * 0.16, 0.65));
    };
    const heap = (seed: number, count: number, from: number, to: number, [low, high]: [number, number], width: number, color: string) =>
      sticks(Array.from({ length: count }, (_, i) => {
        const c = (k: number) => chance(seed * 31 + i * 7 + k);
        const [lon, t, span, slope] = [from + ((i + 0.5 + (c(1) - 0.5) * 0.6) / count) * (to - from), low + c(2) * (high - low), 16 + c(3) * 15, (c(4) - 0.5) * 0.7];
        return trace([-1, 0, 1].map((s): Point => {
          const place = lon + s * span;
          return on(place, Math.max(-1, Math.min(0.98, t + s * slope)), s && Math.abs(Math.sin(rad(place))) > 0.9 ? 9 : 0);
        }));
      }).join(''), width, color);
    const inner = (lift: number) => oval(cx, cy - 6 - lift, 158, 158 * flat);
    a.flat(oval(cx, cy, wide, wide * flat), twig.shade);
    heap(1, 10, 95, 265, [-0.8, 0.2], 12, twig.deep);
    a.flat(inner(0), a.linear([[0, '#8A583C'], [0.8, '#3A1F1B']]));
    heap(2, 10, 95, 265, [-1, 0.1], 11, mix(twig.base, twig.deep, 0.4));
    const egg = shell(150, 57);
    for (const [x, y, turn] of [[170, 234, -24], [310, 234, 24], [240, 270, 5]] as const) {
      a.clip(inner(0), () => a.dot(x + 8, y + 46, 72, 40, glow(a, '#24110F', 0.9)));
      form(a, put(egg.d, x, y, turn), blue, 10);
      a.shine(...spot(-20, -33, x, y, turn), 7.5, 18, turn + 24, 0.85);
    }
    const [left, right] = [on(-90, 0), on(90, 0)].map((p) => p.map(round).join(' '));
    const bowl = `${hoop(cx, cy - 6, 158, 158 * flat)}L${right}C${cx + 190} ${cy + 90} ${cx + 140} ${cy + 176} ${cx} ${cy + 178}C${cx - 140} ${cy + 176} ${cx - 190} ${cy + 90} ${left}Z`;
    a.flat(bowl, twig.shade);
    heap(3, 14, -92, 92, [0, 0.95], 12, twig.deep);
    heap(4, 14, -92, 92, [-0.6, 0.9], 12, mix(twig.base, twig.deep, 0.5));
    heap(5, 13, -90, 90, [-0.9, 0.8], 11, twig.base);
    // One twig still has its leaves.
    a.tube('M352 354C392 312 424 244 432 160', 11, twig);
    for (const [x, y, turn, long] of [[432, 164, -100, 74], [430, 196, -28, 66], [424, 216, -166, 62], [412, 262, -14, 64]] as const) {
      const go = (d: string) => put(d, x, y, turn, long / 100);
      form(a, go('M0 0C10 -30 52 -44 100 0C60 36 14 28 0 0Z'), leaf, 6, () => {
        a.flat(go('M0 0C34 -8 66 -8 100 0C60 36 14 28 0 0Z'), leaf.deep, 0.35);
        a.line(go('M0 0C34 -8 66 -8 92 -1'), leaf.deep, 3.5, 0.8);
      });
    }
    heap(6, 12, -88, 88, [-0.9, 0.7], 11, '#C08C5C');
    heap(7, 9, -80, 80, [-0.9, 0.5], 10, '#D2A270');
    a.clip(bowl, () => a.dot(cx + 110, cy + 150, 170, 120, glow(a, twig.shade, 0.42)));
  }),
];
