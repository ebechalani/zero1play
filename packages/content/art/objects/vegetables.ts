/**
 * Vegetables. One picture is one thing, so that they can also be counted.
 */
import { object } from '../define.ts';
import { glow, loft, put, rad, round, skin, type Point, type Station } from './fruits.ts';
import { ellipse, mix, polygon, RAMPS, type Art, type Paint, type Ramp } from '../../../art/src/kit.ts';

/** A thick stalk with a freshly cut end at its last station. */
function stalk(a: Art, spine: Station[], paint: Ramp, cut: string) {
  const [x, y, half] = spine[spine.length - 1];
  const [px, py] = spine[spine.length - 2];
  a.solid(loft(spine), paint, { shade: 0.1 });
  a.dot(x, y, half * 0.98, half * 0.46, cut, 1, (Math.atan2(y - py, x - px) * 180) / Math.PI + 90);
}

/** A cluster of small bumps around a circle, like one floret. */
function puff(cx: number, cy: number, r: number, bumps: number, phase = 0): string {
  const at = (i: number) => {
    const t = rad(phase + (i * 360) / bumps);
    return `${Math.round(cx + Math.cos(t) * r * 0.9)} ${Math.round(cy + Math.sin(t) * r * 0.9)}`;
  };
  const size = Math.round(r * 0.9 * Math.sin(Math.PI / bumps) * 1.08);
  let d = `M${at(0)}`;
  for (let i = 1; i <= bumps; i++) d += `A${size} ${size} 0 0 1 ${at(i % bumps)}`;
  return `${d}Z`;
}

export default [
  object('carrot', (a) => {
    const { orange, leaf: green, forest } = RAMPS;
    const [x0, y0] = [300, 206];
    // The greens are scalloped plumes on stems.
    const plume = (angle: number, length: number, wide: number, paint: Paint, rib: string) => {
      const at = (along: number, side: number) => put(`M${round(along)} ${round(side)}`, x0, y0, angle).slice(1);
      const middle = length * 0.66;
      const count = 13;
      const edge = Array.from({ length: count }, (_, i) => {
        const t = (i / count) * Math.PI * 2;
        return [middle + Math.cos(t) * length * 0.32, Math.sin(t) * wide * (1 - 0.18 * Math.cos(t))] as Point;
      });
      let d = `M${at(...edge[0])}`;
      edge.forEach(([x, y], i) => {
        const [nx, ny] = edge[(i + 1) % count];
        const size = round(Math.hypot(nx - x, ny - y) * 0.54);
        d += `A${size} ${size} 0 0 1 ${at(nx, ny)}`;
      });
      a.tube(put(`M0 0L${length * 0.5} 0`, x0, y0, angle), 13, paint, { gloss: false });
      const vein = (from: number, to: number, side: number) => `M${at(length * from, 0)}L${at(length * to, wide * side)}`;
      const veins = [vein(0.3, 0.82, 0), vein(0.5, 0.6, -0.6), vein(0.5, 0.6, 0.6), vein(0.68, 0.77, -0.5), vein(0.68, 0.77, 0.5)];
      a.solid(`${d}Z`, paint, { shade: 0.08, inside: () => a.line(veins.join(''), rib, 6, 0.6) });
    };
    plume(-74, 168, 36, 'forest', forest.deep);
    plume(-14, 168, 36, 'forest', forest.deep);
    plume(-98, 154, 35, 'leaf', green.deep);
    plume(10, 154, 35, 'leaf', green.deep);
    plume(-44, 196, 46, 'leaf', green.deep);
    // The root lies along its own axis, from the crown (0 0) to the tip.
    const root = (d: string) => put(d, x0 + 2, y0 - 6, 132);
    a.solid(root('M0 -30C8 -66 38 -88 84 -86C164 -82 262 -46 344 -11C357 -6 357 6 344 11C262 46 164 82 84 86C38 88 8 66 0 30C-7 14 -7 -14 0 -30Z'), 'orange', {
      shade: 0.05,
      inside: () => {
        a.dot(x0 + 4, y0 - 4, 60, 34, glow(a, orange.deep, 0.9), 1, 42);
        a.line(root('M100 96Q112 66 112 42M194 84Q206 54 205 28M282 52Q291 32 290 14M58 -98Q74 -74 76 -50M146 -92Q162 -62 163 -32M236 -70Q250 -44 250 -18'), orange.deep, 6.5, 0.7);
      },
    });
    a.shine(208, 238, 13, 42, 42, 0.6);
  }),

  object('tomato', (a) => {
    const { red } = RAMPS;
    a.solid('M256 156C300 120 384 116 428 172C476 236 464 348 406 412C364 456 308 470 256 470C204 470 148 456 106 412C48 348 36 236 84 172C128 116 212 120 256 156Z', 'red', {
      shade: 0.085,
      inside: () => {
        a.dot(256, 156, 150, 70, glow(a, red.deep, 0.95));
        for (const side of [-1, 1]) a.dot(256 + side * 84, 200, 28, 130, glow(a, red.deep, 0.36), 1, -side * 24);
      },
    });
    for (const [angle, length] of [[-24, 116], [-156, 116], [18, 132], [162, 132], [58, 116], [122, 116], [90, 92]] as const)
      a.solid(put('M0 -7C24 -22 60 -24 100 0C64 6 28 16 0 9Z', 256, 156, angle, length / 100, angle > 90 || angle < -90 ? -1 : 1), 'leaf', { shade: 0.1 });
    a.tube('M256 154C254 122 260 92 284 66', 24, 'leaf');
    a.shine(134, 240, 24, 46, 26, 0.75);
    a.shine(116, 310, 9, 15, 16, 0.55);
  }),

  object('corn', (a) => {
    const [cx, cy, rx, ry] = [256, 228, 96, 200];
    const half = (y: number) => rx * Math.max(0, 1 - Math.abs((y - cy) / ry) ** 2.3) ** (1 / 2.3);
    const on = (turn: number, y: number): Point => [cx + half(y) * Math.sin(rad(Math.max(-90, Math.min(90, turn)))), y + 8 * Math.cos(rad(turn)) - 4];
    a.solid('M234 420C234 440 234 462 236 476C246 488 266 488 276 476C278 462 278 440 278 420Z', 'leaf', { shade: 0.1 });
    a.solid('M262 448C366 426 428 332 436 170C386 224 334 270 302 334Z', 'forest', { shade: 0.06 });
    a.solid('M250 448C146 426 84 332 76 170C126 224 178 270 210 334Z', 'leaf', { shade: 0.06 });
    a.solid(ellipse(cx, cy, rx, ry), { light: '#F9A62B', base: '#EE8A1B', deep: '#C9620F', shade: '#8E3F12' }, {
      inside: () => {
        const kernels: { d: string; lit: number }[] = [];
        const lights: string[] = [];
        for (let row = -6; row <= 6; row++)
          for (let column = -2; column <= 2; column++) {
            const tip = row === -6;
            if (tip && Math.abs(column) > 1) continue;
            const y = cy + row * 31 + (tip ? 5 : 0);
            const turn = column * (tip ? 52 : 33);
            const wide = tip ? 23 : 14.5;
            const lit = 0.55 - 0.42 * Math.sin(rad(turn)) - 0.2 * ((y - cy) / ry);
            kernels.push({ d: polygon([on(turn - wide, y - 13), on(turn + wide, y - 13), on(turn + wide, y + 13), on(turn - wide, y + 13)], 0.42), lit });
            const [x, middle] = on(turn, y);
            const flat = Math.cos(rad(turn)) * (half(y) / rx);
            if (column < 2) lights.push(`M${round(x - 11 * flat)} ${round(middle - 5)}l${round(6 * flat)} -1`);
          }
        skin(a, kernels);
        a.line(lights.join(''), '#FFFFFF', 5.5, 0.6);
      },
    });
    a.solid('M256 464C192 446 172 384 180 300C214 332 240 376 256 414C272 376 298 332 332 300C340 384 320 446 256 464Z', 'leaf', { shade: 0.06 });
  }),

  object('broccoli', (a) => {
    const trunk: Ramp = { light: '#EDF8C4', base: '#C5E383', deep: '#8BC05A', shade: '#5A9449' };
    const { forest, leaf: green } = RAMPS;
    const front: Ramp = { light: green.light, base: mix(green.base, forest.base, 0.35), deep: forest.deep, shade: forest.shade };
    const back: Ramp = { light: green.base, base: forest.base, deep: forest.deep, shade: forest.shade };
    for (const [x, y, r, bumps] of [[176, 126, 62, 9], [336, 126, 62, 9], [98, 214, 58, 9], [414, 214, 58, 9]] as const) a.solid(puff(x, y, r, bumps), back, { shade: 0.1 });
    // Dark depth behind the branches, so that no gap shows between them.
    a.flat(ellipse(256, 270, 144, 70), forest.shade);
    a.solid('M192 470C204 420 200 372 116 286L176 262C206 302 224 326 234 334L230 262L282 262L278 334C288 326 306 302 336 262L396 286C312 372 308 420 320 470C304 486 208 486 192 470Z', trunk, {
      shade: 0.06,
      inside: () => {
        a.dot(256, 286, 160, 60, glow(a, forest.deep, 0.95));
        a.line('M234 336C240 352 242 372 240 396M278 336C274 346 272 356 272 368', trunk.deep, 6, 0.8);
      },
    });
    for (const [x, y, r, bumps] of [[256, 116, 76, 10], [184, 190, 76, 10], [328, 190, 76, 10], [132, 262, 60, 9], [380, 262, 60, 9], [256, 250, 74, 10]] as const) {
      a.solid(puff(x, y, r, bumps, 12), front, { shade: 0.1 });
      const spot = (dx: number, dy: number) => `M${round(x + dx * r)} ${round(y + dy * r)}h.1`;
      a.line([[-0.42, -0.36], [-0.12, -0.56], [-0.08, -0.16], [0.26, -0.34], [-0.5, 0.06]].map(([dx, dy]) => spot(dx, dy)).join(''), green.light, 8, 0.5);
      a.line([[0.06, 0.26], [0.44, 0.04], [-0.26, 0.42], [0.34, 0.46]].map(([dx, dy]) => spot(dx, dy)).join(''), forest.deep, 8, 0.28);
    }
  }),

  object('eggplant', (a) => {
    const paint: Ramp = { light: '#B79AF5', base: '#6F42C9', deep: '#47249E', shade: '#2F1670' };
    // Drawn along its own axis, from the stalk (0 0) to the round end.
    const at = (d: string) => put(d, 356, 106, 124.5);
    a.solid(at('M-10 -14C-10 -44 10 -58 40 -66C110 -84 170 -118 270 -122C350 -125 412 -72 412 2C412 74 350 126 270 124C180 122 120 66 40 36C10 26 -10 16 -10 -14Z'), paint, {
      shade: 0.06,
      inside: () => a.dot(312, 180, 104, 76, glow(a, paint.shade, 0.75), 1, -55),
    });
    a.shine(222, 250, 19, 64, 36, 0.6);
    a.shine(158, 334, 9, 18, 28, 0.45);
    // The stalk grows out of the green cap, and the cap hugs the shoulders of the fruit.
    stalk(a, [[352, 122, 34], [362, 104, 23], [377, 84, 18], [396, 65, 17], [415, 50, 19]], RAMPS.leaf, '#D8F0A2');
    a.solid(at('M-24 -14C-24 18 2 40 38 45C82 60 112 74 148 86C126 66 104 48 86 30C114 28 146 16 178 2C146 -8 114 -20 88 -38C118 -48 150 -66 178 -94C132 -98 84 -88 40 -76C2 -68 -24 -50 -24 -14Z'), 'leaf', { shade: 0.055 });
  }),

  object('pepper', (a) => {
    const { forest } = RAMPS;
    const side = (flip: number) => `M${256 - 68 * flip} 136C${256 - 146 * flip} 124 ${256 - 196 * flip} 190 ${256 - 184 * flip} 284C${256 - 174 * flip} 366 ${256 - 144 * flip} 456 ${256 - 80 * flip} 460C${256 - 16 * flip} 462 ${256 + 6 * flip} 380 ${256 + 6 * flip} 290C${256 + 6 * flip} 200 ${256 - 6 * flip} 146 ${256 - 68 * flip} 136Z`;
    a.solid(side(-1), 'leaf', { shade: 0.1 });
    a.solid(side(1), 'leaf', { shade: 0.1 });
    a.solid('M256 172C316 152 352 212 348 302C344 392 314 476 256 476C198 476 168 392 164 302C160 212 196 152 256 172Z', 'leaf', { shade: 0.1, inside: () => a.dot(256, 172, 92, 44, glow(a, forest.deep, 0.8)) });
    a.shine(112, 236, 17, 44, 12, 0.6);
    a.shine(212, 268, 14, 40, 10, 0.5);
    stalk(a, [[256, 190, 40], [257, 172, 29], [260, 144, 20], [268, 114, 18], [282, 86, 19], [300, 62, 22]], forest, '#A9DDA0');
  }),
];
