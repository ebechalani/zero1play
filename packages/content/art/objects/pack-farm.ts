/**
 * The farm pack: what stands in the yard and out in the fields.
 * One picture is one thing, so that they can also be counted.
 * The helpers at the top (a camera, round things, straw) are shared with the Christmas pack.
 */
import { object } from '../define.ts';
import { bands, follow, limb, move, oval, trace, type Joint } from './animals-wild.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { bars, facet, mass } from './nature.ts';
import { Art, INK, mix, RAMPS, roundRect, type Ramp } from '../../../art/src/kit.ts';

/* ---------- materials ---------- */

export const STRAW: Ramp = { light: '#FFF0AE', base: '#FBC94A', deep: '#E79A27', shade: '#B0651B' };
export const OAK: Ramp = { light: '#EBBB86', base: '#BC7E4E', deep: '#8F5638', shade: '#5E352C' };
export const STEEL: Ramp = { light: '#FFFFFF', base: '#D3DCF4', deep: '#98A7D8', shade: '#56639A' };
const STONE: Ramp = { light: '#F3F5FD', base: '#C6CEE8', deep: '#929DC8', shade: '#5E699C' };
const WHITE: Ramp = { light: '#FFFFFF', base: '#FFFBF3', deep: '#E3D6DB', shade: '#B79AAB' };

/* ---------- a camera ---------- */

/** Where a point in space lies in the picture: x runs to the right, y up and z towards us. */
export type Space = (x: number, y: number, z: number) => Point;

/** Looks at a thing that is turned by `turn` degrees, so that its right side shows, and down on it by `pitch` degrees. */
export function camera(cx: number, cy: number, turn: number, pitch: number, zoom = 1): Space {
  const [ct, st, cp, sp] = [Math.cos(rad(turn)), Math.sin(rad(turn)), Math.cos(rad(pitch)), Math.sin(rad(pitch))];
  return (x, y, z) => [round(cx + (x * ct - z * st) * zoom), round(cy + ((x * st + z * ct) * sp - y * cp) * zoom)];
}

/** Lays a flat drawing somewhere in space: `place` says where each of its points goes. */
export const lay = (d: string, place: (u: number, v: number) => Point): string => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, u, v) => place(Number(u), Number(v)).join(' '));

/** Straight lines from point to point. */
export const line = (points: Point[]): string => `M${points.map((p) => p.map(round).join(' ')).join('L')}`;
export const poly = (...points: Point[]): string => `${line(points)}Z`;
export const quad = (x0: number, y0: number, x1: number, y1: number): string => `M${x0} ${y0}L${x1} ${y0}L${x1} ${y1}L${x0} ${y1}Z`;

type Span = [from: number, to: number];

/** A squared beam in space: its top, its front and its right side. */
function timber(a: Art, at: Space, [x0, x1]: Span, [y0, y1]: Span, [z0, z1]: Span, paint: Ramp) {
  const faces: [string, string][] = [
    [poly(at(x1, y0, z1), at(x1, y0, z0), at(x1, y1, z0), at(x1, y1, z1)), paint.deep],
    [poly(at(x0, y0, z1), at(x1, y0, z1), at(x1, y1, z1), at(x0, y1, z1)), paint.base],
    [poly(at(x0, y1, z1), at(x1, y1, z1), at(x1, y1, z0), at(x0, y1, z0)), mix(paint.base, paint.light, 0.7)],
  ];
  a.raw(`<g stroke-width="2" stroke-linejoin="round">${faces.map(([d, color]) => `<path d="${d}" fill="${color}" stroke="${color}"/>`).join('')}</g>`);
}

/* ---------- round things that stand upright ---------- */

/** Part of a level ring, as an open line. In degrees: -90 is its left end, 0 faces us, 90 is its right end. */
export function hoop(cx: number, y: number, rx: number, ry: number, from = -90, to = 90): string {
  const parts = Math.max(1, Math.ceil(Math.abs(to - from) / 60));
  const step = rad(to - from) / parts;
  const k = (4 / 3) * Math.tan(step / 4);
  let d = '';
  for (let i = 0; i <= parts; i++) {
    const t = rad(from) + step * i;
    const [px, py, dx, dy] = [cx + rx * Math.sin(t), y + ry * Math.cos(t), rx * Math.cos(t) * k, -ry * Math.sin(t) * k];
    d += i ? ` ${round(px - dx)} ${round(py - dy)} ${round(px)} ${round(py)}` : `M${round(px)} ${round(py)}`;
    if (i < parts) d += `C${round(px + dx)} ${round(py + dy)}`;
  }
  return d;
}

/**
 * The side of something round, from the ring around (cx, top) down to the ring around (cx, low). `flat` says how flat we see the rings.
 * If a lid follows on top, start a little higher than the lid, so that no light shines through between the two.
 */
export function barrel(cx: number, top: number, low: number, r0: number, r1 = r0, flat = 0.28): string {
  return `${hoop(cx, top, r0, r0 * flat)}${hoop(cx, low, r1, r1 * flat, 90, -90).replace('M', 'L')}Z`;
}

/** Like `mass`, for round things that stand upright: the shade runs down their right side only. `wide` is their smaller measure. */
export function upright(a: Art, d: string, paint: Ramp, px: number, wide: number, inside?: () => void) {
  a.solid(d, paint, { light: [-1, -0.12], shade: px / wide, inside });
}

/* ---------- many small parts ---------- */

/** A number from 0 to 1 that looks random and is always the same. */
export const chance = (i: number): number => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1;

/** The tone of a paint for the light that falls on a part: 0 is its shade side, 1 the sunny side. */
export const tone = (paint: Ramp, lit: number): string => {
  const step = Math.round(Math.min(1, Math.max(0, lit)) * 12) / 12;
  return step > 0.5 ? mix(paint.base, paint.light, (step - 0.5) * 1.8) : mix(paint.deep, paint.base, step * 2);
};

/** Fills many small parts, those of one colour together. */
export function fill(a: Art, parts: [d: string, color: string][]) {
  const colors = new Map<string, string>();
  for (const [d, color] of parts) colors.set(color, (colors.get(color) ?? '') + d);
  for (const [color, d] of colors) a.flat(d, color);
}

/** Draws a part once. The answer gives the markup that shows it at any place, turned a little if needed. */
export function stamp(a: Art, name: string, content: (part: Art) => void) {
  const part = new Art(`${a.name}-${name}`);
  content(part);
  const id = a.def((key) => `<g id="${key}">${part.inner()}</g>`);
  return (x: number, y: number, turn = 0, scale = 1): string => `<use href="#${id}" transform="translate(${round(x)} ${round(y)})${turn ? ` rotate(${round(turn)})` : ''}${scale === 1 ? '' : ` scale(${scale})`}"/>`;
}

/** A tuft of straw that spreads from (x, y) towards `turn` degrees: 0 points right, 90 down. Every straw ends in a point. */
export function tuft(a: Art, x: number, y: number, turn: number, length: number, count = 9, fan = 60, width = 7) {
  const [ax, ay] = [-Math.sin(rad(turn)), Math.cos(rad(turn))];
  for (const [kind, color] of [STRAW.deep, STRAW.base, '#FFE48E'].entries()) {
    const blades = Array.from({ length: count }, (_, i) => {
      if (i % 3 !== kind) return '';
      const share = count > 1 ? i / (count - 1) - 0.5 : 0;
      const [t, reach] = [rad(turn + share * fan + (chance(i + x) - 0.5) * 12), length * (0.76 + 0.3 * chance(i * 3 + y))];
      const bend = rad(share * 30);
      const [sx, sy] = [x + ax * share * width * 5, y + ay * share * width * 5];
      const at = (along: number, side: number, curl = 0) => [sx + Math.cos(t + curl) * along - Math.sin(t) * side, sy + Math.sin(t + curl) * along + Math.cos(t) * side].map(Math.round).join(' ');
      return `M${at(0, -width * 0.42)}Q${at(reach * 0.55, -width * 0.62)} ${at(reach, 0, bend)}Q${at(reach * 0.5, width * 0.7)} ${at(0, width * 0.42)}Z`;
    }).join('');
    if (blades) a.flat(blades, color);
  }
}

/** A few blades of grass on (x, y). */
function grass(a: Art, x: number, y: number, s = 1) {
  const { leaf } = RAMPS;
  const at = (d: string) => put(d, x, y, 0, s);
  a.flat(at('M-24 2C-26 -10 -32 -18 -40 -22C-26 -24 -14 -14 -10 2ZM8 2C12 -14 22 -24 36 -26C28 -18 24 -8 23 2Z'), leaf.deep);
  a.flat(at('M-15 2C-17 -16 -20 -26 -26 -34C-12 -30 -3 -16 -2 2ZM2 2C4 -16 8 -28 17 -36C16 -24 17 -10 15 2Z'), leaf.base);
  a.flat(at('M-8 2C-9 -18 -6 -32 0 -42C5 -30 7 -16 6 2Z'), mix(leaf.base, leaf.light, 0.6));
}

/** A door or window with a round top that stands on (x, y). */
const arch = (x: number, y: number, half: number, high: number) =>
  `M${x - half} ${y}L${x - half} ${y - high + half}C${x - half} ${round(y - high + half * 0.45)} ${round(x - half * 0.55)} ${y - high} ${x} ${y - high}C${round(x + half * 0.55)} ${y - high} ${x + half} ${round(y - high + half * 0.45)} ${x + half} ${y - high + half}L${x + half} ${y}Z`;

export default [
  object('barn', (a) => {
    const red: Ramp = { light: '#FF9180', base: '#E9483F', deep: '#C23045', shade: '#8B1F48' };
    const flank: Ramp = { light: '#D8434A', base: '#C43443', deep: '#A12848', shade: '#6F1A42' };
    const slate: Ramp = { light: '#C2CCF0', base: '#8492CA', deep: '#5F6CA6', shade: '#414C86' };
    const at = camera(258, 437, 28, 15, 1.12);
    const [w, d, eave, knee, peak, kx] = [118, 100, 132, 206, 246, 78];
    const ahead = (u: number, v: number) => at(u, v, d);
    const beside = (u: number, v: number) => at(w, v, -u);
    // The roof bends in the middle of each side. Its line moves out by `t` to give it thickness.
    const unit = (x: number, y: number): Point => [x / Math.hypot(x, y), y / Math.hypot(x, y)];
    const [low, high] = [unit(knee - eave, w - kx), unit(peak - knee, kx)];
    const joint = 1 + low[0] * high[0] + low[1] * high[1];
    const roofline = (t: number, reach = 24): Point[] => [
      [0, peak + t / high[1]],
      [kx + ((low[0] + high[0]) * t) / joint, knee + ((low[1] + high[1]) * t) / joint],
      [w + low[1] * reach + low[0] * t, eave - low[0] * reach + low[1] * t],
    ];
    const left = (points: Point[]) => points.map(([x, y]): Point => [-x, y]);
    const both = (points: Point[]) => [...left(points).reverse(), ...points.slice(1)];
    const [zf, zb] = [d + 18, -d - 14];
    const outer = roofline(18);
    // The underside of the roof on the left, then the two walls that we see.
    a.flat(poly(...left(roofline(2, 20)).map(([x, y]) => at(x, y, zf)), ...left(roofline(2, 20)).reverse().map(([x, y]) => at(x, y, zb))), slate.shade);
    a.line(line([at(w, 6, d), at(w, eave, d)]), flank.deep, 9);
    mass(a, lay(quad(-d, 0, d, eave), beside), flank, 0, () => {
      a.line(lay(Array.from({ length: 9 }, (_, i) => `M${-80 + i * 20} 0L${-80 + i * 20} ${eave}`).join(''), beside), flank.shade, 2.8, 0.4);
      // The shadow of the eaves fades along the slant of the wall.
      const eaves = a.def((id) => `<linearGradient id="${id}" x1="0" y1=".45" x2=".21" y2=".91"><stop offset="0" stop-color="${flank.shade}" stop-opacity=".9"/><stop offset="1" stop-color="${flank.shade}" stop-opacity="0"/></linearGradient>`);
      a.flat(lay(quad(-d, eave - 58, d, eave), beside), `url(#${eaves})`);
    });
    a.flat(lay(quad(-d, -2, d + 1, 14), beside), '#A3AED4');
    /** White boards on a wall, with the thin shadow that they throw. */
    const boards = (path: string, width: number, dark: string) => {
      a.line(move(path, 2, 3), dark, width, 0.5);
      a.line(path, WHITE.base, width);
    };
    const front = lay(`M${-w} 0L${w} 0L${w} ${eave}L${kx} ${knee}L0 ${peak}L${-kx} ${knee}L${-w} ${eave}Z`, ahead);
    mass(a, front, red, 0, () => {
      a.line(lay(Array.from({ length: 11 }, (_, i) => `M${-100 + i * 20} 0L${-100 + i * 20} ${peak}`).join(''), ahead), red.shade, 2.8, 0.35);
      a.line(lay(line(both(roofline(-10))), ahead), red.shade, 18, 0.45);
      // Boards on the corners and under the loft.
      boards(lay(`M${3 - w} 0L${3 - w} ${eave - 6}M${w - 4} 0L${w - 4} ${eave - 6}M${-w} ${eave - 6}L${w} ${eave - 6}`, ahead), 8, red.shade);
    });
    a.line(lay(`M${1.6 - w} 12L${1.6 - w} ${eave - 4}`, ahead), WHITE.base, 4);
    // The barn stands on a foot of stone. The big door has two wings with crosses.
    a.flat(lay(quad(-w - 1, -2, w, 14), ahead), '#C6CFE8');
    a.clip(lay(quad(-60, 0, 60, 120), ahead), () => {
      a.flat(lay(quad(-50, 4, 50, 104), ahead), '#D43A41');
      a.line(lay('M-36 4L-36 104M-22 4L-22 104M-10 4L-10 104M10 4L10 104M22 4L22 104M36 4L36 104', ahead), red.shade, 2.4, 0.4);
      boards(lay('M-46 6L-5 100M-5 6L-46 100M5 6L46 100M46 6L5 100', ahead), 7, red.shade);
      boards(lay('M-50 3L-50 104L50 104L50 3ZM0 4L0 104', ahead), 8, red.shade);
    });
    for (const x of [-11, 11]) a.ball(...at(x, 50, d + 4), 4.5, 4.5, RAMPS.yellow, { gloss: false });
    // Two windows on the side.
    for (const u of [-46, 46]) {
      const pane = lay(quad(u - 24, 50, u + 24, 100), beside);
      a.clip(pane, () => {
        a.flat(pane, a.linear([[0, '#E8F8FF'], [0.5, '#B5E1FF'], [1, '#6DB9F5']], 55));
        a.flat(lay(`M${u - 26} 56L${u + 4} 106L${u + 15} 106L${u - 15} 56Z`, beside), '#FFFFFF', 0.6);
      });
      a.line(lay(`M${u} 50L${u} 100M${u - 24} 75L${u + 24} 75`, beside), WHITE.base, 3.6);
      boards(`${lay(line([[u - 24, 50], [u + 24, 50], [u + 24, 100], [u - 24, 100]]), beside)}Z`, 5.5, flank.shade);
    }
    // The hay loft. It is so full that the hay hangs out over the sill.
    const loft = lay(quad(-31, 146, 31, 196), ahead);
    a.flat(loft, a.linear([[0, '#3D1730'], [1, '#7A2C3A']]));
    boards(loft, 8, red.shade);
    const hay = lay('M-27 158C-29 170 -22 178 -13 176C-7 187 10 186 14 177C24 177 29 168 27 158Q30 148 32 138Q24 143 21 151Q20 141 15 133Q11 141 9 150Q5 138 -1 130Q-5 140 -6 150Q-11 141 -16 134Q-19 143 -20 151Q-25 144 -33 140Q-29 148 -27 158Z', ahead);
    a.flat(move(hay, 3, 5), red.shade, 0.4);
    mass(a, hay, STRAW, 5, () => {
      a.line(lay('M-19 168Q-24 158 -26 150M-9 171Q-13 158 -15 144M2 173Q1 158 -1 142M13 170Q15 158 15 143M21 166Q25 157 28 148', ahead), STRAW.deep, 3.2, 0.8);
      a.line(lay('M-14 170Q-18 162 -19 156M-4 174Q-6 164 -7 156M8 173Q9 164 9 157', ahead), '#FFF8D8', 3.2, 0.8);
    });

    // One solid piece lies under the whole roof, so that no light shines through between its parts.
    a.flat(poly(...roofline(8).map(([x, y]) => at(x, y, zf)), ...[...outer].reverse().map(([x, y]) => at(x, y, zb)), at(...outer[0], zf - 1)), '#6E7CB6');
    // The two slopes that we see from outside, with rows of shingles.
    const slope = ([x0, y0]: Point, [x1, y1]: Point, paint: Ramp, seed: number) => {
      const on = (s: number, z: number) => at(x0 + (x1 - x0) * s, y0 + (y1 - y0) * s, z);
      mass(a, poly(on(0, zf), on(1, zf), on(1, zb), on(0, zb)), paint, 0, () => {
        const [rows, count] = [4, 9];
        const wide = (zf - zb) / count;
        const [level, seams, bright]: string[][] = [[], [], []];
        for (let row = 0; row < rows; row++) {
          if (row) level.push(line([on(row / rows, zf), on(row / rows, zb)]));
          for (let i = 0; i <= count; i++) {
            const z = zf - (i + (row % 2 ? 0.5 : 0)) * wide;
            if (z > zb && z < zf) seams.push(line([on(row / rows, z), on((row + 1) / rows, z)]));
            if (chance(row * 7 + i + seed) > 0.72) bright.push(poly(on(row / rows, z), on((row + 1) / rows, z), on((row + 1) / rows, z - wide), on(row / rows, z - wide)));
          }
        }
        a.flat(bright.join(''), paint.light, 0.4);
        a.line(level.join(''), slate.shade, 3.2, 0.5);
        a.line(seams.join(''), slate.shade, 2.4, 0.4);
      });
    };
    slope(outer[1], outer[2], { ...slate, light: '#95A3D6', base: '#6E7CB6', deep: '#5A67A3' }, 4);
    slope(outer[0], outer[1], { ...slate, light: '#C2CCF0', base: '#929FD3', deep: '#7A88C2' }, 1);
    a.line(line([at(...outer[2], zf), at(...outer[2], zb)]), slate.shade, 3.6);

    // A little tower on the ridge lets the air out. A golden cock on top turns with the wind.
    const [cz, cw, top] = [-14, 17, 294];
    const ridge = (x: number) => outer[0][1] - (Math.abs(x) * (peak - knee)) / kx;
    a.line(line([at(cw, ridge(cw) + 2, cz + cw), at(cw, top, cz + cw)]), red.deep, 3);
    a.flat(poly(at(cw, ridge(cw), cz + cw), at(cw, ridge(cw), cz - cw), at(cw, top, cz - cw), at(cw, top, cz + cw)), flank.base);
    a.flat(poly(at(-cw, ridge(cw) - 3, cz + cw), at(0, ridge(0) - 1, cz + cw), at(cw, ridge(cw), cz + cw), at(cw, top, cz + cw), at(-cw, top, cz + cw)), red.base);
    a.line([270, 279].map((y) => `${line([at(-9, y, cz + cw), at(9, y, cz + cw)])}${line([at(cw, y, cz + 9), at(cw, y, cz - 9)])}`).join(''), '#5E1838', 4, 0.75);
    const eaves = cw + 9;
    a.tube(line([at(0, top + 18, cz), at(0, top + 40, cz)]), 5, STRAW, { gloss: false });
    a.line(line([at(eaves, top - 3, cz + eaves), at(0, top + 24, cz)]), slate.deep, 3);
    a.flat(poly(at(eaves, top - 4, cz + eaves), at(eaves, top - 4, cz - eaves), at(0, top + 25, cz)), slate.deep);
    a.flat(poly(at(-eaves, top - 4, cz + eaves), at(eaves, top - 4, cz + eaves), at(0, top + 25, cz)), a.linear([[0, slate.light], [1, slate.base]]));
    const cock = (path: string) => put(path, ...at(0, top + 38, cz), 0, 0.92);
    a.flat(cock('M-18 -35L-29 -30L-18 -27ZM-18 -39C-22 -46 -16 -49 -13 -44C-12 -50 -5 -49 -7 -42Z'), STRAW.deep);
    mass(a, cock('M-4 2C-15 0 -21 -8 -21 -17C-21 -24 -19 -28 -20 -32C-20 -40 -13 -43 -8 -40C-3 -37 -4 -30 -1 -25C3 -19 9 -19 13 -24C14 -34 22 -41 33 -40C28 -36 34 -32 30 -26C35 -24 33 -17 28 -14C25 -4 14 2 4 2Z'), RAMPS.yellow, 4);

    // The front edge of the roof: a layer of slate, and a white board below it.
    const strip = (from: number, to: number, reach?: number) => facet([...both(roofline(from, reach)), ...both(roofline(to, reach)).reverse()].map(([x, y]): [number, number, number] => [...at(x, y, zf), 1]));
    a.flat(strip(18, 10), a.linear([[0, slate.light], [0.45, slate.base], [1, slate.deep]], 20));
    mass(a, strip(11, -3, 22), WHITE, 2.5);
  }),

  object('haystack', (a) => {
    const cx = 206;
    // Built like a real one: rows of hay from the ground up, and every row hangs over the one below.
    const rows: [y: number, half: number, locks: number][] = [[385, 131, 9], [339, 136, 10], [293, 134, 9], [247, 126, 10], [202, 113, 9], [160, 97, 9], [122, 73, 7], [96, 40, 5]];
    a.flat('M62 430C52 320 92 100 206 92C320 100 360 320 350 430C306 460 106 460 62 430Z', STRAW.deep);
    // One lock of hay that hangs down from (0, 0). It gets its colour where it is used; its upper end lies in the shade.
    const lock = 'M-14 -10Q-29 22 -36 56Q-25 51 -20 38Q-24 60 -20 77Q-10 66 -7 49Q-7 70 -1 87Q7 71 6 50Q9 66 17 77Q23 58 18 38Q24 50 35 55Q31 22 14 -10Q0 -17 -14 -10Z';
    const kind = (name: string, shade: number) => stamp(a, name, (part) => {
      part.raw(`<path d="${lock}"/><path d="${lock}" fill="${part.linear([[0.04, '#DE8410', shade], [0.72, '#DE8410', 0]])}"/>`);
      part.flat('M-20 40Q-21 18 -9 2Q-13 20 -20 40ZM-7 51Q-8 24 -2 3Q-2 26 -7 51ZM6 52Q3 26 4 4Q9 26 6 52ZM18 40Q13 20 9 3Q21 18 18 40Z', '#A9560F', 0.5);
      part.flat('M-30 48Q-30 28 -19 10Q-22 30 -30 48ZM-2 78Q-4 58 1 38Q3 58 -2 78ZM25 45Q21 28 15 14Q27 26 25 45Z', '#FFFBE0', 0.8);
    });
    const [hay, crown] = [kind('hay', 0.8), kind('crown', 0.25)];
    rows.forEach(([y, half, count], row) => {
      const high = row > 5;
      // From the sides to the middle, because the middle is closest to us.
      const order = Array.from({ length: count }, (_, i) => i).sort((p, q) => Math.abs(q - (count - 1) / 2) - Math.abs(p - (count - 1) / 2));
      for (const i of order) {
        const s = Math.sin(((i / (count - 1)) * 2 - 1) * 1.2) / Math.sin(1.2);
        const [wild, tall] = [chance(row * 13 + i), chance(row * 7 + i * 3)];
        const lit = 0.95 - Math.max(0, s + 0.35) ** 1.6 * 0.45 - Math.max(0, 2 - row) * 0.08 - Math.max(0, -0.7 - s) * 0.5 + (wild - 0.5) * 0.22;
        const place = (high ? crown : hay)(cx + half * s, y + half * 0.15 * Math.sqrt(1 - s * s) + (tall - 0.5) * 8, -s * (high ? 40 : 23) + (wild - 0.5) * 16, round(0.8 + tall * 0.18));
        a.raw(place.replace('<use', `<use fill="${tone(STRAW, lit)}"`));
      }
    });
    tuft(a, cx, 98, -90, 46, 13, 140, 9);
    // A pitchfork leans against the stack.
    const iron: Ramp = { ...STEEL, base: '#AEBBE4', deep: '#7080BC' };
    const at = (d: string) => put(d, 364, 472, 13);
    a.tube(at('M0 0L0 -316'), 17, OAK);
    bars(a, [[at('M-34 -432C-36 -392 -40 -350 -14 -344L14 -344C40 -350 36 -392 34 -432'), 11], [at('M0 -330L0 -434'), 11]], iron);
    mass(a, at('M-10 -350L10 -350L12 -304L-12 -304Z'), iron, 4);
  }),

  object('windmill', (a) => {
    const plaster: Ramp = { light: '#FFFFFF', base: '#FFF3DD', deep: '#EACDA2', shade: '#B4875A' };
    const cap: Ramp = { light: '#8FDDA0', base: '#36A877', deep: '#1E7F68', shade: '#125650' };
    const { wood, yellow } = RAMPS;
    const [hx, hy, flat] = [252, 200, 0.17];
    /** The four sails turn clockwise. `u` runs along each of them, `v` to the side that trails behind. */
    const sails = [40, 130, 220, 310];
    const cloth = 'M50 2L208 2L208 50C208 54 206 56 202 56L56 56C52 56 50 54 50 50Z';
    const beam = 'M0 -9L206 -7C214 -7 214 7 206 7L0 9Z';
    const shadow = 'M0 -9L212 -7L212 59L47 59L47 9L0 9Z';
    const spread = (dx: number, dy: number) => sails.map((turn) => put(shadow, hx + dx, hy + dy, turn)).join('');
    // A ring of field stones at the foot, then the tower that stands on it.
    upright(a, barrel(256, 438.6, 462, 117, 120, flat), STONE, 14, 44, () => a.line([-72, -50, -29, 29, 50, 72].map((t) => line([444, 490].map((y): Point => [256 + 119 * Math.sin(rad(t)), y + 19 * Math.cos(rad(t))]))).join(''), STONE.shade, 3.6, 0.4));
    a.flat(oval(256, 440, 117, 117 * flat), a.linear([[0, STONE.light], [1, STONE.base]], 20));
    a.clip(oval(256, 440, 117, 117 * flat), () => a.flat(oval(262, 443, 109, 109 * flat), STONE.deep, 0.75));
    upright(a, barrel(256, 220, 440, 70, 107, flat), plaster, 16, 140, () => {
      // A few bricks look through the plaster.
      a.line('M182 330L202 330M192 342L214 342M306 392L328 392M294 404L316 404M178 412L198 412M186 424L204 424M324 312L336 312', plaster.shade, 7, 0.35);
      a.flat('M140 200L370 200L370 276L140 276Z', a.linear([[0.1, plaster.shade, 0.8], [1, plaster.shade, 0]]));
      a.flat(spread(12, 22), plaster.shade, 0.35);
    });
    // Door and window.
    mass(a, arch(256, 478, 41, 106), STONE, 6, () => a.line([202, 226, 250, 270, 290, 314, 338].map((t) => put('M26 0L60 0', 256, 413, t)).join('') + 'M206 432L230 432M282 432L306 432M206 456L230 456M282 456L306 456', STONE.shade, 3.4, 0.5));
    mass(a, arch(256, 478, 29, 93), OAK, 6, () => {
      a.line('M242 380L242 480M256 370L256 480M270 380L270 480', OAK.shade, 3.4, 0.6);
      a.line('M228 418L262 418M228 456L262 456', INK, 6.5, 0.85);
    });
    a.ball(273, 438, 5, 5, yellow, { gloss: false });
    mass(a, facet([[202, 474, 5], [310, 474, 5], [316, 490, 5], [196, 490, 5]]), STONE, 4);
    mass(a, arch(258, 356, 23, 54), STONE, 4);
    a.flat(arch(258, 352, 16, 43), a.linear([[0, '#E88A1E'], [0.35, '#FFC93F'], [1, '#FFE991']]));
    a.line('M258 352L258 310M243 333L273 333', STONE.shade, 3.5, 0.8);
    // The cap turns the sails into the wind.
    mass(a, 'M168 230C168 172 204 124 256 112C308 124 344 172 344 230C344 254 168 254 168 230Z', cap, 13, () => {
      a.line('M256 104C220 138 204 186 204 252M256 104L256 256M256 104C292 138 308 186 308 252', cap.shade, 4, 0.35);
      a.line('M164 222C188 240 324 240 348 222', cap.shade, 5, 0.4);
      a.flat(spread(6, 13), cap.shade, 0.4);
    });
    a.ball(256, 111, 11, 11, yellow);
    const canvas: Ramp = { light: '#FFFFFF', base: '#FFF8EA', deep: '#EBD3AC', shade: '#C79A68' };
    for (const turn of sails) {
      const on = (d: string) => put(d, hx, hy, turn);
      mass(a, on(cloth), canvas, 5);
      a.line(on('M50 9L208 9M50 32L208 32M50 56L208 56M50 9L50 56M82 9L82 56M113 9L113 56M145 9L145 56M176 9L176 56M208 9L208 56'), OAK.base, 6);
      mass(a, on(beam), wood, 5);
    }
    mass(a, oval(hx, hy, 28, 28), OAK, 6);
    mass(a, oval(hx, hy, 14, 14), yellow, 4);
    a.shine(hx - 5, hy - 6, 4, 2.4, -34, 0.9);
  }),

  object('scarecrow', (a) => {
    const sack: Ramp = { light: '#FFF3D8', base: '#F2D3A0', deep: '#D2A266', shade: '#8F6338' };
    const shirt: Ramp = { light: '#FF9C8E', base: '#EE5250', deep: '#C5324B', shade: '#8E1F4C' };
    const denim: Ramp = { light: '#8FB3FF', base: '#3B72E8', deep: '#2350B8', shade: '#1E2F86' };
    const { blue, yellow, orange } = RAMPS;
    // The pole stands behind the trousers, and the bar that carries the arms.
    a.tube('M256 390L256 464', 26, OAK);
    a.tube('M32 300L480 300', 19, OAK);
    // Hands and feet of straw.
    tuft(a, 90, 300, 178, 66, 13, 84, 9);
    tuft(a, 422, 300, 2, 66, 13, 84, 9);
    tuft(a, 211, 414, 97, 46, 11, 64, 9);
    tuft(a, 301, 414, 83, 46, 11, 64, 9);
    // The shirt: its arms stretch out to both sides.
    const torso = 'M256 244C312 242 348 256 414 266C426 268 432 274 432 286L432 322C432 334 424 340 412 338L326 326L322 372L190 372L186 326L100 338C88 340 80 334 80 322L80 286C80 274 86 268 98 266C164 256 200 242 256 244Z';
    mass(a, torso, shirt, 11, () => {
      a.line('M60 300C140 290 180 298 256 298C332 298 372 290 452 300M118 248L122 358M156 248L160 358M194 238L198 400M318 238L314 400M356 248L352 358M394 248L390 358', shirt.light, 7, 0.55);
      a.line('M60 320C140 312 180 320 256 320C332 320 372 312 452 320M137 251L141 358M175 249L179 358M337 249L333 358M375 251L371 358', shirt.shade, 4, 0.35);
      // Folds where the arms begin, and the seams of the cuffs.
      a.line('M194 268C202 290 200 308 192 326M318 268C310 290 312 308 320 326', shirt.shade, 6, 0.35);
      a.line('M96 262L96 342M416 262L416 342', shirt.shade, 5, 0.4);
    });
    // Dungarees with two pockets, and a patch on the knee.
    const legs = 'M186 342C206 352 306 352 326 342L335 412C337 424 330 430 319 430L272 430C262 430 258 424 257 416L256 408L255 416C254 424 250 430 240 430L193 430C182 430 175 424 177 412Z';
    mass(a, legs, denim, 10, () => {
      a.line('M182 360C202 370 310 370 330 360', denim.shade, 4, 0.35);
      a.line('M170 418L342 418', denim.light, 4, 0.7);
      // Where the two legs meet.
      a.flat('M256 358C261 376 263 394 262 436L250 436C250 398 252 376 256 358Z', denim.deep);
    });
    mass(a, facet([[212, 294, 10], [300, 294, 10], [308, 356, 6], [204, 356, 6]]), denim, 7, () => a.line('M212 303L300 303', denim.light, 4, 0.7));
    a.flat(facet([[229, 314, 3], [283, 314, 3], [283, 334, 4], [256, 348, 6], [229, 334, 4]]), denim.deep, 0.8);
    a.flat(facet([[229, 312, 3], [283, 312, 3], [283, 331, 4], [256, 345, 6], [229, 331, 4]]), '#5C8CF2');
    a.line('M233 317L279 317', '#B7CDFF', 3.4, 0.9);
    for (const side of [-1, 1]) {
      const x = (v: number) => 256 + side * v;
      a.tube(`M${x(36)} 300C${x(42)} 280 ${x(50)} 262 ${x(58)} 248`, 15, denim, { gloss: false });
      a.ball(x(36), 303, 9, 9, yellow);
    }
    mass(a, facet([[280, 374, 6], [316, 370, 6], [320, 405, 6], [284, 409, 6]]), STRAW, 4);
    a.line('M289 366L290 377M303 364L304 375M314 379L325 378M316 394L328 393M300 402L301 413M277 386L288 385', INK, 3.4, 0.75);
    // Grass around the foot of the pole.
    grass(a, 232, 484, 0.78);
    grass(a, 284, 484, 0.7);
    // A collar of straw and straw hair, then the head: a stuffed sack.
    tuft(a, 256, 230, 90, 58, 19, 156, 10);
    tuft(a, 190, 158, 132, 66, 9, 70, 9);
    tuft(a, 322, 158, 48, 66, 9, 70, 9);
    const head = 'M256 80C314 80 344 116 344 164C344 212 314 238 256 240C198 238 168 212 168 164C168 116 198 80 256 80Z';
    mass(a, head, sack, 11, () => {
      // Coarse cloth, and the shadow of the hat.
      a.line('M180 226L332 226M172 214L340 214M190 90L190 240M322 90L322 240M334 100L334 230M178 100L178 230', sack.deep, 2.6, 0.5);
      a.flat('M150 100C190 146 322 138 362 92L362 70L150 70Z', sack.deep, 0.75);
      a.cheeks(256, 200, 126, 17, 0.5);
    });
    a.eyes(256, 176, 84, 13.5);
    mass(a, 'M256 183C259 183 261 185 262 188L269 202C271 206 269 208 265 208L247 208C243 208 241 206 243 202L250 188C251 185 253 183 256 183Z', orange, 3);
    a.line('M217 211C233 233 279 233 295 211', INK, 5);
    a.line('M226 214L221 223M240 222L237 232M256 224L256 234M272 222L275 232M286 214L291 223', INK, 3.8);
    // The straw hat with a blue ribbon.
    const hat = (d: string) => put(d, 256, 106, -5);
    const brim = 'M-146 14C-146 -8 -86 -22 0 -22C86 -22 146 -8 146 14C146 34 86 40 0 40C-86 40 -146 34 -146 14Z';
    a.flat(move(hat(brim), 2, 7), STRAW.shade);
    mass(a, hat(brim), STRAW, 8, () => {
      a.line(hat('M-128 14C-100 30 -60 33 0 33C60 33 100 30 128 14M-108 10C-84 23 -50 26 0 26C50 26 84 23 108 10'), STRAW.deep, 3.4, 0.6);
      a.line(Array.from({ length: 18 }, (_, i) => hat(`M${-119 + i * 14} ${round(36 - ((i - 8.5) / 8.5) ** 2 * 12)}L${-116 + i * 14} ${round(29 - ((i - 8.5) / 8.5) ** 2 * 11)}`)).join(''), STRAW.deep, 3, 0.55);
    });
    const crown = 'M-78 12C-80 -40 -64 -84 0 -84C64 -84 80 -40 78 12C60 27 -60 27 -78 12Z';
    mass(a, hat(crown), STRAW, 10, () => {
      a.line(hat('M-76 -26C-50 -12 50 -12 76 -26M-68 -50C-44 -37 44 -37 68 -50M-48 -70C-30 -60 30 -60 48 -70'), STRAW.deep, 3.4, 0.55);
      a.line([0, 1, 2].map((row) => Array.from({ length: 9 - row * 2 }, (_, i) => {
        const x = (i - (8 - row * 2) / 2) * 16;
        const y = -24 - row * 23 + 10 * (1 - (x / 78) ** 2);
        return hat(`M${round(x + 3)} ${round(y)}L${round(x - 2)} ${round(y - 9)}`);
      }).join('')).join(''), STRAW.deep, 3, 0.45);
      a.line(hat('M-84 2C-60 19 60 19 84 2'), blue.shade, 24, 0.35);
      a.line(hat('M-84 -1C-60 16 60 16 84 -1'), '#2B6BF0', 21);
      a.line(hat('M-74 -7C-60 0 -44 4 -26 6'), '#93B8FF', 5, 0.8);
    });
    a.shine(212, 52, 17, 8, -40, 0.7);
  }),

  object('milk-can', (a) => {
    const { blue } = RAMPS;
    const cx = 256;
    /** Steel mirrors the room: soft bands of light and dark run down the can. */
    const shiny = a.linear([[0, STEEL.shade, 0.55], [0.09, STEEL.shade, 0.1], [0.2, '#FFFFFF', 0.95], [0.33, '#FFFFFF', 0], [0.6, STEEL.shade, 0], [0.82, STEEL.shade, 0.5], [0.93, '#FFFFFF', 0.45], [1, '#FFFFFF', 0.1]], 0);
    /** A bead that runs around the can: light on top, a shadow below. */
    const bead = (y: number, r: number, wide: number, flat: number) => {
      a.flat(barrel(cx, y, y + wide * 1.9, r + 6, r + 6, flat), STEEL.shade, 0.5);
      a.flat(barrel(cx, y, y + wide, r + 6, r + 6, flat), '#FFFFFF', 0.95);
    };
    for (const side of [-1, 1]) a.tube(`M${cx + side * 74} 150C${cx + side * 134} 138 ${cx + side * 150} 172 ${cx + side * 130} 230`, 21, STEEL);
    const body = 'M184 120L184 152C184 180 172 194 152 208C126 226 114 244 114 272L114 436C114 464 176 482 256 482C336 482 398 464 398 436L398 272C398 244 386 226 360 208C340 194 328 180 328 152L328 120Z';
    upright(a, body, STEEL, 16, 284, () => {
      a.flat(body, shiny);
      bead(262, 142, 9, 0.21);
      bead(422, 142, 9, 0.21);
      a.dot(cx, 172, 92, 30, glow(a, STEEL.shade, 1));
    });
    // The feet of the handles are riveted on.
    for (const side of [-1, 1]) {
      mass(a, oval(cx + side * 126, 232, 15, 19, side * -14), STEEL, 4);
      a.dot(cx + side * 126, 233, 4.5, 4.5, STEEL.shade, 0.7);
    }
    // Collar and lid.
    const collar = barrel(cx, 104, 148, 87, 77, 0.24);
    upright(a, collar, STEEL, 9, 150, () => {
      a.flat(collar, shiny);
      a.flat(barrel(cx, 116, 130, 92, 92, 0.24), STEEL.shade, 0.7);
    });
    const lid = 'M166 116C166 80 206 60 256 60C306 60 346 80 346 116C346 146 166 146 166 116Z';
    mass(a, lid, STEEL, 9, () => {
      a.flat(barrel(cx, 88, 134, 96, 96, 0.24), shiny, 0.85);
      bead(96, 88, 5, 0.24);
    });
    a.dot(cx, 77, 46, 12, STEEL.deep, 0.55);
    a.tube('M226 76C224 36 288 36 286 76', 17, STEEL);
    a.shine(200, 82, 20, 7.5, -30, 1);
    // An enamel sign with a drop of milk.
    a.dot(cx + 3, 366, 63, 63, STEEL.shade, 0.45);
    mass(a, oval(cx, 360, 62, 62), STEEL, 5);
    mass(a, oval(cx, 360, 53, 53), { ...blue, light: '#86AEFF', base: '#2B6BF0' }, 6);
    mass(a, put('M0 -40C12 -20 26 -4 26 12C26 27 14 37 0 37C-14 37 -26 27 -26 12C-26 -4 -12 -20 0 -40Z', cx, 361), WHITE, 5);
    a.shine(222, 332, 13, 6, -42, 0.6);
  }),

  object('basket', (a) => {
    const cane: Ramp = { light: '#FFE9BC', base: '#EDB768', deep: '#C48443', shade: '#7E4A2C' };
    const [cx, top, low, flat] = [256, 268, 424, 0.27];
    /** A place on the side: `turn` goes around, `t` from the rim down to the foot. */
    const radius = (t: number) => 198 - 50 * t * t;
    const on = (turn: number, t: number): Point => [cx + radius(t) * Math.sin(rad(turn)), top + (low - top) * t + radius(t) * flat * Math.cos(rad(turn))];
    const at = (turn: number, t: number) => on(Math.max(-90, Math.min(90, turn)), t).map(round).join(' ');
    // The inside: rows of cane that go around behind the opening.
    const mouth = oval(cx, top - 2, 190, 190 * flat);
    a.clip(mouth, () => {
      a.flat(mouth, a.linear([[0, '#6B3D28'], [1, '#B27643']]));
      for (const [i, light] of [[0, 0.75], [1, 0.6], [2, 0.5], [3, 0.4]] as const) {
        const y = top + 8 + i * 19;
        a.raw(`<path d="${hoop(cx, y, 186 - i * 5, (186 - i * 5) * flat, 100, 260)}" fill="none" stroke="#D79A58" stroke-width="13" stroke-linecap="round" stroke-dasharray="33 19" stroke-dashoffset="${i * 26}" opacity="${light}"/>`);
      }
      a.dot(cx + 26, top + 66, 170, 42, glow(a, '#5A2F22', 0.9));
    });
    // The outside: every cane runs over one stake and under the next one.
    const profile = Array.from({ length: 6 }, (_, i) => i / 5);
    const side = `${hoop(cx, top, radius(0), radius(0) * flat)}${profile.slice(1).map((t) => `L${at(90, t)}`).join('')}${hoop(cx, low, radius(1), radius(1) * flat, 90, -90).replace(/^M[-\d.]+ [-\d.]+/, '')}${[...profile].reverse().slice(1).map((t) => `L${at(-90, t)}`).join('')}Z`;
    a.clip(side, () => {
      a.flat(side, cane.shade);
      const rows = 6;
      const parts: [string, string][] = [];
      const [shine, shade]: string[][] = [[], []];
      for (let row = 0; row < rows; row++) {
        for (let i = -4; i <= 4; i++) {
          const middle = (i + (row % 2) / 2) * 25;
          const [from, to] = [middle - 12.5, middle + 12.5];
          if (to < -96 || from > 96) continue;
          const [t0, t1] = [(row + 0.06) / rows, (row + 0.98) / rows];
          const mid = (t0 + t1) / 2;
          parts.push([`M${at(from, mid - 0.028)}Q${at(middle, t0 - 0.035)} ${at(to, mid - 0.028)}L${at(to, mid + 0.028)}Q${at(middle, t1 + 0.035)} ${at(from, mid + 0.028)}Z`, tone(cane, 0.8 - ((middle + 34) / 118) ** 2 * 0.75 - (row ? 0 : 0.42))]);
          if (row && Math.abs(middle) < 80) {
            shine.push(`M${at(from + 6, mid - 0.03)}Q${at(middle - 2, t0 + 0.012)} ${at(middle + 5, t0 + 0.026)}`);
            shade.push(`M${at(from + 5, mid + 0.033)}Q${at(middle, t1 + 0.012)} ${at(to - 5, mid + 0.033)}`);
          }
        }
      }
      fill(a, parts);
      a.line(shade.join(''), cane.deep, 5, 0.75);
      a.line(shine.join(''), '#FFF4D6', 4, 0.75);
    });
    // The handle and the rim are plaited: strands that cross at a slant.
    const twist = (point: (t: number, out: number) => Point, from: number, to: number, count: number, wide: number, lit: (t: number) => number) => {
      const step = (to - from) / count;
      const strands = Array.from({ length: count }, (_, i): [string, string] => {
        const t = from + (i + 0.5) * step;
        const p = (dt: number, out: number) => point(t + dt * step, out * wide).map(round).join(' ');
        return [`M${p(-0.95, -0.85)}C${p(0.05, -1.75)} ${p(0.2, 0.25)} ${p(0.95, 0.85)}C${p(-0.05, 1.75)} ${p(-0.2, -0.25)} ${p(-0.95, -0.85)}Z`, tone(cane, lit(t))];
      });
      fill(a, strands);
    };
    const arc = (t: number, out: number): Point => [cx + (196 + out) * Math.cos(rad(180 + t)), 262 + (212 + out) * Math.sin(rad(180 + t))];
    const bend = (out: number) => line(Array.from({ length: 25 }, (_, i) => arc(-4 + (i * 188) / 24, out)));
    a.line(bend(0), cane.shade, 27);
    twist(arc, -4, 184, 23, 13, (t) => 0.95 - Math.max(0, t - 40) / 150);
    const ring = (t: number, out: number): Point => [cx + (199 + out * 0.6) * Math.sin(rad(t)), top + (199 * flat + out * 0.95) * Math.cos(rad(t))];
    for (const [from, to, count] of [[94, 266, 17], [-96, 96, 21]] as const) {
      if (from > 0) a.group('', () => {
        a.line(hoop(cx, top, 199, 199 * flat, from, to), cane.shade, 24);
        twist(ring, from, to, count, 12, () => 0.42);
      });
      else {
        a.line(hoop(cx, top, 199, 199 * flat, from, to), cane.shade, 27);
        twist(ring, from, to, count, 13.5, (t) => 0.86 - Math.max(0, t + 40) / 190);
      }
    }
    for (const side of [-1, 1]) {
      const wound = Array.from({ length: 5 }, (_, i) => roundRect(cx + side * (199 - i * 0.6) - 23, top - 32 + i * 12.5, 46, 12, 6));
      a.flat(roundRect(cx + side * 199 - 21, top - 28, 42, 56, 4), cane.shade);
      mass(a, wound.join(''), side < 0 ? { ...cane, base: '#F3C884' } : { ...cane, light: '#F6CB86', base: '#DFA558', deep: '#A66A37' }, 3.4);
    }
  }),

  object('water-well', (a) => {
    const shingle: Ramp = { light: '#FFC794', base: '#E98B52', deep: '#C46439', shade: '#84392A' };
    const { wood, sky } = RAMPS;
    const [cx, cy, r] = [250, 318, 146];
    const at = camera(cx, cy, 24, 18, 1.04);
    const flat = Math.sin(rad(18));
    // The wall of field stones.
    const wall = barrel(cx, cy, 432, r, r + 4, flat);
    grass(a, 116, 456, 1.05);
    grass(a, 402, 448, 1);
    a.clip(wall, () => {
      a.flat(wall, STONE.shade);
      const parts: [string, string][] = [];
      const [shine, shade]: string[][] = [[], []];
      const p = (turn: number, y: number): [number, number, number] => [round(cx + (r + 3) * Math.sin(rad(Math.max(-90, Math.min(90, turn))))), round(y + r * flat * Math.cos(rad(turn))), 9];
      for (let row = 0; row < 3; row++) {
        let turn = -112 + row * 17;
        for (let i = 0; turn < 96; i++) {
          const wide = 24 + chance(row * 11 + i) * 15;
          const [from, to, y] = [turn + 1.2, turn + wide - 1.2, cy + 24 + row * 31];
          turn += wide;
          if (to < -88) continue;
          const middle = (from + to) / 2;
          parts.push([facet([p(from, y + 2), p(to, y + 2), p(to, y + 30), p(from, y + 30)]), tone(STONE, 0.86 - ((middle + 36) / 120) ** 2 * 0.8 + (chance(i * 5 + row) - 0.5) * 0.34)]);
          if (Math.abs(middle) < 76) {
            shine.push(line([[p(from + 5, 0)[0], p(from + 5, y + 8)[1]], [p(to - 9, 0)[0], p(to - 9, y + 8)[1]]]));
            shade.push(line([[p(from + 6, 0)[0], p(from + 6, y + 26)[1]], [p(to - 5, 0)[0], p(to - 5, y + 26)[1]]]));
          }
        }
      }
      fill(a, parts);
      a.line(shade.join(''), STONE.shade, 5, 0.32);
      a.line(shine.join(''), '#FFFFFF', 5, 0.75);
      a.flat(barrel(cx, cy + 14, cy + 34, r + 8, r + 8, flat), STONE.shade, 0.4);
    });
    // The far slope of the roof, seen from below, and the gable on the right.
    const [half, deep, eave, ridge] = [170, 86, 160, 240];
    // The rim, and the water deep inside.
    upright(a, barrel(cx, cy - 1.4, cy + 20, r + 15, r + 15, flat), STONE, 9, 60);
    a.flat(oval(cx, cy, r + 15, (r + 15) * flat), a.linear([[0, STONE.base], [1, STONE.light]], 50));
    a.line([-150, -112, -74, -36, 4, 40, 78, 118, 160].map((t) => line([r - 18, r + 15].map((q): Point => [cx + q * Math.sin(rad(t)), cy + q * flat * Math.cos(rad(t))]))).join(''), STONE.deep, 4, 0.8);
    const hole = oval(cx, cy, r - 18, (r - 18) * flat);
    a.clip(hole, () => {
      a.flat(hole, a.linear([[0, '#33407F'], [1, '#6773AE']]));
      a.line(move(hoop(cx, cy, r - 18, (r - 18) * flat, 90, 270), 0, 15), '#27326E', 4, 0.6);
      a.flat(oval(cx, cy + 27, r - 18, (r - 18) * flat), a.linear([[0, '#1D5FC4'], [0.6, sky.deep], [1, sky.base]]));
      a.line(`M${cx - 74} ${cy + 18}q12 -5 24 0t24 0M${cx + 34} ${cy + 24}q12 -5 24 0`, '#FFFFFF', 5, 0.65);
      a.dot(cx + 6, cy + 14, 44, 9, '#173F92', 0.6);
    });
    a.line(hoop(cx, cy, r - 18, (r - 18) * flat, 90, 270), STONE.shade, 4, 0.5);

    a.flat(poly(at(-half, ridge, 0), at(half, ridge, 0), at(half, eave, -deep), at(-half, eave, -deep)), OAK.shade);
    // Two posts carry the roof and the round beam with the rope.
    const post = (x: number) => timber(a, at, [x - 11, x + 11], [2, 196], [-10, 12], OAK);
    const axis = (x: number) => at(x, 92, 1);
    post(-131);
    a.tube(line([axis(-111), axis(124)]), 21, wood);
    post(131);
    const [bx, by] = axis(-2);
    a.line(Array.from({ length: 7 }, (_, i) => `M${bx - 27 + i * 9} ${round(by - 12 + (i - 3) * 1.4)}l4 23`).join(''), OAK.deep, 9);
    a.line(Array.from({ length: 7 }, (_, i) => `M${bx - 28 + i * 9} ${round(by - 12 + (i - 3) * 1.4)}l4 21`).join(''), '#FFE9C2', 6.5);
    // The crank.
    const [ex, ey] = axis(150);
    a.tube(line([axis(144), axis(166)]), 12, STEEL, { gloss: false });
    a.tube(`M${ex + 12} ${ey + 3}L${ex + 8} ${ey + 52}`, 11, { ...STEEL, base: '#AEBBE4', deep: '#7080BC' }, { gloss: false });
    a.tube(`M${ex + 8} ${ey + 54}L${ex + 40} ${ey + 60}`, 15, shingle);
    // The bucket hangs over the opening.
    a.line(`M${bx + 2} ${by + 8}L${bx + 2} ${by + 38}`, OAK.deep, 8);
    a.line(`M${bx + 1} ${by + 8}L${bx + 1} ${by + 38}`, '#FFE9C2', 5.5);
    a.line(`M${bx - 31} ${by + 62}C${bx - 30} ${by + 26} ${bx + 34} ${by + 26} ${bx + 35} ${by + 62}`, STEEL.shade, 5);
    const tub = barrel(bx + 2, by + 62, by + 106, 35, 27, 0.26);
    upright(a, tub, wood, 9, 50, () => {
      a.line([-52, -26, 0, 26, 52].map((t) => line([[bx + 2 + 35 * Math.sin(rad(t)), by + 60], [bx + 2 + 27 * Math.sin(rad(t)), by + 120]])).join(''), wood.shade, 2.8, 0.55);
      a.line(hoop(bx + 2, by + 72, 36, 9) + hoop(bx + 2, by + 98, 31, 8), STEEL.shade, 7);
      a.line(hoop(bx + 2, by + 71, 36, 9, -60, -10) + hoop(bx + 2, by + 97, 31, 8, -60, -10), STEEL.base, 3);
    });
    a.flat(oval(bx + 2, by + 62, 35, 9), wood.shade);
    a.flat(oval(bx + 2, by + 64, 29, 6), sky.base);

    // The roof: rows of wooden shingles, none of them quite like the next.
    const gable = poly(at(half - 8, ridge, 0), at(half - 8, eave - 2, deep), at(half - 8, eave - 2, -deep));
    a.clip(gable, () => {
      a.flat(gable, a.linear([[0, OAK.shade], [1, OAK.deep]]));
      a.line([-60, -30, 0, 30, 60].map((z) => line([at(half - 8, eave - 4, z), at(half - 8, ridge, z)])).join(''), OAK.shade, 3, 0.7);
    });
    a.tube(line([at(half - 2, ridge, 0), at(half - 2, eave - 2, -deep)]), 13, shingle, { gloss: false });
    const on = (s: number, u: number) => at(u, ridge + (eave - ridge) * s, deep * s);
    const slope = poly(on(0, -half), on(0, half), on(1, half), on(1, -half));
    a.flat(move(slope, 1, 7), shingle.shade);
    a.clip(slope + move(slope, 0, 4), () => {
      a.flat(move(slope, 0, 4), shingle.shade);
      const rows = 5;
      const parts: [string, string][] = [];
      const shine: string[] = [];
      for (let row = 0; row < rows; row++) {
        const wide = (half * 2) / 9;
        for (let i = 0; i <= 9; i++) {
          const u = -half + (i - (row % 2) / 2) * wide;
          const [s0, s1] = [row / rows, (row + 0.9 + (chance(row * 13 + i) - 0.5) * 0.12) / rows];
          const [u0, u1] = [Math.max(-half, u + 1), Math.min(half, u + wide - 1)];
          if (u1 - u0 < 4) continue;
          parts.push([poly(on(s0, u0), on(s0, u1), on(s1, u1), on(s1, u0)), tone(shingle, 0.62 - (u + half) / 1000 - row * 0.03 + (chance(row * 5 + i * 3) - 0.5) * 0.5)]);
          if (chance(row + i * 7) > 0.35) shine.push(line([on(s0 + 0.045, u0 + 5), on(s0 + 0.045, u1 - 9)]));
        }
      }
      fill(a, parts);
      a.line(shine.join(''), '#FFFFFF', 3, 0.4);
    });
    a.tube(line([at(half - 1, ridge, 0), at(half - 1, eave - 2, deep)]), 13, shingle);
    a.tube(line([at(-half - 2, ridge + 2, 0), at(half + 2, ridge + 2, 0)]), 16, shingle);
  }),

  object('wheat', (a) => {
    const [tx, ty] = [256, 384];
    const stalk: Ramp = { light: '#FFF2B6', base: '#F0C653', deep: '#CB9330', shade: '#8F5C1B' };
    // Every grain sits in its own husk. The sun comes from the left, so the right ones are darker.
    const grains = ([['#FFDC70', '#D88A22'], ['#FFCB4C', '#C97A1C'], ['#F2AE38', '#B0651B']] as const).map(([light, dark], i) => stamp(a, `grain${i}`, (part) => {
      part.flat('M0 6C-17 -4 -17 -32 1 -54C17 -32 17 -4 0 6Z', dark);
      part.flat('M-1 0C-13 -8 -13 -30 0 -46C11 -30 11 -8 -1 0Z', light);
      part.line('M-6 -13C-8 -19 -7 -26 -4 -32', '#FFF6CE', 4, i === 2 ? 0.45 : 0.9);
    }));
    /** One ear, 190 high, that grows up from (0, 0) and leans a little to one side. */
    const ears = [-1, 0, 1].map((lean) => stamp(a, `ear${lean + 1}`, (part) => {
      const spine = (s: number, side: number): [number, number, number] => {
        const turn = lean * 20 * s;
        return [lean * 28 * s * s + Math.cos(rad(turn)) * side * 16, -152 * s + Math.sin(rad(turn)) * side * 16, turn + side * 25];
      };
      const steps = Array.from({ length: 6 }, (_, i) => i * 0.155);
      // The beard: a bristle at the tip of every upper grain, and they all spread outwards.
      const awn = (s: number, side: number) => put(`M-2.4 -40Q${side * 2 - 1.4} -64 ${side * 13} -92Q${side * 5 + 1.6} -64 2.4 -40Z`, ...spine(s, side));
      part.flat(`${steps.slice(2).map((s) => awn(s, -1) + awn(s, 1)).join('')}${awn(0.95, 0)}`, STRAW.deep);
      // What lies between the grains, then the grains from the tip down.
      part.line(trace([0, 0.35, 0.7].map((s): Point => [spine(s, 0)[0], spine(s, 0)[1] - 15])), '#C97A1C', 29);
      for (const s of [0.94, ...[...steps].reverse()]) for (const side of s === 0.94 ? [0] : [-1, 1, 0]) {
        const [x, y, turn] = spine(side ? s : s + 0.02, side);
        part.raw(grains[side + 1](x, y, turn, round(1.02 - s * 0.2)));
      }
    }));
    // Stalks below the string, two long leaves that hang over, then the stalks and ears above it.
    for (const [lean, end] of [[-30, 476], [-19, 484], [-8, 479], [4, 486], [16, 480], [28, 475]] as const) a.tube(`M${tx + lean * 0.4} ${ty - 10}Q${tx + lean * 0.7} ${ty + 42} ${tx + lean * 2.4} ${end}`, 13, stalk);
    const leaves: Joint[][] = [
      [[250, 376, 4], [210, 322, 11], [164, 290, 12], [126, 290, 4.5], [96, 322, 10], [76, 380, 0.4]],
      [[262, 376, 4], [304, 334, 11], [350, 312, 12], [388, 316, 4.5], [416, 350, 10], [432, 404, 0.4]],
    ];
    for (const spine of leaves) {
      const rib = (from: number, to: number) => trace(Array.from({ length: 9 }, (_, i): Point => {
        const { x, y } = follow(spine, from + ((to - from) * i) / 8);
        return [x, y];
      }));
      // Each leaf twists once: behind the narrow place we see its darker underside.
      mass(a, limb(spine), stalk, 5, () => {
        a.flat(bands(spine, [[2.9, 5]], -0.4), '#DBA83F');
        a.line(rib(0.3, 2.7), '#FFF6CE', 3.2, 0.8);
        a.line(rib(3.2, 4.7), stalk.deep, 3, 0.8);
      });
    }
    const bunch: [turn: number, reach: number, kind: number, size: number][] = [[-37, 132, 0, 0.78], [37, 132, 2, 0.78], [-18, 146, 0, 0.86], [18, 146, 2, 0.86], [0, 138, 1, 0.92]];
    const spot = (turn: number, reach: number): Point => [tx + Math.sin(rad(turn)) * reach, ty - Math.cos(rad(turn)) * reach];
    for (const [turn, reach] of bunch) a.tube(`M${round(tx + turn * 0.3)} ${ty}Q${spot(turn * 0.6, reach * 0.6).map(round).join(' ')} ${spot(turn, reach + 8).map(round).join(' ')}`, 12, stalk);
    for (const [turn, reach, kind, size] of bunch) a.raw(ears[kind](...spot(turn, reach), turn, size));
    // Twine, wound around three times.
    for (const [i, half] of [[0, 27], [1, 25], [2, 27]] as const) a.tube(`M${tx - half} ${ty - 12 + i * 12}Q${tx} ${ty - 2 + i * 12} ${tx + half} ${ty - 12 + i * 12}`, 13, 'coral');
  }),
];
