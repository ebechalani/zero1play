/**
 * Fruits. One picture is one thing, so that they can also be counted.
 * The path helpers at the top are shared with the vegetables and the food.
 */
import { object } from '../define.ts';
import { blob, mix, polygon, RAMPS, type Art, type Paint, type Ramp } from '../../../art/src/kit.ts';

export type Point = [x: number, y: number];
export type Station = [x: number, y: number, half: number];

export const round = (value: number) => Math.round(value * 10) / 10;
export const rad = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * Places a path made of absolute M, L, C, Q and Z commands. The points themselves move,
 * so the light still falls from the upper left, which a rotated group would not do.
 */
export function put(d: string, x: number, y: number, angle = 0, scale = 1, flip = 1): string {
  const cos = Math.cos(rad(angle)) * scale;
  const sin = Math.sin(rad(angle)) * scale;
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px, py) => `${round(x + px * cos - py * flip * sin)} ${round(y + px * sin + py * flip * cos)}`);
}

/** The outline around a curved spine. `from` and `to` are shares of the half width, so -1 to 1 is the whole body. */
export function loft(spine: Station[], from = -1, to = 1): string {
  const side = (share: number) =>
    spine.map(([x, y, half], i): Point => {
      const [ax, ay] = spine[Math.max(0, i - 1)];
      const [bx, by] = spine[Math.min(spine.length - 1, i + 1)];
      const length = Math.hypot(bx - ax, by - ay);
      return [x - ((by - ay) / length) * half * share, y + ((bx - ax) / length) * half * share];
    });
  return blob([...side(from), ...side(to).reverse()], 1);
}

/** Soft light or shade without a hard edge. */
export const glow = (a: Art, color: string, opacity: number) => a.radial([[0, color, opacity], [0.5, color, opacity * 0.55], [1, color, 0]]);

/**
 * Golden skin made of many small pieces, such as the eyes of a pineapple or the kernels of corn.
 * Every piece says how much light it catches, from 0 (shade) to 1 (sun).
 */
export function skin(a: Art, pieces: { d: string; lit: number }[]) {
  const { base, deep } = RAMPS.yellow;
  const tones = new Map<string, string>();
  for (const { d, lit } of pieces) {
    const step = Math.round(lit * 10) / 10;
    const color = step > 0.5 ? mix(base, '#FFE68F', Math.min(1, (step - 0.5) * 1.8)) : mix(deep, base, Math.max(0, step * 2));
    tones.set(color, (tones.get(color) ?? '') + put(d, 0, 0));
  }
  for (const [color, d] of tones) a.flat(d, color);
}

/** A leaf that grows from (x, y): a folded blade with a midrib and side veins. */
function leaf(a: Art, x: number, y: number, length: number, angle: number, options: { width?: number; flip?: number; paint?: Ramp } = {}) {
  const { width = 1, flip = 1, paint = RAMPS.leaf } = options;
  const at = (d: string) => put(d, x, y, angle, length / 100, flip);
  const w = (v: number) => round(v * width);
  const rib = `M0 0C30 ${w(-9)} 66 ${w(-10)} 100 0`;
  a.solid(at(`M0 0C8 ${w(-34)} 54 ${w(-50)} 100 0C74 ${w(30)} 22 ${w(30)} 0 0Z`), paint, {
    shade: 0.09,
    inside: () => {
      a.flat(at(`${rib}C74 ${w(30)} 22 ${w(30)} 0 0Z`), paint.deep, 0.28);
      const veins = [0.26, 0.46, 0.66].map((t) => {
        const [vx, vy] = [round(100 * t), w(-28 * t * (1 - t))];
        return `M${vx} ${vy}Q${vx + 8} ${w(-16)} ${vx + 17} ${w(-26 + 10 * t)}M${vx} ${vy}Q${vx + 9} ${w(4)} ${vx + 16} ${w(14)}`;
      });
      a.line(at(veins.join('')), paint.deep, length * 0.018, 0.4);
      a.line(at(rib), paint.deep, length * 0.034, 0.75);
    },
  });
}

/** Small pits spread evenly over the front of a round fruit, flatter towards its edge. `shine` is the spot [x, y, radius] kept free for the highlight. */
function pores(a: Art, [cx, cy, rx, ry]: number[], count: number, size: number, color: string, shine: [number, number, number]) {
  for (let i = 1; i < count; i++) {
    const reach = Math.sqrt(i / count) * 0.95;
    const t = i * 2.39996;
    const [x, y] = [cx + Math.cos(t) * reach * rx, cy + Math.sin(t) * reach * ry];
    if (Math.hypot(x - shine[0], y - shine[1]) < shine[2]) continue;
    a.dot(x, y, size * (0.5 + 0.5 * Math.sqrt(1 - reach * reach)), size, color, 0.34, (t * 180) / Math.PI);
  }
}

export default [
  object('apple', (a) => {
    const { red } = RAMPS;
    a.solid('M256 170C300 128 398 126 434 200C474 288 418 440 338 470C306 482 282 466 256 466C230 466 206 482 174 470C94 440 38 288 78 200C114 126 212 128 256 170Z', 'red', {
      shade: 0.08,
      inside: () => {
        a.dot(256, 160, 118, 52, glow(a, red.deep, 0.9));
        a.dot(256, 164, 62, 25, red.deep, 0.75);
        a.dot(250, 172, 34, 13, red.shade, 0.55);
      },
    });
    a.tube('M254 176C250 136 260 98 288 62', 22, 'bark');
    leaf(a, 266, 122, 148, -16);
    a.shine(144, 236, 25, 48, 24, 0.75);
    a.shine(128, 308, 9, 16, 18, 0.55);
  }),

  object('banana', (a) => {
    const paint: Ramp = { light: '#FFEFA0', base: '#FFCB2B', deep: '#F2951C', shade: '#C9620F' };
    const along = (turn: number, half: number): Station => [78 + 340 * Math.cos(rad(turn)), 86 + 340 * Math.sin(rad(turn)), half];
    const spine = ([[-7, 18], [-2, 16], [4, 17], [10, 25], [17, 43], [25, 59], [34, 69], [44, 73], [54, 72], [64, 66], [74, 56], [83, 43], [90, 29], [94, 18]] as const).map(([turn, half]) => along(turn, half));
    // The dry flower end, then the fruit, then the cut stalk.
    a.solid(loft([along(92, 16), along(95, 14), along(97.5, 12)]), 'bark', { shade: 0.1 });
    a.solid(loft(spine), paint, {
      shade: 0.03,
      inside: () => {
        a.flat(loft(spine, -1.2, -0.28), paint.deep, 0.34);
        a.flat(loft(spine, 0.4, 1.2), '#FFF6C4', 0.6);
        a.flat(loft(spine, -1.2, 1.2), a.linear([[0, '#8DBB35', 0.8], [0.14, '#A3C63A', 0.55], [0.36, '#D9D23A', 0]], 84));
        for (const [turn, share, size] of [[30, -0.02, 9], [36, 0.12, 5], [58, -0.06, 8], [63, 0.1, 5], [70, 0.02, 6]] as const) {
          const [x, y, half] = along(turn, 68);
          a.dot(x + Math.cos(rad(turn)) * half * -share, y + Math.sin(rad(turn)) * half * -share, 3, size, RAMPS.bark.base, 0.6, turn);
        }
      },
    });
    const [topX, topY] = along(-8, 0);
    a.solid(put('M-20 -6C-20 -12 -16 -14 -12 -14L12 -14C16 -14 20 -12 20 -6L18 6C17 10 15 11 11 11L-11 11C-15 11 -17 10 -18 6Z', topX, topY, -8), 'bark', { shade: 0.12, inside: () => a.dot(topX - 2, topY - 11, 20, 6, RAMPS.bark.light, 0.75, -8) });
  }),

  object('orange', (a) => {
    const { orange } = RAMPS;
    a.ball(256, 286, 194, 190, 'orange', {
      gloss: false,
      inside: () => {
        pores(a, [256, 286, 194, 190], 46, 4.6, orange.deep, [143, 222, 70]);
        a.dot(258, 126, 96, 42, glow(a, orange.deep, 1));
      },
    });
    leaf(a, 268, 116, 156, -18);
    // The little star that is left where the fruit hung on the tree.
    const star = Array.from({ length: 10 }, (_, i): Point => {
      const [t, reach] = [rad(i * 36 + 94), i % 2 ? 0.5 : 1];
      return [255 + Math.cos(t) * 42 * reach, 128 + Math.sin(t) * 24 * reach];
    });
    a.solid(polygon(star, 0.36), 'leaf', { shade: 0.12 });
    a.solid(loft([[256, 128, 9], [257, 116, 8], [260, 104, 9]]), RAMPS.leaf, { shade: 0.14 });
    a.dot(260, 103, 9, 4.5, '#D8F0A2', 1, 14);
    a.shine(150, 206, 25, 46, 34, 0.7);
    a.shine(120, 272, 8, 15, 18, 0.5);
  }),

  object('strawberry', (a) => {
    const { red } = RAMPS;
    a.solid('M256 122C330 96 428 128 432 218C436 322 334 440 286 474C268 486 244 486 226 474C178 440 76 322 80 218C84 128 182 96 256 122Z', 'red', {
      shade: 0.085,
      inside: () => a.dot(256, 130, 190, 74, glow(a, red.deep, 0.85)),
    });
    const rows: [number, number, number[]][] = [
      [206, 172, [-31, 31, 62]],
      [256, 164, [-46, -15, 15, 46]],
      [306, 142, [-58, -29, 0, 29, 58]],
      [354, 110, [-40, 0, 40]],
      [400, 74, [-26, 26]],
      [440, 40, [0]],
    ];
    for (const [y, half, turns] of rows)
      for (const turn of turns) {
        const x = 256 + half * Math.sin(rad(turn));
        const w = 7.5 * Math.cos(rad(turn)) + 1.5;
        a.dot(x + 2, y + 3, w + 2.5, 13, red.deep, 0.6, -turn * 0.25);
        a.dot(x, y, w, 10.5, '#FFE08A', 1, -turn * 0.25);
      }
    a.tube('M256 118C254 92 262 66 284 44', 17, 'leaf');
    for (const [angle, length] of [[-28, 104], [-152, 104], [14, 150], [166, 150], [52, 118], [128, 118], [90, 104]] as const)
      a.solid(put('M0 0C14 -26 58 -28 100 0C58 24 14 24 0 0Z', 256, 122, angle, length / 100), 'leaf', { shade: 0.1 });
    a.shine(116, 214, 14, 30, 18, 0.7);
  }),

  object('grapes', (a) => {
    const back: Ramp = { light: '#8B5CF6', base: '#6938D9', deep: '#47249E', shade: '#33187A' };
    const { leaf: green } = RAMPS;
    a.tube('M256 160C252 118 260 84 280 48', 22, 'bark');
    a.line('M258 100C232 60 176 66 180 96C184 118 212 110 206 92', green.deep, 8);
    for (const [x, y] of [[104, 236], [410, 238], [178, 172], [334, 172], [136, 310], [378, 310], [186, 380], [326, 380], [292, 434]] as const) a.ball(x, y, 47, 47, back, { shade: 0.1, gloss: x < 178 });
    for (const [x, y] of [[138, 182], [374, 182], [216, 186], [298, 186], [176, 254], [340, 254], [258, 258], [216, 328], [300, 328], [256, 390], [250, 440]] as const) a.ball(x, y, 49, 49, 'purple', { shade: 0.1, gloss: y > 200 || x < 250 });
    // A vine leaf with five lobes.
    const at = (d: string) => put(d, 288, 104, 20, 1.22);
    const edge: Point[] = [[-16, -14], [-18, -40], [-2, -62], [14, -52], [22, -38], [34, -60], [60, -76], [70, -54], [62, -30], [84, -34], [100, -18]];
    a.solid(at(blob([[8, 0], ...edge, [116, 0], ...edge.map(([x, y]): Point => [x, -y]).reverse()], 0.75)), 'leaf', {
      shade: 0.07,
      inside: () => {
        a.line(at('M8 0L98 0M8 0L50 -60M8 0L50 60M8 0L-2 -48M8 0L-2 48M46 0L72 -20M46 0L72 20M27 -27L44 -30M27 27L44 30'), green.deep, 4.6, 0.6);
      },
    });
  }),

  object('watermelon', (a) => {
    const { forest, leaf: green, red, coral } = RAMPS;
    const at = (d: string) => put(d, 251, 190, -12);
    const half = (r: number) => `M${-r} 0C${-r} ${round(r * 0.5523)} ${round(-r * 0.5523)} ${r} 0 ${r}C${round(r * 0.5523)} ${r} ${r} ${round(r * 0.5523)} ${r} 0Z`;
    const outline = 'M-186 -38L218 -38Q229 -38 228.5 -27C227.5 0 221 22 211.4 44.1L195.4 82.1C162.3 160.8 85.4 212 0 212C-117 212 -212 117 -212 8Q-212 -2 -208.5 -9.5L-199 -31Q-196 -38 -186 -38Z';
    a.solid(at(outline), 'forest', {
      shade: 0,
      inside: () => {
        a.flat(at(outline), forest.deep);
        a.flat(at(half(212)), green.deep);
        a.flat(at(half(200)), green.base);
        a.flat(at(half(190)), '#F2FBD0');
        a.flat(at(half(180)), '#FFD9C8');
        a.solid(at(half(170)), 'red', { shade: 0 });
        // The cut on top faces the sun.
        a.flat(at('M-230 0L-214 -40L240 -40L240 0Z'), green.base);
        a.flat(at('M-190 0L-174 -40L206 -40L190 0Z'), '#F7FFDF');
        a.flat(at('M-172 0L-156 -40L188 -40L172 0Z'), mix(coral.base, coral.light, 0.25));
        a.line(at('M-212 0L212 0'), '#FFFFFF', 4, 0.35);
        a.line(at('M-196 60C-184 98 -161 131 -130 159M-114 171L-108 175'), '#FFFFFF', 6, 0.6);
        const seed = 'M0 -14C7 -5 9 1 9 6C9 12 5 15 0 15C-5 15 -9 12 -9 6C-9 1 -7 -5 0 -14Z';
        for (const [r, turn] of [[126, 20], [132, 44], [126, 67], [134, 90], [126, 113], [132, 136], [126, 160], [66, 42], [74, 90], [66, 138]] as const) {
          const [x, y] = [r * Math.cos(rad(turn)), r * Math.sin(rad(turn))];
          a.flat(at(put(seed, x + 2, y + 4, turn - 90, 1.15)), red.deep, 0.7);
          a.flat(at(put(seed, x, y, turn - 90)), '#2B1E4A');
          a.line(at(put('M-3.5 2L-3 6', x, y, turn - 90)), '#FFFFFF', 3.4, 0.55);
        }
      },
    });
  }),

  object('pear', (a) => {
    const { lime } = RAMPS;
    a.tube('M254 112C250 84 258 58 280 38', 19, 'bark');
    a.solid('M256 88C302 88 324 128 328 170C334 226 412 256 418 350C422 438 348 482 256 482C164 482 90 438 94 350C100 256 178 226 184 170C188 128 210 88 256 88Z', 'lime', {
      shade: 0.058,
      inside: () => {
        a.dot(300, 104, 60, 44, glow(a, lime.shade, 0.5));
        for (const [x, y, r] of [[282, 262, 4], [316, 316, 4.5], [250, 330, 4], [352, 372, 4.5], [288, 388, 4], [222, 410, 4.5], [330, 432, 4], [184, 370, 3.5], [262, 206, 3.5], [226, 280, 3.5]] as const) a.dot(x, y, r, r, lime.deep, 0.55);
      },
    });
    leaf(a, 262, 84, 144, -2);
    a.shine(152, 338, 24, 48, 20, 0.7);
    a.shine(216, 158, 10, 24, 14, 0.5);
  }),

  object('lemon', (a) => {
    const paint: Ramp = { light: '#FFF9B0', base: '#FFE03B', deep: '#F5B11F', shade: '#C9820F' };
    const at = (d: string) => put(d, 256, 280, -24);
    a.solid(at('M-232 4C-233 -14 -214 -22 -200 -28C-176 -40 -168 -62 -146 -88C-112 -128 -58 -148 4 -148C108 -148 156 -84 186 -42C194 -30 214 -26 216 -4C218 18 198 26 190 38C160 84 108 152 4 152C-58 152 -112 134 -146 94C-168 68 -178 48 -200 38C-214 32 -231 24 -232 4Z'), paint, {
      shade: 0.075,
      inside: () => {
        pores(a, [262, 280, 180, 148], 32, 4, paint.deep, [182, 212, 54]);
        const [x, y] = [256 - 176 * Math.cos(rad(24)), 280 + 176 * Math.sin(rad(24))];
        a.dot(x, y, 34, 74, glow(a, paint.deep, 0.55), 1, -24);
      },
    });
    leaf(a, 452, 190, 150, -138);
    a.shine(182, 212, 22, 46, 48, 0.7);
  }),

  object('cherry', (a) => {
    const paint: Ramp = { light: '#FF8F95', base: '#DB2443', deep: '#A51440', shade: '#700F3C' };
    a.solid('M256 232C292 200 398 210 402 322C404 416 334 480 256 480C178 480 108 416 110 322C114 210 220 200 256 232Z', paint, {
      shade: 0.09,
      inside: () => {
        a.dot(256, 224, 90, 40, glow(a, paint.shade, 0.8));
      },
    });
    a.tube('M256 240C256 176 284 114 342 62', 14, 'leaf');
    leaf(a, 338, 68, 170, 168, { flip: -1 });
    a.shine(166, 300, 22, 42, 26, 0.75);
    a.shine(150, 362, 8, 14, 14, 0.5);
  }),

  object('pineapple', (a) => {
    const { forest, leaf: green } = RAMPS;
    const [cx, cy, rx, ry] = [256, 342, 134, 138];
    const half = (y: number) => rx * Math.max(0, 1 - Math.abs((y - cy) / ry) ** 2.6) ** (1 / 2.6);
    const on = (turn: number, y: number): Point => [cx + half(y) * Math.sin(rad(Math.max(-90, Math.min(90, turn)))), y + 12 * Math.cos(rad(turn)) - 6];
    const outline = blob(
      Array.from({ length: 16 }, (_, i): Point => {
        const t = (i / 16) * Math.PI * 2;
        return [cx + rx * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.77, cy + ry * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.77];
      }),
      1,
    );
    const blade = (angle: number, length: number, paint: Paint, wide = 1) =>
      a.solid(put(`M0 ${-13 * wide}C34 ${-26 * wide} 70 ${-20 * wide} 100 0C66 ${4 * wide} 34 ${15 * wide} 0 ${13 * wide}Z`, 256, 226, angle, length / 100, angle < -90 ? -1 : 1), paint, { shade: 0.1 });
    for (const [angle, length] of [[-134, 146], [-46, 146], [-112, 176], [-68, 176], [-90, 190]] as const) blade(angle, length, forest);
    for (const [angle, length] of [[-150, 116], [-30, 116], [-124, 134], [-56, 134], [-101, 150], [-79, 150]] as const) blade(angle, length, green);
    a.solid(outline, { light: '#F9A62B', base: '#EE8A1B', deep: '#C9620F', shade: '#8E3F12' }, {
      shade: 0.06,
      inside: () => {
        const pieces: { d: string; lit: number }[] = [];
        const eyes: string[] = [];
        const lights: string[] = [];
        for (let row = -4; row <= 4; row++)
          for (let column = -3; column <= 3; column++) {
            const turn = (column + (row % 2 ? 0.5 : 0)) * 30;
            const y = cy + row * 32;
            if (Math.abs(turn) > 84) continue;
            const lit = 0.52 - 0.42 * Math.sin(rad(turn)) - 0.34 * ((y - cy) / ry);
            pieces.push({ d: polygon([on(turn - 13.4, y), on(turn, y - 28.5), on(turn + 13.4, y), on(turn, y + 28.5)], 0.16), lit });
            const [x, middle] = on(turn, y);
            const flat = Math.cos(rad(turn));
            if (Math.abs(turn) < 70 && Math.abs(row) < 4) eyes.push(`M${round(x)} ${round(middle + 1)}l${round(1 * flat)} 8`);
            if (lit > 0.4 && Math.abs(turn) < 70 && Math.abs(row) < 4) lights.push(`M${round(x - 9 * flat)} ${round(middle - 7)}l${round(6 * flat)} -6`);
          }
        skin(a, pieces);
        a.line(eyes.join(''), '#A8531A', 6.5, 0.75);
        a.line(lights.join(''), '#FFFFFF', 5, 0.6);
      },
    });
    a.dot(256, 226, 26, 11, green.deep);
    for (const [angle, length] of [[-164, 84], [-16, 84], [-138, 96], [-42, 96], [-112, 104], [-68, 104], [-90, 96]] as const) blade(angle, length, { ...green, base: mix(green.base, green.light, 0.35) }, 0.9);
  }),
];
