/**
 * Sky, weather, plants and land. One picture is one thing, so that they can also be counted.
 * The helpers at the top are shared with the science objects and the body parts.
 */
import { object } from '../define.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { blob, ellipse, mix, pathBox, RAMPS, star, type Art, type Paint, type Ramp } from '../../../art/src/kit.ts';

type Disc = [x: number, y: number, r: number];

/** A solid whose core shade is `px` wide, so that the big and the small parts of one picture match. */
export function mass(a: Art, d: string, paint: Paint, px: number, inside?: () => void) {
  const { w, h } = pathBox(d);
  a.solid(d, paint, { shade: px / Math.min(w, h), inside });
}

/** Repeats the shade crescent of `d` over markings, so that they turn with the body. Use it inside a solid. */
export function dusk(a: Art, d: string, px: number, color: string, opacity = 0.3) {
  for (const reach of [1, 0.55])
    a.raw(`<path fill="${color}" fill-rule="evenodd" opacity="${opacity}" transform="translate(${round(-px * reach)} ${round(-px * reach * 1.15)})" d="M-99 -99H700V700H-99Z${d}"/>`);
}

/** Round bars that are joined into one piece: [path, width]. */
export function bars(a: Art, list: [string, number][], paint: Ramp, gloss = 0.8) {
  const layer = (color: string, share: number, shift: number) => {
    for (const [d, w] of list)
      a.raw(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${round(w * share)}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${round(-w * shift)} ${round(-w * shift * 1.2)})"/>`);
  };
  layer(paint.deep, 1, 0);
  layer(paint.base, 0.8, 0.08);
  a.group('', () => layer(paint.light, 0.24, 0.2), gloss);
}

/** Where two circles cross. Returns the crossing that lies further away from `from`. */
function crossing([ax, ay, ar]: Disc, [bx, by, br]: Disc, from: Point): Point {
  const d = Math.hypot(bx - ax, by - ay);
  const along = (ar * ar - br * br + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, ar * ar - along * along));
  const [ux, uy] = [(bx - ax) / d, (by - ay) / d];
  const points = [1, -1].map((side): Point => [ax + ux * along - uy * off * side, ay + uy * along + ux * off * side]);
  const reach = ([x, y]: Point) => Math.hypot(x - from[0], y - from[1]);
  return reach(points[0]) > reach(points[1]) ? points[0] : points[1];
}

/** Arcs along a chain of circles, clockwise. The valleys between them are a little filled, so that the shade runs through them without a notch. */
function chain(discs: Disc[], seams: Point[], start: string, soft: number): string {
  const turn = (point: Point, [x, y]: Disc) => Math.atan2(point[1] - y, point[0] - x);
  const on = ([x, y, r]: Disc, angle: number) => `${round(x + r * Math.cos(angle))} ${round(y + r * Math.sin(angle))}`;
  return discs.reduce((d, disc, i) => {
    const [from, to] = [turn(seams[i], disc), turn(seams[i + 1], disc)];
    const [begin, end] = [from + (i || !start ? soft / disc[2] : 0), to - (i < discs.length - 1 || !start ? soft / disc[2] : 0)];
    const sweep = (end - begin + Math.PI * 4) % (Math.PI * 2);
    const valley = i ? `Q${seams[i].map(round).join(' ')} ${on(disc, begin)}` : start || `M${on(disc, begin)}`;
    return `${d}${valley}A${disc[2]} ${disc[2]} 0 ${sweep > Math.PI ? 1 : 0} 1 ${on(disc, end)}`;
  }, '');
}

/** The outline around a ring of circles, given clockwise: a tree top, a bush, smoke. */
export function cluster(discs: Disc[], from: Point, soft = 9): string {
  const seams = discs.map((disc, i) => crossing(discs.at(i - 1)!, disc, from));
  const [x, y, r] = discs[0];
  const angle = Math.atan2(seams[0][1] - y, seams[0][0] - x) + soft / r;
  return `${chain(discs, [...seams, seams[0]], '', soft)}Q${seams[0].map(round).join(' ')} ${round(x + r * Math.cos(angle))} ${round(y + r * Math.sin(angle))}Z`;
}

/** A cloud: circles from left to right that stand on a flat base. */
export function puffs(discs: Disc[], soft = 6): string {
  const [[x0, y0, r0], [x1, y1, r1]] = [discs[0], discs.at(-1)!];
  const inside: Point = [(x0 + x1) / 2, y0 + r0 + 400];
  const seams = discs.slice(1).map((disc, i) => crossing(discs[i], disc, inside));
  return `${chain(discs, [[x0, y0 + r0], ...seams, [x1, y1 + r1]], `M${x0} ${y0 + r0}`, soft)}Z`;
}

/** The disc minus the disc `cut`, with round tips. */
function crescent([x, y, r]: Disc, [cx, cy, cr]: Disc, tip: number): string {
  const d = Math.hypot(cx - x, cy - y);
  const [p, q] = [r - tip, cr + tip];
  const along = (p * p - q * q + d * d) / (2 * d);
  const off = Math.sqrt(p * p - along * along);
  const [ux, uy] = [(cx - x) / d, (cy - y) / d];
  const [low, high] = [1, -1].map((side) => {
    const [mx, my] = [x + ux * along - uy * off * side, y + uy * along + ux * off * side];
    const at = (ox: number, oy: number, from: number, to: number) => `${round(ox + ((mx - ox) / from) * to)} ${round(oy + ((my - oy) / from) * to)}`;
    return { outer: at(x, y, p, r), inner: at(cx, cy, q, cr) };
  });
  return `M${low.outer}A${r} ${r} 0 1 1 ${high.outer}A${tip} ${tip} 0 0 1 ${high.inner}A${cr} ${cr} 0 ${along > d ? 0 : 1} 0 ${low.inner}A${tip} ${tip} 0 0 1 ${low.outer}Z`;
}

const CLOUD: Ramp = { light: '#FFFFFF', base: '#E9F2FF', deep: '#A9C6F2', shade: '#7F9EDB' };
const SOIL: Ramp = { light: '#A9755A', base: '#7A4B39', deep: '#57322C', shade: '#3C2124' };

/** A polygon with its own rounding for every corner: [x, y, length of the cut]. */
export function facet(corners: [x: number, y: number, cut: number][]): string {
  const count = corners.length;
  const toward = ([x, y]: number[], [tx, ty]: number[], cut: number) => {
    const share = Math.min(0.5, cut / Math.hypot(tx - x, ty - y));
    return `${round(x + (tx - x) * share)} ${round(y + (ty - y) * share)}`;
  };
  return `${corners.map((corner, i) => {
    const [x, y, cut] = corner;
    return `${i ? 'L' : 'M'}${toward(corner, corners[(i + count - 1) % count], cut)}Q${x} ${y} ${toward(corner, corners[(i + 1) % count], cut)}`;
  }).join('')}Z`;
}

/** A leaf blade with a soft tip, a midrib and side veins, from (x, y) towards `angle`. */
export function blade(a: Art, x: number, y: number, length: number, angle: number, options: { width?: number; flip?: number; paint?: Ramp; px?: number } = {}) {
  const { width = 1, flip = 1, paint = RAMPS.leaf, px = 6 } = options;
  const at = (d: string) => put(d, x, y, angle, length / 100, flip);
  const w = (v: number) => round(v * width);
  const rib = `M0 0C30 ${w(-8)} 66 ${w(-9)} 95 0`;
  mass(a, at(`M0 0C6 ${w(-34)} 48 ${w(-48)} 93 ${w(-7)}C99 ${w(-1)} 100 ${w(4)} 96 ${w(9)}C70 ${w(34)} 20 ${w(33)} 0 0Z`), paint, px, () => {
    a.flat(at(`${rib}L120 0L120 60L0 60Z`), paint.deep, 0.28);
    const veins = [0.24, 0.44, 0.64].map((t) => {
      const [vx, vy] = [round(100 * t), w(-26 * t * (1 - t))];
      return `M${vx} ${vy}Q${vx + 8} ${w(-16)} ${vx + 17} ${w(-27 + 10 * t)}M${vx} ${vy}Q${vx + 9} ${w(5)} ${vx + 16} ${w(16)}`;
    });
    a.line(at(veins.join('')), paint.deep, length * 0.018, 0.4);
    a.line(at(rib), paint.deep, length * 0.034, 0.75);
  });
}

/** A round dent: the side towards the light lies in shade. */
function dent(a: Art, x: number, y: number, r: number, paint: Ramp) {
  a.dot(x + r * 0.08, y + r * 0.1, r * 1.06, r * 1.06, paint.light, 0.7);
  a.dot(x, y, r, r, paint.deep, 0.9);
  a.dot(x + r * 0.13, y + r * 0.17, r * 0.86, r * 0.83, mix(paint.base, paint.deep, 0.4));
}

/** The heap of soil under the seed and the sprout. */
function soil(a: Art) {
  mass(a, 'M36 422C48 372 120 334 256 334C392 334 464 372 476 422C482 456 428 470 256 470C84 470 30 456 36 422Z', SOIL, 15, () => {
    for (const [x, y, rx, ry, turn] of [[112, 418, 15, 10, -16], [186, 444, 11, 7, 8], [330, 440, 13, 9, 10], [410, 414, 14, 9, 18], [256, 452, 9, 6, 0], [150, 372, 9, 6, -10], [392, 370, 10, 7, 14]] as const) {
      a.dot(x + 2, y + 3, rx, ry, SOIL.deep, 0.8, turn);
      a.dot(x, y, rx, ry, mix(SOIL.base, SOIL.light, 0.6), 1, turn);
    }
    for (const [x, y] of [[84, 442], [226, 424], [296, 420], [364, 452], [444, 438], [142, 450], [354, 404]] as const) a.dot(x, y, 5, 4, SOIL.shade, 0.55);
  });
}

/** Loose soil that was pressed around the foot of a plant. Drawn over it. */
function crumbs(a: Art) {
  for (const [x, y, rx, ry] of [[196, 366, 25, 17], [318, 366, 26, 18], [226, 376, 24, 17], [290, 377, 25, 17], [258, 382, 27, 18]] as const)
    mass(a, blob([[x - rx, y + 2], [x - rx * 0.6, y - ry * 0.8], [x + rx * 0.1, y - ry], [x + rx * 0.8, y - ry * 0.6], [x + rx, y + 3], [x + rx * 0.5, y + ry * 0.8], [x - rx * 0.4, y + ry * 0.9]], 0.9), SOIL, 5);
}

export default [
  object('sun', (a) => {
    const { yellow, orange } = RAMPS;
    // A cone with a round tip: its sides touch the circle at the end.
    const ray = (reach: number, half: number, tip: number) => {
      const [foot, middle] = [118, reach - tip];
      const slope = Math.atan2(half, middle - foot) - Math.asin(tip / Math.hypot(middle - foot, half));
      const [sin, cos, bow] = [Math.sin(slope), Math.cos(slope), (4 / 3) * Math.tan((Math.PI / 2 - slope) / 2) * tip];
      const [x, y] = [middle + tip * sin, tip * cos];
      return `M${foot} ${-half}L${x} ${-y}C${x + bow * cos} ${-y + bow * sin} ${x + bow * cos} ${y - bow * sin} ${x} ${y}L${foot} ${half}Z`;
    };
    const ring = (phase: number, d: string) => Array.from({ length: 8 }, (_, i) => put(d, 256, 256, phase + i * 45)).join('');
    const shade = () => a.dot(262, 268, 196, 196, a.radial([[0.62, orange.deep, 0.7], [0.85, orange.deep, 0.2], [1, orange.deep, 0]]));
    a.solid(ring(-67.5, ray(208, 28, 14)), { light: '#FFC04F', base: '#FF9A2C', deep: '#E46C1C', shade: orange.shade }, { shade: 0.022, inside: shade });
    a.solid(ring(-90, ray(230, 40, 16)), { light: '#FFD675', base: '#FFB42F', deep: '#EE831D', shade: orange.shade }, { shade: 0.022, inside: shade });
    mass(a, ellipse(256, 256, 136, 136), yellow, 14);
    a.shine(198, 192, 37, 19, -40, 0.8);
    a.shine(161, 244, 8, 15, 12, 0.6);
  }),

  object('moon', (a) => {
    const paint: Ramp = { light: '#FFF9DC', base: '#FFE07A', deep: '#F1AC40', shade: '#C97A1F' };
    mass(a, crescent([264, 260, 214], [360, 190, 162], 17), paint, 14, () => {
      for (const [x, y, r] of [[150, 338, 34], [264, 417, 25], [116, 236, 23], [352, 431, 13], [202, 413, 11], [86, 302, 9], [178, 260, 11]] as const) dent(a, x, y, r, paint);
    });
    a.shine(142, 131, 15, 36, 42, 0.85);
    a.shine(103, 178, 6, 11, 24, 0.6);
  }),

  object('star', (a) => {
    const { yellow } = RAMPS;
    mass(a, star(256, 280, 250, 138, 5, -90, 0.39), { ...yellow, base: '#FCB822' }, 17, () => {
      a.flat(star(253, 276, 196, 108, 5, -90, 0.39), a.radial([[0, '#FFE999'], [0.55, '#FFD552'], [1, '#FFC42E']], 0.36, 0.3, 0.8));
    });
    a.shine(208, 180, 11, 30, 24, 0.85);
    a.shine(196, 226, 6, 10, 24, 0.6);
  }),

  object('cloud', (a) => {
    const back: Ramp = { ...CLOUD, light: '#EDF5FF', base: '#CFE2FB', deep: '#9DBDEE' };
    mass(a, ellipse(362, 236, 92, 92), back, 12);
    mass(a, ellipse(132, 262, 78, 78), back, 12);
    mass(a, ellipse(236, 200, 128, 128), CLOUD, 14, () => a.dot(256, 330, 170, 70, glow(a, '#8FB2EC', 0.55)));
    mass(a, puffs([[112, 326, 78], [214, 310, 86], [322, 316, 80], [410, 342, 62]]), CLOUD, 15);
    a.shine(178, 126, 36, 18, -38, 0.95);
    a.shine(132, 170, 8, 14, 24, 0.8);
  }),

  object('rain', (a) => {
    const paint: Ramp = { light: '#EAF0FF', base: '#AFC2EE', deep: '#7388C9', shade: '#56639A' };
    const back: Ramp = { ...paint, light: '#C5D3F5', base: '#93A8DC', deep: '#6679BB' };
    mass(a, ellipse(362, 138, 74, 74), back, 10);
    mass(a, ellipse(130, 158, 62, 62), back, 10);
    mass(a, ellipse(242, 126, 100, 100), paint, 11, () => a.dot(256, 226, 140, 54, glow(a, paint.deep, 0.6)));
    mass(a, puffs([[112, 214, 60], [206, 200, 68], [310, 206, 64], [400, 226, 48]]), paint, 12);
    a.shine(194, 70, 28, 14, -38, 0.85);
    a.shine(158, 106, 6, 11, 24, 0.7);
    const drop: Ramp = { light: '#8FC7FF', base: '#2F7DF0', deep: '#1B4FC4', shade: '#1E2F86' };
    for (const [x, y, s] of [[116, 348, 1], [256, 352, 1], [396, 348, 1], [186, 438, 1], [326, 438, 1]] as const) {
      mass(a, put('M0 -54C18 -24 34 -6 34 18C34 38 19 50 0 50C-19 50 -34 38 -34 18C-34 -6 -18 -24 0 -54Z', x, y, 0, s), drop, 7);
      a.shine(x - 14, y + 12, 5, 12, 16, 0.85);
    }
  }),

  object('snowflake', (a) => {
    const { sky } = RAMPS;
    const all = (d: string) => [30, 90, 150, 210, 270, 330].map((turn) => put(d, 256, 256, turn)).join('');
    bars(a, [[all('M0 0L206 0'), 42], [all('M98 0L138 -58M98 0L138 58'), 31], [all('M160 0L190 -38M160 0L190 38'), 27]], sky);
    a.ball(256, 256, 48, 48, { light: '#FFFFFF', base: '#CDEDFF', deep: '#7CC3F5', shade: sky.shade }, { shade: 0.09, gloss: false });
    a.shine(239, 236, 13, 7, -34, 1);
  }),

  object('rainbow', (a) => {
    const paints: Ramp[] = [RAMPS.red, RAMPS.orange, RAMPS.yellow, RAMPS.leaf, RAMPS.sky, RAMPS.blue, RAMPS.purple];
    const [cx, cy, wide] = [256, 330, 24];
    a.raw(`<path d="M${cx - 144} ${cy + 24}V${cy}A144 144 0 0 1 ${cx + 144} ${cy}V${cy + 24}" fill="none" stroke="${RAMPS.leaf.deep}" stroke-width="${wide * 7 - 2}"/>`);
    paints.forEach((paint, i) => {
      const r = 216 - i * wide;
      a.tube(`M${cx - r} ${cy + 24}L${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}L${cx + r} ${cy + 24}`, wide + 0.6, paint, { gloss: false });
      const at = (turn: number) => `${round(cx - 2 + (r + 5) * Math.cos(rad(turn)))} ${round(cy - 2 + (r + 5) * Math.sin(rad(turn)))}`;
      a.line(`M${at(198)}A${r + 5} ${r + 5} 0 0 1 ${at(262)}`, mix(paint.light, '#FFFFFF', 0.3), 5, 0.75);
    });
    for (const [x, flip] of [[112, 1], [400, -1]] as const) {
      const at = ([dx, y, r]: Disc): Disc => [x + dx * flip, y, r];
      const row: Disc[] = [[-52, 374, 36], [-10, 348, 52], [44, 362, 42], [78, 382, 28]];
      const discs = row.map(at);
      mass(a, puffs(flip > 0 ? discs : discs.reverse()), CLOUD, 9);
    }
  }),

  object('tree', (a) => {
    const { leaf, bark, forest } = RAMPS;
    mass(a, 'M190 470C220 452 234 418 232 366L230 290L288 290L286 366C284 418 298 452 328 470C338 478 334 487 322 486L196 486C184 487 180 478 190 470Z', bark, 11, () => {
      a.dot(262, 344, 70, 46, glow(a, bark.shade, 0.9));
      a.line('M250 392C252 416 246 436 238 452M268 380C268 404 272 428 284 448', bark.deep, 5, 0.6);
    });
    const crown = cluster([[252, 116, 88], [342, 140, 74], [400, 212, 72], [366, 288, 70], [262, 302, 74], [158, 288, 72], [110, 212, 74], [160, 138, 78]], [256, 200]);
    mass(a, crown, leaf, 16, () => {
      a.dot(270, 380, 230, 90, glow(a, forest.deep, 0.75));
      const clump = (x: number, y: number, r: number, light: number) => {
        a.dot(x + 5, y + 9, r, r, forest.base, 0.35);
        a.dot(x, y, r, r, a.radial([[0, mix(leaf.base, leaf.light, light)], [0.65, mix(leaf.base, leaf.light, light * 0.25)], [1, leaf.base]], 0.34, 0.26, 0.85));
      };
      clump(352, 236, 60, 0.35);
      clump(158, 244, 62, 0.55);
      clump(262, 268, 58, 0.3);
      clump(330, 142, 58, 0.6);
      clump(200, 146, 82, 1);
    });
    a.shine(158, 96, 30, 15, -40, 0.6);
    a.shine(132, 134, 6, 11, 24, 0.5);
  }),

  object('flower', (a) => {
    const { pink, yellow } = RAMPS;
    a.tube('M254 200C248 300 268 390 256 476', 24, 'leaf');
    blade(a, 260, 432, 168, -36, { width: 1.15, px: 7 });
    blade(a, 256, 452, 150, -150, { width: 1.15, flip: -1, px: 7 });
    const [cx, cy] = [256, 184];
    const petal = 'M14 0C26 -34 62 -54 106 -48C138 -42 152 -22 152 0C152 22 138 42 106 48C62 54 26 34 14 0Z';
    const layer = (phase: number, paint: Ramp) => {
      for (const turn of [270, 0, 180, 90]) mass(a, put(petal, cx, cy, turn + phase), paint, 7, () => {
        a.dot(cx, cy, 118, 118, a.radial([[0, pink.shade, 0.7], [0.5, pink.deep, 0.55], [1, pink.deep, 0]]));
        a.line(put('M64 0L112 0M66 -14L100 -20M66 14L100 20', cx, cy, turn + phase), pink.deep, 4, 0.35);
      });
    };
    layer(45, { ...pink, light: '#FFB4D2', base: '#F97FB0', deep: '#D64A8B' });
    layer(0, pink);
    mass(a, ellipse(cx, cy, 52, 52), yellow, 7, () => {
      for (let i = 0; i < 26; i++) {
        const [r, t] = [Math.sqrt((i + 0.5) / 26) * 46, i * 2.39996];
        a.dot(cx + r * Math.cos(t), cy + r * Math.sin(t), 4, 4, yellow.deep, 0.6);
      }
    });
    a.shine(236, 160, 12, 7, -34, 0.8);
  }),

  object('mushroom', (a) => {
    const { cream, red } = RAMPS;
    const stem: Ramp = { light: '#FFF8E8', base: '#FFEFD2', deep: '#EFC993', shade: cream.shade };
    // Seen from a little below: the gills, the stem that grows out of their middle, then the cap.
    const under = ellipse(256, 290, 200, 50);
    a.clip(under, () => {
      a.flat(under, a.linear([[0, '#C98F5E'], [0.45, '#E9BF8E'], [1, '#FFE6C2']]));
      const gills = Array.from({ length: 60 }, (_, i) => {
        const t = rad(i * 6 + 3);
        return `M${round(256 + 40 * Math.cos(t))} ${round(290 + 10 * Math.sin(t))}L${round(256 + 206 * Math.cos(t))} ${round(290 + 54 * Math.sin(t))}`;
      });
      a.line(gills.join(''), '#B97B4C', 3.6, 0.5);
    });
    mass(a, 'M202 302C204 282 230 278 256 278C282 278 308 282 310 302C310 348 318 390 336 428C348 460 316 482 256 482C196 482 164 460 176 428C194 390 202 348 202 302Z', stem, 14, () => {
      a.flat('M190 270L322 270L322 372L190 372Z', a.linear([[0, '#B8733F', 0.8], [0.35, '#D29A64', 0.45], [1, '#E9BF8E', 0]]));
      a.line('M234 356C234 384 228 408 220 428M278 344C278 376 284 402 294 424', cream.shade, 5, 0.4);
    });
    mass(a, 'M44 280C40 146 142 44 256 44C370 44 472 146 468 280C468 304 442 310 420 296C376 272 320 260 256 260C192 260 136 272 92 296C70 310 44 304 44 280Z', red, 17, () => {
      for (const [x, y, rx, ry, turn] of [[206, 108, 38, 28, -12], [340, 116, 28, 24, 22], [272, 192, 44, 36, 0], [140, 212, 26, 34, 22], [400, 214, 24, 34, -20], [70, 286, 22, 30, 10], [204, 248, 15, 10, 0], [340, 262, 20, 12, 6]] as const) {
        a.dot(x + 3, y + 5, rx, ry, red.deep, 0.75, turn);
        a.dot(x, y, rx, ry, a.linear([[0, '#FFFFFF'], [0.6, '#FFF7EC'], [1, '#F6DCC8']], 60), 1, turn);
      }
    });
    a.shine(116, 144, 13, 30, 36, 0.7);
    a.shine(94, 196, 5, 11, 20, 0.5);
  }),

  object('leaf', (a) => {
    const { leaf } = RAMPS;
    const at = (d: string) => put(d, 100, 402, -45, 1.09);
    a.tube(at('M-62 22C-40 15 -14 6 24 0'), 24, 'leaf');
    const rib = 'M0 0C100 -20 270 -34 452 -10';
    const outline = 'M0 0C-14 -84 78 -152 186 -146C286 -140 348 -62 452 -10C360 4 304 104 192 122C86 138 10 82 0 0Z';
    mass(a, at(outline), leaf, 13, () => {
      a.flat(at(`${rib}C360 4 304 104 192 122C86 138 10 82 0 0Z`), leaf.deep, 0.3);
      const veins: string[] = [];
      for (const [x, y, up, down] of [[44, -8, 84, 70], [102, -17, 112, 104], [166, -23, 106, 104], [232, -26, 82, 82], [300, -25, 46, 46]] as const) {
        veins.push(`M${x} ${y}C${x + 10} ${y - up * 0.45} ${x + 32} ${y - up * 0.78} ${x + 66} ${y - up}`);
        veins.push(`M${x} ${y}C${x + 16} ${y + down * 0.42} ${x + 38} ${y + down * 0.78} ${x + 70} ${y + down}`);
      }
      a.line(at(veins.join('')), leaf.deep, 7, 0.5);
      a.line(at(rib), leaf.deep, 13, 0.8);
      a.line(put(rib, 98, 399, -45, 1.09), leaf.light, 4.4, 0.8);
    });
    a.shine(142, 204, 15, 37, 32, 0.45);
  }),

  object('mountain', (a) => {
    const rock: Ramp = { light: '#C6D0F0', base: '#8E9DCB', deep: '#5F6CA6', shade: '#414C86' };
    const far: Ramp = { light: '#CBD6F4', base: '#A3B1DB', deep: '#7886BD', shade: '#56639A' };
    const { leaf, forest, bark } = RAMPS;
    // The side away from the light, then the snow: a cap with a ragged hem and its own dark side.
    const peak = (d: string, paint: Ramp, dark: string, cap: string, px: number) =>
      mass(a, d, paint, px, () => {
        a.flat(dark, paint.deep, 0.55);
        a.flat(put(cap, 3, 9), paint.shade, 0.35);
        a.flat(cap, a.linear([[0, '#FFFFFF'], [1, '#EDF4FF']]));
        a.clip(cap, () => a.flat(dark, '#B9CCF3'));
      });
    peak(
      facet([[166, 150, 40], [330, 430, 10], [14, 430, 40]]), far,
      'M168 130L184 212L160 262L192 330L176 440L360 440Z',
      'M166 110L250 266L222 246L204 280L176 246L154 284L130 252L100 274Z', 10,
    );
    peak(
      facet([[304, 44, 46], [488, 440, 50], [110, 440, 20]]), rock,
      'M306 28L330 130L300 196L342 280L318 350L350 450L540 450Z',
      'M304 8L410 238L380 214L358 252L328 206L298 256L270 212L242 242L196 230Z', 13,
    );
    // Hills and trees at the foot give the size away.
    const pine = (x: number, y: number, s: number) => {
      mass(a, put('M-6 -14L6 -14L6 8L-6 8Z', x, y, 0, s), bark, 2);
      for (const [top, half, bottom] of [[-62, 25, -10], [-86, 19, -40]] as const) mass(a, facet([[x, y + top * s, 6 * s], [x + half * s, y + bottom * s, 7 * s], [x - half * s, y + bottom * s, 7 * s]]), forest, 5 * s);
    };
    pine(86, 408, 1.1);
    pine(134, 414, 0.85);
    pine(434, 416, 1);
    mass(a, 'M22 436C24 406 70 394 122 398C180 402 214 416 270 414C330 412 376 398 430 402C474 406 490 416 490 438C490 460 478 468 452 468L60 468C34 468 22 460 22 436Z', leaf, 9);
  }),

  object('volcano', (a) => {
    const rock: Ramp = { light: '#BE9596', base: '#845B6C', deep: '#5B3C57', shade: '#3E2743' };
    const lava: Ramp = { light: '#FFE873', base: '#FF9A2B', deep: '#E8432C', shade: '#A92B3B' };
    const smoke: Ramp = { light: '#E4DEF2', base: '#B3ABCF', deep: '#857BA8', shade: '#5A4F7E' };
    mass(a, cluster([[250, 84, 54], [330, 96, 48], [376, 150, 42], [326, 196, 44], [256, 200, 50], [184, 196, 44], [136, 150, 42], [178, 98, 46]], [256, 150]), smoke, 11);
    mass(a, 'M186 230C180 302 126 376 46 426C28 440 34 466 60 466L452 466C478 466 484 440 466 426C386 376 332 302 326 230Z', rock, 14, () => {
      a.flat('M196 320C186 366 146 408 92 440C146 424 190 384 212 330Z', rock.deep, 0.5);
      a.flat('M324 290C334 350 372 396 424 432C372 418 326 380 308 312Z', rock.deep, 0.6);
      a.flat('M250 372C246 404 232 432 212 456C250 440 268 410 270 380Z', rock.deep, 0.45);
    });
    // The crater with its pool, the fountain that rises out of it, then the lava that runs over the near rim.
    a.dot(256, 230, 70, 22, rock.shade);
    a.dot(256, 235, 59, 15, lava.light);
    mass(a, 'M214 238C210 206 184 188 173 158C168 142 185 132 196 146C207 162 215 172 227 176C225 144 231 104 239 76C244 58 268 58 273 76C281 104 287 144 285 176C297 172 305 162 316 146C327 132 344 142 339 158C328 188 302 206 298 238C290 250 222 250 214 238Z', lava, 8, () => a.dot(256, 246, 66, 46, glow(a, lava.light, 1)));
    for (const [x, y, r] of [[142, 104, 14], [372, 94, 15], [104, 176, 10], [408, 176, 11], [206, 48, 11], [312, 42, 10]] as const) a.ball(x, y, r, r, lava, { shade: 0.14 });
    mass(a, 'M186 228C190 256 322 256 326 228C330 250 340 270 336 290C330 304 312 302 308 288C304 274 288 274 288 292C290 326 304 350 300 378C296 398 270 398 266 378C262 352 262 318 254 300C246 286 236 294 236 310C236 328 232 342 220 342C208 342 204 328 206 310C208 290 200 282 192 286C178 290 170 276 175 262C181 248 185 242 186 228Z', lava, 7);
    a.shine(200, 266, 4.5, 9, 14, 0.8);
    a.shine(276, 322, 4, 13, -4, 0.7);
  }),

  object('seed', (a) => {
    const husk: Ramp = { light: '#FFE2AE', base: '#E3A65A', deep: '#B06F35', shade: '#7C4825' };
    soil(a);
    a.dot(262, 366, 122, 32, glow(a, SOIL.shade, 1));
    const at = (d: string) => put(d, 254, 226, 13);
    const body = 'M-7 -168C-3 -176 3 -176 7 -168C50 -114 94 -56 94 26C94 100 54 148 0 148C-54 148 -94 100 -94 26C-94 -56 -50 -114 -7 -168Z';
    mass(a, at(body), husk, 14, () => {
      a.line(at('M-8 -132C-50 -56 -58 40 -36 134M6 -132C40 -56 48 40 32 134'), husk.deep, 10, 0.5);
      a.line(put('M-8 -132C-50 -56 -58 40 -36 134M6 -132C40 -56 48 40 32 134', 250, 224, 13), husk.light, 4, 0.5);
      a.dot(256, 372, 130, 60, glow(a, SOIL.shade, 0.8));
    });
    a.shine(214, 178, 12, 38, 24, 0.75);
    crumbs(a);
  }),

  object('sprout', (a) => {
    const stem: Ramp = { light: '#E3F59A', base: '#9BD353', deep: '#5DAE47', shade: RAMPS.leaf.shade };
    soil(a);
    a.dot(262, 366, 96, 26, glow(a, SOIL.shade, 1));
    a.tube('M258 380C244 320 264 268 254 206', 28, stem);
    blade(a, 256, 214, 208, -36, { width: 1.32, px: 10 });
    blade(a, 252, 214, 196, -146, { width: 1.32, flip: -1, px: 10 });
    crumbs(a);
  }),
];
