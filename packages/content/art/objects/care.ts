/**
 * Daily life: washing, first aid, the street and shopping. One picture is one thing, so that they can also be counted.
 */
import { object } from '../define.ts';
import { follow, form, limb, move, outline, trace, type Joint } from './animals-wild.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { cluster, dusk, facet, mass } from './nature.ts';
import { inset, regular, rounded, taper } from './shapes.ts';
import { ellipse, mix, RAMPS, roundRect, star, type Art, type Ramp } from '../../../art/src/kit.ts';

const WHITE: Ramp = { light: '#FFFFFF', base: '#F3F7FF', deep: '#C6D3F3', shade: '#A9B7E2' };
const TIDE: Ramp = { light: '#BDE8FF', base: '#4DB4FA', deep: '#2583DF', shade: '#1D55AE' };
export const GOLD: Ramp = { light: '#FFF0B0', base: '#FFC936', deep: '#EF9420', shade: '#C46A12' };
const HAND: Ramp = { light: '#FFFFFF', base: '#F6F9FF', deep: '#B4C4EC', shade: '#8FA3D8' };
const FOAM: Ramp = { light: '#FFFFFF', base: '#EDF7FF', deep: '#A9D0F5', shade: '#7FB2E6' };

/** A soap bubble: clear in the middle, brighter towards its rim, with a window of light. */
function bubble(a: Art, x: number, y: number, r: number) {
  a.dot(x, y, r, r, a.radial([[0, '#F3FBFF', 0.82], [0.62, '#D6F0FF', 0.86], [0.86, '#A9DCFF', 0.94], [1, '#7CC4F8', 1]], 0.46, 0.44, 0.58));
  a.line(`M${round(x + r * 0.8)} ${round(y + r * 0.02)}A${round(r * 0.8)} ${round(r * 0.8)} 0 0 1 ${round(x + r * 0.02)} ${round(y + r * 0.8)}`, '#FFC2DD', r * 0.13, 0.85);
  a.line(`M${round(x + r * 0.62)} ${round(y - r * 0.5)}A${round(r * 0.8)} ${round(r * 0.8)} 0 0 1 ${round(x + r * 0.78)} ${round(y - r * 0.16)}`, '#FFFFFF', r * 0.1, 0.8);
  a.shine(x - r * 0.38, y - r * 0.42, r * 0.27, r * 0.17, -42, 1);
  a.shine(x - r * 0.64, y - r * 0.04, r * 0.09, r * 0.13, 16, 0.9);
}

/** Toothpaste: white, with a red and a green lane that follow every bend. */
function squeeze(a: Art, flow: Joint[], px: number, wide: number) {
  const lane = (share: number) => {
    // They end shortly before the tip, which stays white.
    const steps = (flow.length - 1) * 2;
    return trace(Array.from({ length: steps + 1 }, (_, i): Point => {
      const { x, y, dx, dy, half } = follow(flow, Math.min(i / 2, flow.length - 1.3));
      return [round(x + dy * half * share), round(y - dx * half * share)];
    }));
  };
  form(a, taper(flow), { ...WHITE, deep: '#B9CAF0' }, px, () => {
    a.line(lane(0.2), RAMPS.coral.base, wide, 0.95);
    a.line(lane(-0.42), RAMPS.turquoise.base, wide * 0.84, 0.95);
  });
}

/** A dot with radius 10 as a path, for drawings that are turned with `put`. */
const DOT = 'M-10 0C-10 -5.5 -5.5 -10 0 -10C5.5 -10 10 -5.5 10 0C10 5.5 5.5 10 0 10C-5.5 10 -10 5.5 -10 0Z';

/** A dashed line, for stitches. */
const stitches = (a: Art, d: string, color: string, width: number, dash: string) =>
  a.raw(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-dasharray="${dash}"/>`);

export default [
  object('toothbrush', (a) => {
    const { turquoise, yellow } = RAMPS;
    const at = (d: string) => put(d, 248, 278, -42, 0.9);
    const joints = (list: Joint[]) => list.map(([x, y, half]): Joint => {
      const [px, py] = at(`${x} ${y}`).split(' ').map(Number);
      return [px, py, round(half * 0.9)];
    });
    // The tufts are rooted in the head, white and blue in turn.
    [66, 76, 68, 76, 66].forEach((height, i) => {
      const x = 118 + i * 33;
      mass(a, at(facet([[x - 17, 8, 2], [x - 18, -height, 8], [x + 18, -height, 8], [x + 17, 8, 2]])), i % 2 ? TIDE : { ...WHITE, base: '#E9F2FF', deep: '#AFC6F0' }, 6);
    });
    squeeze(a, joints([[96, -72, 13], [128, -86, 26], [174, -90, 29], [220, -92, 28], [258, -106, 19], [262, -138, 5]]), 9, 11);
    const handle = taper(joints([[-274, 33, 32], [-190, 14, 37], [-90, 3, 37], [0, 0, 30], [82, 3, 21], [170, 5, 20], [270, 5, 21]]));
    mass(a, handle, turquoise, 10, () => {
      // A soft grip with ridges for the thumb.
      const grip = taper(joints([[-228, 21, 14], [-134, 4, 24], [-42, 1, 13]]));
      a.flat(move(grip, 2, 5), turquoise.shade, 0.4);
      mass(a, grip, yellow, 6, () => a.line(at([-196, -166, -136, -106, -76].map((x) => `M${x + 5} -26L${x - 5} 38`).join('')), yellow.deep, 7, 0.75));
    });
    a.line(at('M-256 11C-238 -4 -218 -13 -196 -17M-172 -21L-171 -21.2'), '#FFFFFF', 10, 0.75);
    a.line(at('M46 -13C72 -10 92 -8 116 -7'), '#FFFFFF', 7, 0.6);
  }),

  object('toothpaste', (a) => {
    const { coral } = RAMPS;
    const at = (d: string) => put(d, 258, 226, 38, 0.95);
    // Paste runs out of the nozzle and lies down in a wave.
    squeeze(a, [[382, 326, 21], [423, 365, 24], [429, 418, 26], [378, 444, 26], [318, 429, 26], [258, 446, 25], [200, 455, 22], [155, 435, 14], [148, 409, 6]], 9, 12);
    // Neck with its thread.
    mass(a, at(facet([[112, -34, 4], [166, -29, 9], [166, 29, 9], [112, 34, 4]])), WHITE, 8, () => a.line(at('M132 -40L128 40M150 -40L146 40'), WHITE.shade, 6, 0.75));
    const body = 'M-196 -92L-160 -90C-60 -88 30 -82 84 -76C112 -72 126 -56 128 -36L128 36C126 56 112 72 84 76C30 82 -60 88 -160 90L-196 92Z';
    mass(a, at(body), TIDE, 14, () => {
      // Flat at the seam, round at the neck: two folds run from the corners towards the middle.
      a.flat(at('M-170 -96L-164 -40L104 -46L96 -84Z'), '#FFFFFF', 0.2);
      a.flat(at('M-170 98L-164 34L112 40L100 90Z'), TIDE.shade, 0.2);
    });
    // The stripes have a shade of their own, so that the red one does not turn purple.
    a.clip(at('M34 -96C78 -44 4 26 52 96L140 96L140 -96Z'), () => mass(a, at(body), WHITE, 14));
    a.clip(at('M58 -96C102 -44 28 26 76 96L140 96L140 -96Z'), () => mass(a, at(body), coral, 14));
    // The seam.
    mass(a, at(facet([[-206, -98, 8], [-164, -96, 5], [-164, 96, 5], [-206, 98, 8]])), WHITE, 7, () =>
      a.line(at(Array.from({ length: 11 }, (_, i) => `M-198 ${-80 + i * 16}L-174 ${-79 + i * 15.8}`).join('')), WHITE.shade, 5, 0.8));
    const tooth = at(put('M-42 -30C-43 -56 -17 -58 0 -47C17 -58 43 -56 42 -30C41 -6 32 4 30 26C28 47 22 56 13 54C3 51 9 20 0 20C-9 20 -3 51 -13 54C-22 56 -28 47 -30 26C-32 4 -41 -6 -42 -30Z', -66, 0, 0, 1.06));
    a.flat(move(tooth, 5, 8), TIDE.shade, 0.35);
    mass(a, tooth, WHITE, 7);
    a.line(at('M-146 -70C-90 -70 -40 -68 2 -65'), '#FFFFFF', 10, 0.75);
    a.line(at('M24 -63L30 -62.5'), '#FFFFFF', 10, 0.7);
  }),

  object('soap', (a) => {
    const { pink } = RAMPS;
    const paint: Ramp = { light: '#FFE1EE', base: '#FFA3CA', deep: '#F577AE', shade: pink.deep };
    const top = 'M36 292C36 214 96 192 256 192C416 192 476 214 476 292C476 370 416 392 256 392C96 392 36 370 36 292Z';
    const body = 'M36 292C36 214 96 192 256 192C416 192 476 214 476 292L476 372C476 450 416 472 256 472C96 472 36 450 36 372Z';
    bubble(a, 138, 158, 46);
    mass(a, body, pink, 16, () => {
      a.flat(move(top, 0, 7), pink.light, 0.75);
      mass(a, top, paint, 9);
      // The hollow in the middle.
      const dish = (s: number) => put(top, 256 * (1 - s), 292 * (1 - s) + 2, 0, s);
      a.flat(move(dish(0.76), 2, 6), '#FFFFFF', 0.75);
      a.flat(dish(0.76), pink.deep);
      a.clip(dish(0.76), () => a.flat(move(dish(0.76), 5, 9), a.volume({ ...paint, light: '#FFC4DD', base: '#FF97C2' })));
    });
    a.line('M84 236C112 216 150 210 196 207M224 206L226 206', '#FFFFFF', 12, 0.85);
    // Foam on the corners.
    const lather = (discs: [number, number, number][], from: Point) => mass(a, cluster(discs, from, 6), FOAM, 9);
    lather([[56, 424, 34], [98, 384, 36], [146, 410, 31], [178, 450, 25], [120, 446, 44], [62, 458, 24]], [112, 432]);
    lather([[380, 456, 24], [424, 428, 34], [466, 452, 25], [426, 456, 32]], [424, 446]);
    bubble(a, 368, 112, 80);
    bubble(a, 248, 76, 40);
    bubble(a, 456, 204, 32);
    bubble(a, 82, 420, 17);
    bubble(a, 132, 448, 11);
    bubble(a, 436, 444, 14);
  }),

  object('towel', (a) => {
    const { metal, coral } = RAMPS;
    a.pill(22, 66, 468, 34, metal, { gloss: false, shade: 0.22 });
    a.line('M66 76L84 76', '#FFFFFF', 7, 0.9);
    for (const x of [42, 470]) a.ball(x, 83, 30, 34, metal, { shade: 0.16 });
    // Fringes below the hem.
    const fringe = (from: number) => Array.from({ length: 12 }, (_, i) => {
      const x = round(from + i * 26);
      const y = 452 + 9 * Math.sin((x - 92) / 26);
      return `M${x} ${round(y)}L${x} ${round(y + 25)}`;
    }).join('');
    a.line(fringe(102), TIDE.deep, 11);
    a.line(fringe(115), mix(TIDE.base, TIDE.deep, 0.35), 11);
    const panel = 'M96 94C96 62 110 46 136 46L376 46C402 46 416 62 416 94L424 440C424 454 414 460 398 460C372 458 360 470 332 470C300 470 292 454 262 454C232 454 218 470 186 470C158 470 146 458 114 460C98 460 88 454 88 440Z';
    mass(a, panel, TIDE, 14, () => {
      const wave = (y: number) => `M70 ${y}C100 ${y} 146 ${y - 2} 186 ${y + 10}C218 ${y + 18} 232 ${y - 6} 262 ${y - 6}C292 ${y - 6} 300 ${y + 14} 332 ${y + 10}C360 ${y + 6} 400 ${y - 2} 440 ${y}`;
      a.line(wave(372), '#FFFFFF', 36);
      a.line(wave(414), coral.base, 15);
      // Soft folds from the rail down to the hem.
      a.flat(panel, a.linear([[0, '#FFFFFF', 0], [0.1, '#FFFFFF', 0.26], [0.2, '#FFFFFF', 0], [0.36, TIDE.shade, 0.3], [0.4, '#FFFFFF', 0.24], [0.52, '#FFFFFF', 0], [0.7, TIDE.shade, 0.3], [0.74, '#FFFFFF', 0.22], [0.86, '#FFFFFF', 0], [1, TIDE.shade, 0.26]], 0));
      a.flat('M80 112C200 124 310 124 430 112L430 128C310 140 200 140 80 128Z', TIDE.shade, 0.22);
      // Loops of the cloth.
      a.line(Array.from({ length: 40 }, (_, i) => {
        const [col, row] = [i % 8, Math.floor(i / 8)];
        return `M${116 + col * 40 + (row % 2) * 20} ${162 + row * 36}l0 7`;
      }).join(''), TIDE.light, 6, 0.55);
      dusk(a, panel, 14, TIDE.shade, 0.18);
    });
    a.line('M118 66L200 66M226 66L227 66', '#FFFFFF', 11, 0.75);
  }),

  object('bandage', (a) => {
    const paint: Ramp = { light: '#FFDDBB', base: '#F6B27F', deep: '#DB8453', shade: '#B4623F' };
    const pad: Ramp = { light: '#FFF9F0', base: '#FFEBD3', deep: '#EDC39A', shade: '#D9A87E' };
    const at = (d: string) => put(d, 256, 256, -36);
    const strip = limb([[105, 366, 80], [407, 146, 80]]);
    const cushion = at('M-74 -92C-82 -40 -82 40 -74 92L74 92C82 40 82 -40 74 -92Z');
    const spots = (x: number) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j): Point => [x + i * 33, j * 36]));
    mass(a, strip, paint, 15, () => {
      for (const [x, y] of [...spots(-154), ...spots(154)]) {
        a.flat(at(put(DOT, x + 1, y + 3)), paint.light);
        a.flat(at(put(DOT, x, y)), paint.deep);
      }
      a.flat(move(cushion, 10, 6), paint.shade, 0.35);
    });
    a.clip(strip, () => {
      mass(a, cushion, pad, 9, () => {
        dusk(a, strip, 15, pad.shade, 0.3);
        for (const [x, y] of spots(0)) a.flat(at(put(DOT, x * 1.18, y * 1.05, 0, 0.85)), pad.deep, 0.85);
      });
    });
    a.line(at('M-206 -48C-192 -58 -178 -62 -158 -62M-132 -62L-131 -62'), '#FFFFFF', 12, 0.65);
  }),

  object('helmet', (a) => {
    const { leaf, ink, yellow } = RAMPS;
    const shell = outline([[42, 282], [58, 196], [118, 114], [212, 64], [308, 60], [398, 102], [454, 184], [476, 268], [452, 308, 0.6], [372, 308], [256, 320], [132, 318], [60, 312, 0.6]]);
    // Straps with their buckle.
    a.tube('M124 316C140 378 196 424 250 448', 19, ink);
    a.tube('M402 308C388 372 322 424 262 448', 19, ink);
    mass(a, roundRect(216, 430, 80, 46, 18), yellow, 6);
    a.shine(238, 443, 12, 4, 0, 0.8);
    mass(a, limb([[74, 308, 16], [160, 324, 19], [256, 330, 20], [360, 318, 19], [444, 304, 16]]), ink, 7);
    mass(a, shell, leaf, 14, () => {
      a.line('M30 272C110 292 400 288 490 262', '#FFFFFF', 13, 0.9);
      // Slots for the wind, all swept backwards.
      const vents: Joint[][] = [
        [[94, 236, 10], [134, 154, 20], [216, 95, 4]], [[180, 242, 11], [226, 157, 22], [314, 95, 4]],
        [[270, 244, 11], [318, 167, 21], [398, 121, 4]], [[362, 243, 9], [387, 203, 15], [428, 174, 4]],
      ];
      for (const vent of vents.map(taper)) {
        a.flat(move(vent, 3, 5), leaf.light, 0.9);
        a.flat(vent, ink.shade);
        a.clip(vent, () => a.flat(move(vent, 5, 8), ink.base));
      }
    });
    a.shine(87, 160, 18, 6.5, -56, 0.75);
  }),

  object('traffic-light', (a) => {
    const { ink, metal, red, yellow, leaf } = RAMPS;
    mass(a, roundRect(234, 392, 44, 92, 10), metal, 9);
    mass(a, roundRect(184, 462, 144, 32, 16), ink, 7);
    const lamps = [[92, red], [208, yellow], [324, leaf]] as const;
    for (const [y] of lamps)
      for (const side of [-1, 1]) {
        const p = (x: number, dy: number) => `${256 + side * x} ${y + dy}`;
        mass(a, `M${p(90, -44)}L${p(144, -44)}Q${p(156, -44)} ${p(152, -32)}L${p(132, 26)}Q${p(128, 38)} ${p(116, 38)}L${p(90, 38)}Z`, ink, 6);
      }
    mass(a, roundRect(144, 18, 224, 384, 66), ink, 13, () => a.flat(roundRect(162, 36, 188, 346, 50), ink.shade, 0.55));
    for (const [y, paint] of lamps) {
      a.dot(256, y, 56, 56, ink.shade);
      mass(a, ellipse(256, y, 49, 49), paint, 8, () => {
        a.dot(256, y, 34, 34, glow(a, '#FFFFFF', 0.4));
        a.flat(`M196 ${y + 4}V${y - 70}H316V${y + 4}A60 52 0 0 0 196 ${y + 4}Z`, paint.shade, 0.45);
      });
      a.shine(238, y - 4, 11, 7, -30, 0.9);
      // The hood keeps the sun away.
      mass(a, `M190 ${y + 4}C190 ${y - 78} 322 ${y - 78} 322 ${y + 4}C322 ${y + 12} 312 ${y + 12} 308 ${y + 2}C296 ${y - 48} 216 ${y - 48} 204 ${y + 2}C200 ${y + 12} 190 ${y + 12} 190 ${y + 4}Z`, { ...ink, base: '#3B4B90' }, 4);
    }
    a.line('M160 96L160 150M160 174L160 175', '#FFFFFF', 8, 0.3);
  }),

  object('stop-sign', (a) => {
    const { red, metal } = RAMPS;
    mass(a, roundRect(234, 340, 44, 154, 20), metal, 9);
    const plate = regular(256, 208, 204, 8, -112.5);
    const at = (depth: number) => rounded(inset(plate, depth), 22 - depth / 3);
    a.clip(roundRect(234, 340, 44, 154, 20), () => a.flat(put(rounded(plate, 20), 4, 16), metal.shade, 0.6));
    mass(a, at(0), { ...WHITE, base: '#EEF3FF', deep: '#B4C4EC' }, 13);
    mass(a, at(20), red, 11);
    // A raised hand. The fingers open like a fan, so that each can be counted.
    const fingers: [foot: number, tip: number, top: number][] = [[219, 198, 134], [251, 247, 102], [283, 296, 108], [314, 341, 148]];
    const hand = [
      outline([[202, 232, 0.4], [266, 224], [332, 232, 0.4], [331, 276], [308, 316], [303, 346, 0.3], [231, 346, 0.3], [224, 316], [202, 280]]),
      ...fingers.map(([foot, tip, top]) => limb([[foot, 256, 18], [tip, top, 18]])),
      limb([[240, 294, 28], [190, 258, 22], [157, 208, 17]]),
    ].join('');
    a.group('translate(5 11)', () => a.flat(hand, red.shade, 0.45));
    mass(a, hand, HAND, 7, () => a.line('M212 280C238 276 254 264 260 240M240 306C272 300 298 284 312 258', HAND.deep, 6, 0.75));
    a.line('M128 172L128 142L170 100', '#FFFFFF', 11, 0.5);
  }),

  object('coin', (a) => {
    const [cx, cy, r] = [249, 247, 211];
    // The edge with its fine grooves looks out on the lower right.
    mass(a, ellipse(cx + 13, cy + 17, r, r), { light: GOLD.deep, base: '#E8891C', deep: GOLD.shade, shade: GOLD.shade }, 6, () => {
      const ticks = Array.from({ length: 34 }, (_, i) => {
        const t = rad(-48 + i * 6);
        const p = (reach: number) => `${round(cx + 6 + reach * Math.cos(t))} ${round(cy + 8 + reach * Math.sin(t))}`;
        return `M${p(r - 6)}L${p(r + 30)}`;
      });
      a.line(ticks.join(''), GOLD.shade, 5, 0.6);
    });
    mass(a, ellipse(cx, cy, r, r), GOLD, 8);
    a.dot(cx + 2, cy + 4, r - 31, r - 31, '#FFFFFF', 0.45);
    a.dot(cx, cy, r - 32, r - 32, GOLD.deep);
    a.clip(ellipse(cx, cy, r - 32, r - 32), () => a.dot(cx + 5, cy + 8, r - 32, r - 32, a.volume({ ...GOLD, light: '#FFE48A', base: '#FDBB2A' })));
    const badge = star(cx, cy + 8, 128, 62, 5, -90, 0.3);
    a.flat(put(badge, 5, 10), GOLD.shade, 0.55);
    mass(a, badge, { light: '#FFFBE0', base: '#FFDD63', deep: '#F2A32B', shade: GOLD.shade }, 10);
    a.shine(cx - 25, cy - 40, 9, 24, 22, 0.9);
    a.line('M66 214C76 146 116 92 176 66M202 56L203 55.6', '#FFFFFF', 13, 0.85);
  }),

  object('wallet', (a) => {
    const { leaf } = RAMPS;
    const hide: Ramp = { light: '#DE9A66', base: '#AE6A3E', deep: '#844831', shade: '#5B2F27' };
    // Money looks out.
    for (const [x, y, turn, paint] of [[250, 176, 7, leaf], [222, 170, -7, { ...leaf, base: '#74CF69' }]] as const) {
      const at = (d: string) => put(d, x, y, turn);
      const note = at(facet([[-168, -92, 14], [168, -92, 14], [168, 92, 14], [-168, 92, 14]]));
      mass(a, note, paint, 7, () => {
        a.line(at('M-148 90L-148 -72L148 -72L148 90'), leaf.light, 6, 0.9);
        a.flat(at(put(DOT, 0, -20, 0, 4.6)), leaf.light);
        a.flat(at(put(DOT, 0, -20, 0, 3.4)), leaf.deep);
      });
    }
    mass(a, ellipse(400, 154, 62, 62), GOLD, 7, () => a.dot(400, 154, 44, 44, GOLD.deep, 0.6));
    mass(a, roundRect(30, 168, 452, 300, 52), { ...hide, light: hide.deep, base: hide.deep, deep: hide.shade }, 12);
    const front = 'M30 246C30 208 48 196 84 196L428 196C464 196 482 212 482 248L482 416C482 452 464 470 428 470L84 470C48 470 30 452 30 416Z';
    a.flat(put(front, 0, -9), hide.shade, 0.55);
    mass(a, front, hide, 15);
    stitches(a, 'M88 222L424 222C446 222 456 230 456 250L456 412C456 434 446 444 424 444L88 444C66 444 56 434 56 412L56 250C56 230 66 222 88 222Z', hide.light, 6, '14 15');
    const tab = 'M500 268C500 262 494 258 486 258L386 258C346 258 322 288 322 320C322 352 346 382 386 382L486 382C494 382 500 378 500 372Z';
    a.clip(front, () => a.flat(put(tab, -3, 12), hide.shade, 0.5));
    mass(a, tab, { light: '#C37F51', base: '#965536', deep: '#6E3A2B', shade: hide.shade }, 9);
    mass(a, ellipse(382, 320, 27, 27), GOLD, 5);
    a.shine(373, 310, 9, 5, -30, 0.95);
  }),

  object('water-bottle', (a) => {
    const { coral } = RAMPS;
    const wall: Ramp = { light: '#F2FAFF', base: '#CBE5FF', deep: '#8FBEEE', shade: '#7BA9D9' };
    // A loop to carry it, and a straw that folds out.
    a.tube('M186 152C108 146 102 52 170 48C212 46 226 80 222 112', 28, coral);
    mass(a, limb([[272, 122, 19], [272, 76, 19], [286, 52, 18], [320, 38, 15]]), { ...WHITE, base: '#E4EDFF', deep: '#A9BEEC' }, 6);
    mass(a, 'M184 138C184 104 202 90 234 90L302 90C334 90 352 104 352 138Z', coral, 9);
    const body = 'M134 226C134 194 154 178 188 178L348 178C382 178 402 194 402 226L392 444C390 474 372 490 342 490L194 490C164 490 146 474 144 444Z';
    mass(a, body, wall, 14, () => {
      const inner = 'M154 230C154 208 166 196 194 196L342 196C370 196 382 208 382 230L373 440C372 461 360 472 336 472L200 472C176 472 164 461 163 440Z';
      a.clip(inner, () => {
        a.clip('M120 246H420V490H120Z', () => {
          a.flat(inner, a.linear([[0, '#74C7FF'], [0.55, TIDE.base], [1, TIDE.deep]]));
          dusk(a, inner, 14, TIDE.shade, 0.22);
        });
        a.dot(268, 248, 130, 14, '#D3EFFF');
        for (const [x, y, r] of [[192, 424, 9], [200, 340, 6], [352, 304, 7], [338, 278, 5], [350, 432, 6]]) a.dot(x, y, r, r, '#C9EBFF', 0.85);
      });
    });
    const drop = 'M270 286C302 324 322 350 322 380C322 412 299 432 270 432C241 432 218 412 218 380C218 350 238 324 270 286Z';
    a.flat(move(drop, 4, 8), TIDE.shade, 0.35);
    mass(a, drop, WHITE, 8);
    a.line('M241 376C241 396 250 407 264 410', '#8FCBFF', 9, 0.9);
    mass(a, roundRect(136, 128, 264, 66, 26), coral, 11, () => a.line([176, 206, 236, 266, 296, 326, 356].map((x) => `M${x} 154L${x} 176`).join(''), coral.deep, 9, 0.6));
    a.line('M160 144L200 144', '#FFFFFF', 9, 0.7);
    a.line('M163 234L169 360M170 388L170 389', '#FFFFFF', 11, 0.8);
  }),
];
