/**
 * Art supplies: the brush, the palette and six pots of paint.
 * The pots are one and the same drawing, so that children compare nothing but the colour.
 */
import { object } from '../define.ts';
import { put, rad, round, type Point } from './fruits.ts';
import { mass } from './nature.ts';
import { STEEL } from './places.ts';
import { ellipse, mix, RAMPS, type Art, type Ramp } from '../../../art/src/kit.ts';
import { smooth } from './animals-farm.ts';

/** Colours as children name them. Their shade stays in the family: a yellow that falls to orange would be two colours. */
export const PAINTS = {
  red: { light: '#FF8B80', base: '#EB2A35', deep: '#B9173B', shade: '#7E1240' },
  orange: { light: '#FFC48A', base: '#FF8412', deep: '#E05A0C', shade: '#A83E10' },
  yellow: { light: '#FFF0A0', base: '#FFD41F', deep: '#F2A90A', shade: '#C67C08' },
  green: { light: '#9BE58A', base: '#33B548', deep: '#1B8A49', shade: '#10613F' },
  blue: { light: '#7FB2FF', base: '#1F66F0', deep: '#1746BE', shade: '#1C2F8A' },
  purple: { light: '#D9AEFF', base: '#9238E6', deep: '#6C1FB8', shade: '#471480' },
} satisfies Record<string, Ramp>;

/** A thread of wet paint that ends in a heavy drop: its middle, half its width above, half the width of the drop, where it ends. */
type Run = [x: number, neck: number, half: number, end: number];

/** The lower edge of wet paint, from left to right. `tops` are the heights where two threads part. */
function runs(list: Run[], tops: number[]): string {
  return list
    .map(([x, n, r, end], i) => {
      const mid = end - r;
      const [high, low, tip] = [round(mid - r * 1.2), round(mid - r * 0.7), round(end + r * 0.33)];
      const drop = `C${x - n} ${high} ${x - r} ${low} ${x - r} ${mid}C${x - r} ${tip} ${x + r} ${tip} ${x + r} ${mid}C${x + r} ${low} ${x + n} ${high}`;
      const next = list[i + 1];
      if (!next) return `${drop} ${x + n} ${round(mid - r * 1.6)}`;
      const [from, to, top] = [x + n, next[0] - next[1], tops[i]];
      const bow = round(top - (to - from) * 0.66);
      return `${drop} ${from} ${top}C${from} ${bow} ${to} ${bow} ${to} ${top}`;
    })
    .join('');
}

/** An open pot of poster paint. The paint has run over the rim. */
function pot(a: Art, paint: Ramp) {
  const white: Ramp = { light: '#FFFFFF', base: '#E9EFFD', deep: '#B2C0E9', shade: '#7F8FC5' };
  const body = 'M74 170L88 418C90 446 104 461 130 471C172 484 212 490 256 490C300 490 340 484 382 471C408 461 422 446 424 418L438 170Z';
  mass(a, body, white, 17);
  mass(a, 'M50 126C50 20 462 20 462 126L462 148C462 250 50 250 50 148Z', white, 11);
  a.dot(256, 119, 190, 62, white.shade);
  // What has run over the rim, with its shadow on the pot, and the pool in the opening.
  const coat = `M72 116C56 124 48 138 50 160C52 176 62 184 64 200${runs([[102, 34, 39, 346], [202, 39, 46, 432], [280, 21, 26, 350], [357, 34, 41, 452], [427, 15, 19, 330]], [292, 302, 298, 288])}C444 214 460 194 462 162C464 138 456 124 440 116C412 70 100 70 72 116Z`;
  a.clip(body, () => a.flat(put(coat, 8, 13), white.shade, 0.45));
  mass(a, coat, paint, 11, () => {
    // It bends over the rim: light on the edge, shade below it.
    a.line('M42 206C92 272 420 272 470 206', paint.deep, 18, 0.35);
    a.line('M54 156C82 234 430 234 458 156', mix(paint.light, paint.base, 0.15), 11, 0.6);
  });
  a.flat(ellipse(256, 125, 187, 56), a.linear([[0, mix(paint.base, paint.deep, 0.45)], [0.5, paint.base], [1, mix(paint.base, paint.light, 0.4)]]));
  // The trail of a brush, and light on everything that is wet.
  a.line('M168 146C212 167 308 165 342 136C362 113 324 92 262 97', mix(paint.light, paint.base, 0.3), 9, 0.8);
  a.shine(142, 108, 40, 11, -15, 0.85);
  for (const [x, y, s] of [[88, 282, 0.62], [181, 322, 1], [269, 290, 0.48], [338, 334, 1.05]] as const) {
    a.shine(x, y, 10 * s, 44 * s, 2, 0.75);
    a.shine(x - 1, y + 64 * s, 7 * s, 10 * s, 2, 0.6);
  }
}

/** A dab of paint as it comes out of the tube. `turn` is the direction of its lobe in degrees. */
function dab(a: Art, x: number, y: number, r: number, turn: number, paint: Ramp) {
  const around = (share: number, degrees: number): Point => [round(x + Math.cos(rad(degrees)) * r * share), round(y + Math.sin(rad(degrees)) * r * share * 0.9)];
  const reach = [1.24, 1.04, 0.95, 1.05, 1, 0.94, 1.02];
  const d = smooth(reach.map((share, i) => around(share, turn + (i * 360) / reach.length)), 0.35);
  a.flat(put(d, 5, 10), RAMPS.wood.shade, 0.35);
  mass(a, d, paint, 8, () => {
    const stir = `M${around(0.52, 160).join(' ')}C${around(0.78, 110).join(' ')} ${around(0.72, 40).join(' ')} ${around(0.5, 0).join(' ')}C${around(0.42, -40).join(' ')} ${around(0.3, -70).join(' ')} ${around(0.16, -110).join(' ')}`;
    a.line(put(stir, 2, 4), paint.deep, r * 0.13, 0.55);
    a.line(stir, mix(paint.light, paint.base, 0.3), r * 0.12, 0.85);
  });
  a.shine(x - r * 0.46, y - r * 0.46, r * 0.3, r * 0.14, -36, 0.9);
}

export default [
  object('paintbrush', (a) => {
    const { turquoise } = RAMPS;
    const { red, yellow } = PAINTS;
    const hair: Ramp = { light: '#FFE1AC', base: '#E7B06C', deep: '#BC7D3E', shade: '#85502C' };
    // Drawn along a line from the tip (0) to the end of the handle (548).
    const at = (d: string) => put(d, 62, 456, -46);
    const handle = 'M226 -36C262 -50 304 -50 342 -38C398 -20 450 -16 506 -19C554 -20 554 20 506 19C450 16 398 20 342 38C304 50 262 50 226 36Z';
    mass(a, at(handle), turquoise, 13, () => {
      a.flat(at('M462 -40C454 -14 454 14 462 40L580 40L580 -40Z'), yellow.base);
      a.flat(at('M462 4C480 10 520 10 580 6L580 40L462 40Z'), yellow.deep, 0.75);
      a.flat(at('M220 -60L250 -60C240 -20 240 20 250 60L220 60Z'), turquoise.shade, 0.4);
    });
    a.line(at('M286 -27C322 -29 346 -19 402 -9'), '#FFFFFF', 9, 0.55);
    a.line(at('M426 -7L434 -6'), '#FFFFFF', 8, 0.45);
    a.dot(...point(at('M514 0')), 7.5, 7.5, yellow.shade, 0.85);
    // Hair: dry at the ferrule, loaded with paint at the tip.
    const tuft = 'M-14 26C10 -4 34 -66 100 -70C122 -70 140 -64 156 -54L156 54C140 64 120 68 98 66C54 62 26 34 -14 26Z';
    mass(a, at(tuft), hair, 11, () => {
      a.line(at('M156 -30C138 -34 122 -36 104 -36M156 -10C134 -12 118 -12 100 -12M156 12C134 12 118 14 98 16M156 34C138 36 120 40 104 42'), hair.shade, 4.5, 0.5);
      a.line(at('M156 -42C140 -46 126 -48 110 -48M156 -20C136 -22 122 -24 104 -24M156 1C136 1 120 1 104 2'), hair.light, 4, 0.7);
    });
    const wet = 'M-14 26C10 -4 34 -66 100 -70C106 -70 112 -70 117 -69C126 -62 128 -53 122 -45C116 -37 116 -31 122 -24C129 -15 128 -5 121 2C114 9 114 15 120 22C127 31 126 41 119 47C113 52 111 58 112 65.5C107 66.5 102 66.4 98 66C54 62 26 34 -14 26Z';
    a.clip(at(tuft), () => a.flat(put(at(wet), 6, 5), hair.shade, 0.5));
    mass(a, at(wet), red, 11);
    a.shine(...point(at('M62 -32')), 28, 8, -72, 0.8);
    a.shine(...point(at('M24 0')), 8, 5, -60, 0.65);
    // The ferrule with its two grooves.
    mass(a, at('M146 -56C136 -20 136 20 146 56C184 50 216 44 244 38C236 14 236 -14 244 -38C216 -44 184 -50 146 -56Z'), STEEL, 12, () => {
      for (const [x, h] of [[176, 60], [204, 54]] as const) {
        a.line(at(`M${x} ${-h}C${x - 9} -20 ${x - 9} 20 ${x} ${h}`), STEEL.shade, 6, 0.6);
        a.line(at(`M${x + 7} ${-h}C${x - 2} -20 ${x - 2} 20 ${x + 7} ${h}`), '#FFFFFF', 5, 0.9);
      }
    });
    a.line(at('M150 -34L162 -32'), '#FFFFFF', 9, 0.9);
  }),

  object('palette', (a) => {
    const { wood } = RAMPS;
    const plate = smooth([[40, 268], [70, 146], [174, 66], [308, 54], [424, 106], [478, 208], [448, 300], [372, 322], [336, 352], [336, 408], [286, 450], [184, 442], [84, 372]], 0.36);
    // The hole for the thumb runs the other way round, so that it is cut out.
    const hole = 'M370 258C370 280 385 295 404 293C423 291 434 275 432 255C430 236 417 225 400 227C382 229 370 241 370 258Z';
    // The edge of the board: copies of its outline, one behind the other. The hole stays open.
    const edge = a.linear([[0, '#E3AE69'], [0.55, '#C98A4B'], [1, '#A66C3A']], 25);
    for (const t of [1, 0.75, 0.5, 0.25]) a.flat(put(plate + hole, 7 * t, 17 * t), edge);
    mass(a, plate + hole, { ...wood, light: '#FFEBC9', base: '#F0BC78', deep: '#D29452' }, 7, () => {
      a.line('M30 214C120 150 250 176 340 128S470 90 500 96M30 268C130 212 236 236 330 196M20 330C110 268 220 300 310 250C330 240 346 234 356 232M60 390C140 330 230 356 322 306M110 430C170 390 230 408 330 366M60 150C130 96 230 120 330 74', wood.deep, 5, 0.32);
      a.dot(204, 250, 26, 11, wood.deep, 0.3, -12);
      a.dot(204, 250, 13, 5, wood.shade, 0.35, -12);
    });
    a.line('M58 206C78 136 126 86 196 70', '#FFF7E6', 8, 0.8);
    a.line('M49 252L50 244', '#FFF7E6', 8, 0.7);
    for (const [x, y, r, turn, name] of [[106, 306, 47, 24, 'red'], [122, 196, 48, 205, 'orange'], [212, 122, 48, 60, 'yellow'], [318, 112, 47, 330, 'green'], [406, 166, 41, 215, 'blue'], [210, 378, 48, 320, 'purple']] as const) dab(a, x, y, r, turn, PAINTS[name]);
  }),

  ...(['red', 'blue', 'yellow', 'green', 'orange', 'purple'] as const).map((name) => object(`paint-${name}`, (a) => pot(a, PAINTS[name]))),
];

/** Reads the place out of a path that consists of a single `M`. */
function point(d: string): Point {
  const [x, y] = d.slice(1).split(' ').map(Number);
  return [x, y];
}
