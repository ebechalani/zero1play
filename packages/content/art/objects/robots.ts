/**
 * A robot and the parts that robots are made of. One picture is one thing, so that they can also be counted.
 */
import { object } from '../define.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { bars, facet, mass } from './nature.ts';
import { box, carve, disc, NIGHT, rect, sides, space, STEEL, warp } from './computers.ts';
import { INK, mix, RAMPS, roundRect, type Art, type Ramp } from '../../../art/src/kit.ts';

const K = 0.5523;

/** A round bar along the x axis. `k` says how round its ends look: 0 is a pure side view, 1 is seen from the front. */
function rod(x0: number, x1: number, r0: number, r1 = r0, k = 0.3): string {
  const [b0, b1] = [r0 * k, r1 * k];
  return `M${x0} ${-r0}L${x1} ${-r1}C${x1 + b1 * K} ${-r1} ${x1 + b1} ${-r1 * K} ${x1 + b1} 0C${x1 + b1} ${r1 * K} ${x1 + b1 * K} ${r1} ${x1} ${r1}L${x0} ${r0}C${x0 - b0 * K} ${r0} ${x0 - b0} ${r0 * K} ${x0 - b0} 0C${x0 - b0} ${-r0 * K} ${x0 - b0 * K} ${-r0} ${x0} ${-r0}Z`;
}

/** A band around a round bar whose end at the right looks at us: both edges bend away from that end. */
function hoop(x0: number, x1: number, r: number, k: number): string {
  const b = r * k;
  return `M${x0} ${-r}C${x0 - b * K} ${-r} ${x0 - b} ${-r * K} ${x0 - b} 0C${x0 - b} ${r * K} ${x0 - b * K} ${r} ${x0} ${r}L${x1} ${r}C${x1 - b * K} ${r} ${x1 - b} ${r * K} ${x1 - b} 0C${x1 - b} ${-r * K} ${x1 - b * K} ${-r} ${x1} ${-r}Z`;
}

/** Light that runs around a round bar. (x, y) lies on its axis, `to` points across the axis to the side of the sun. */
function around(a: Art, paint: Ramp, [x, y]: Point, to: Point, r: number): string {
  const { light, base, deep } = paint;
  const stops: [number, string][] = [[0, mix(base, light, 0.3)], [0.2, mix(base, light, 0.8)], [0.46, base], [0.7, mix(base, deep, 0.5)], [0.9, deep], [1, mix(deep, base, 0.4)]];
  const size = r / Math.hypot(...to);
  const id = a.def(
    (key) =>
      `<linearGradient id="${key}" gradientUnits="userSpaceOnUse" x1="${round(x + to[0] * size)}" y1="${round(y + to[1] * size)}" x2="${round(x - to[0] * size)}" y2="${round(y - to[1] * size)}">${stops.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join('')}</linearGradient>`,
  );
  return `url(#${id})`;
}

/** A toothed wheel. */
function cog(cx: number, cy: number, r: number, root: number, teeth: number, turn = 0, shape: [number, number] = [0.31, 0.2], cut: [number, number] = [12, 16]): string {
  const corners: [number, number, number][] = [];
  for (let i = 0; i < teeth; i++)
    for (const [at, radius, soft] of [[-shape[0], root, cut[0]], [-shape[1], r, cut[1]], [shape[1], r, cut[1]], [shape[0], root, cut[0]]]) {
      const t = rad(turn + ((i + at) / teeth) * 360);
      corners.push([cx + Math.cos(t) * radius, cy + Math.sin(t) * radius, soft]);
    }
  return facet(corners);
}

/** The outline around two circles: a limb between two joints. */
function link(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): string {
  const axis = Math.atan2(y1 - y0, x1 - x0);
  const lean = Math.acos((r0 - r1) / Math.hypot(x1 - x0, y1 - y0));
  const on = (x: number, y: number, r: number, t: number) => `${round(x + r * Math.cos(t))} ${round(y + r * Math.sin(t))}`;
  return `M${on(x0, y0, r0, axis + lean)}A${r0} ${r0} 0 1 1 ${on(x0, y0, r0, axis - lean)}L${on(x1, y1, r1, axis - lean)}A${r1} ${r1} 0 0 1 ${on(x1, y1, r1, axis + lean)}Z`;
}

export default [
  object('robot', (a) => {
    a.group('translate(8.5 20) scale(.965)', () => {
      const { coral, snow, yellow, turquoise, leaf } = RAMPS;
      const back: Point = [20, -13];
      // Treads: a belt around wheels. (z, v) lies on the side of the belt, z runs away from us and v down.
      const [wide, high, long] = [94, 108, 196];
      const tread = (x: number, outside: boolean) => {
        const at = (z: number, v: number): Point => [round(x + wide + z * 0.35), round(376 + v - z * 0.2)];
        const side = (d: string) => warp(d, at);
        const outline = side(rect(0, 0, long, high, high / 2));
        // The belt is the front of that outline, pulled to the left.
        const front: Point[] = [];
        for (let t = -118; t <= 100; t += 10) front.push(t < -90 ? at(54 + (-90 - t) * 3.6, 0) : at(54 - 54 * Math.cos(rad(t)), 54 + 54 * Math.sin(rad(t))));
        const [first, last] = [front[0], front[front.length - 1]];
        a.flat(`M${first.join(' ')}L${front.map(([px, py]) => `${round(px - wide)} ${py}`).join('L')}L${last.join(' ')}L${at(120, 60).join(' ')}Z`, a.linear([[0, '#A5B2E8'], [0.3, '#8492D4'], [0.65, '#6273B8'], [1, '#3F4D8E']]));
        const grooves = [...[-62, -34, -8, 18, 44].map((t) => at(54 - 54 * Math.cos(rad(t)), 54 + 54 * Math.sin(rad(t)))), at(58, 0), at(100, 0), at(142, 0)];
        a.line(grooves.map(([gx, gy]) => `M${round(gx - wide + 3)} ${gy}H${round(gx - 2)}`).join(''), NIGHT.shade, 6, 0.75);
        if (!outside) {
          a.flat(outline, NIGHT.deep);
          return;
        }
        mass(a, outline, NIGHT, 4);
        a.flat(side(rect(15, 15, long - 30, high - 30, 39)), NIGHT.shade);
        for (const z of [54, long - 54]) {
          mass(a, side(disc(z, 54, 33)), STEEL, 3);
          a.flat(side(disc(z, 54, 12)), coral.base);
        }
      };
      tread(62, false);
      mass(a, roundRect(166, 356, 178, 82, 16), STEEL, 7);
      a.flat(roundRect(166, 340, 178, 38, 0), a.linear([[0, STEEL.shade, 0.75], [1, STEEL.shade, 0]]));
      tread(324, true);
      // Body with a dial and lights.
      box(a, [146, 234, 208, 130, 38], back, coral, { px: 10 });
      a.flat(roundRect(171, 259, 158, 82, 24), coral.shade, 0.6);
      mass(a, roundRect(174, 262, 155, 79, 22), STEEL, 4);
      a.ball(214, 301, 27, 27, snow, { gloss: false, shade: 0.08 });
      a.line('M214 301L228 287', coral.deep, 6);
      a.dot(214, 301, 5, 5, INK);
      for (const [x, y, paint] of [[266, 287, turquoise], [298, 287, yellow], [266, 317, leaf], [298, 317, coral]] as const) a.ball(x, y, 11, 11, paint, { gloss: false, shade: 0.12 });
      // Arms: ribbed tubes that end in claws.
      const arm = (d: string) => {
        a.tube(d, 32, STEEL, { gloss: false });
        a.raw(`<path d="${d}" fill="none" stroke="${STEEL.shade}" stroke-width="32" stroke-dasharray="4 9" opacity=".45"/>`);
      };
      const claw = (x: number, y: number, turn: number) => {
        const at = (d: string) => put(d, x, y, turn, 0.94);
        bars(a, [[at('M-10 -20C-42 -28 -46 -64 -20 -82'), 20], [at('M10 -20C42 -28 46 -64 20 -82'), 20]], NIGHT);
        mass(a, at(rect(-28, -26, 56, 32, 13)), coral, 5);
      };
      arm('M150 292C112 330 72 326 70 276');
      claw(70, 266, -4);
      arm('M366 290C404 330 444 322 446 270');
      claw(446, 260, 6);
      a.ball(148, 291, 23, 23, NIGHT, { gloss: false, shade: 0.12 });
      a.ball(148, 291, 11, 11, STEEL, { gloss: false, shade: 0.12 });
      a.ball(368, 288, 23, 23, NIGHT, { gloss: false, shade: 0.12 });
      a.ball(368, 288, 11, 11, STEEL, { gloss: false, shade: 0.12 });
      // Neck and head.
      mass(a, roundRect(212, 206, 84, 40, 10), NIGHT, 5);
      mass(a, roundRect(86, 106, 50, 62, 18), STEEL, 6);
      box(a, [114, 50, 270, 166, 50], back, coral, { px: 10, bevel: 6 });
      mass(a, roundRect(390, 96, 38, 60, 17), STEEL, 6);
      a.flat(roundRect(139, 75, 222, 120, 44), coral.shade, 0.6);
      mass(a, roundRect(143, 79, 217, 115, 42), snow, 5);
      a.eyes(251, 128, 98, 17);
      a.cheeks(251, 160, 160, 17, 0.4);
      a.smile(251, 154, 46, { open: true });
      // The lamp on top.
      mass(a, roundRect(222, 32, 76, 22, 9), STEEL, 4);
      mass(a, 'M232 34C232 -3 288 -3 288 34Z', turquoise, 6);
      a.shine(248, 21, 6, 8, 24, 0.8);
    });
  }),

  object('gear', (a) => {
    a.group('translate(-18 -18) scale(1.07)', () => {
      const { turquoise, yellow } = RAMPS;
      const [cx, cy] = [250, 248];
      const teeth = cog(cx, cy, 208, 164, 8, 22.5, [0.33, 0.21], [18, 20]);
      const spots = [0, 1, 2, 3, 4, 5].map((i): Point => [round(cx + 108 * Math.cos(rad(i * 60 + 30))), round(cy + 108 * Math.sin(rad(i * 60 + 30)))]);
      const holes = (r: number, way: number, dx = 0, dy = 0) => spots.map(([x, y]) => disc(x + dx, y + dy, r, r, way)).join('');
      sides(a, teeth, [12, 16], turquoise, teeth + holes(40, -1) + disc(cx, cy, 62, 62, -1));
      a.flat(holes(23, 1) + holes(23, -1, 5, 7), turquoise.shade);
      a.flat(disc(cx, cy, 34) + disc(cx + 9, cy + 12, 34, 34, -1), yellow.shade);
      mass(a, teeth + holes(22, -1) + disc(cx, cy, 34, 34, -1), turquoise, 6, () => {
        // The middle is sunk in: shade under its upper edge, light on the lower one.
        a.flat(disc(cx, cy, 146), turquoise.deep);
        a.flat(disc(cx + 4, cy + 6, 144), mix(turquoise.base, turquoise.deep, 0.22));
        a.line(`M${cx + 146} ${cy + 6}C${cx + 146} ${cy + 86} ${cx + 82} ${cy + 146} ${cx + 4} ${cy + 146}`, turquoise.light, 5, 0.7);
        a.dot(cx + 6, cy + 9, 74, 74, turquoise.deep);
      });
      mass(a, disc(cx, cy, 66) + disc(cx, cy, 34, 34, -1), yellow, 8);
      a.line(`M${cx - 49} ${cy - 14}C${cx - 43} ${cy - 35} ${cx - 28} ${cy - 46} ${cx - 8} ${cy - 50}`, '#FFFFFF', 7, 0.75);
      a.shine(172, 80, 21, 8, -20, 0.65);
      a.shine(80, 168, 6, 13, 12, 0.5);
    });
  }),

  object('battery', (a) => {
    const { leaf, yellow } = RAMPS;
    const [cx, r, k] = [256, 116, 0.27];
    const at = (d: string, y: number) => put(d, cx, y, -90);
    const part = (d: string, y: number, paint: Ramp, size = r) => a.flat(at(d, y), around(a, paint, [cx, 0], [-1, 0], size));
    part(rod(0, 30, r - 4, r - 4, k), 454, STEEL);
    part(rod(-1, 230, r, r, k), 442, leaf);
    part(hoop(226, 322, r, k), 442, yellow);
    part(hoop(220, 232, r, k), 442, STEEL);
    // The metal cap with its knob.
    mass(a, at(disc(320, 0, r * k, r), 442), yellow, 4);
    part(rod(318, 332, r - 7, r - 14, k), 442, STEEL);
    mass(a, at(disc(332, 0, (r - 14) * k, r - 14), 442), STEEL, 3);
    a.flat(at(disc(333, 0, 62 * k, 62), 442), NIGHT.base);
    part(rod(334, 372, 45, 41, k), 442, STEEL, 45);
    mass(a, at(disc(372, 0, 41 * k, 41), 442), { ...STEEL, base: '#EDF2FF' }, 2);
    // Plus, flash and minus.
    a.line('M256 172L256 210M237 191L275 191', '#FFFFFF', 13);
    a.solid(facet([[270, 254, 8], [208, 340, 8], [250, 340, 4], [240, 404, 8], [304, 314, 8], [262, 314, 4]]), yellow, { shade: 0.05 });
    a.line('M242 434L270 434', '#FFFFFF', 11);
    a.shine(172, 330, 7, 74, 0, 0.5);
  }),

  object('motor', (a) => {
    a.group('translate(-41 -48) scale(1.04)', () => {
      const { yellow, red, blue, orange, turquoise } = RAMPS;
      const [x, y, turn] = [196, 292, 164];
      const at = (d: string) => put(d, x, y, turn, 1, -1);
      const up: Point = [-Math.sin(rad(turn)), Math.cos(rad(turn))];
      const k = 0.42;
      const part = (d: string, paint: Ramp, size: number) => a.flat(at(d), around(a, paint, [x, y], up, size));
      // Two wires with bare ends.
      const wire = (d: string, tip: string, paint: Ramp) => {
        a.tube(tip, 9, orange);
        a.tube(d, 20, paint);
      };
      wire('M424 190C520 180 510 330 440 372C400 396 360 400 322 442', 'M322 442L302 464', red);
      wire('M424 258C480 280 480 380 452 412C436 430 420 436 404 456', 'M404 456L388 476', blue);
      part(rod(-262, -216, 104, 112, k), yellow, 112);
      part(rod(-226, 0, 116, 116, k), STEEL, 116);
      part(hoop(-150, -70, 116, k), turquoise, 116);
      mass(a, at(disc(0, 0, 116 * k, 116)), STEEL, 6);
      a.flat(at(disc(1, 0, 96 * k, 96)), STEEL.deep, 0.35);
      a.flat(at(disc(4, 0, 95 * k, 95)), mix(STEEL.base, '#FFFFFF', 0.25));
      part(rod(4, 24, 44, 40, k), NIGHT, 44);
      mass(a, at(disc(24, 0, 40 * k, 40)), NIGHT, 3);
      part(rod(24, 128, 14, 14, k), STEEL, 14);
      a.flat(at(disc(128, 0, 14 * k, 14)), '#FFFFFF');
    });
  }),

  object('wheel', (a) => {
    const { yellow } = RAMPS;
    const [cx, cy, flat, depth] = [218, 256, 0.88, 74];
    const at = (d: string, s = 0) => warp(d, (x, y) => [round(cx + x * flat + s), round(cy + y)]);
    const tyre: Ramp = { light: '#8492D6', base: '#4A58A0', deep: '#2F3B78', shade: '#1B2450' };
    // Lugs around the tyre.
    const lugs: Point[] = [];
    for (let i = 0; i < 18; i++) for (const [turn, r] of [[-0.34, 193], [-0.26, 211], [0.26, 211], [0.34, 193]]) lugs.push([r * Math.cos(rad((i + turn) * 20)), r * Math.sin(rad((i + turn) * 20))]);
    const tread = at(`M${lugs.map((p) => p.map(round).join(' ')).join('L')}Z`);
    a.flat(at(disc(0, 0, 197), depth * 0.5) + at(disc(0, 0, 197), depth * 0.9), tyre.deep);
    sides(a, tread, [depth, 0], tyre);
    a.raw(`<path d="${tread}" fill="${a.volume(tyre)}" stroke="${a.volume(tyre)}" stroke-width="5" stroke-linejoin="round"/>`);
    mass(a, at(disc(0, 0, 178)), tyre, 9);
    a.flat(at(disc(0, 0, 140)), tyre.deep);
    // The rim: a hollow with spokes in front of it.
    const hollow = at(disc(0, 0, 104));
    a.flat(hollow, yellow.shade);
    a.clip(hollow, () => a.flat(at(disc(0, 0, 100), 15), tyre.shade));
    let spokes = disc(0, 0, 132) + disc(0, 0, 100, 100, -1) + disc(0, 0, 46);
    for (let i = 0; i < 5; i++) spokes += put('M-14 -112L14 -112L19 0L-19 0Z', 0, 0, i * 72 + 12);
    mass(a, at(spokes), yellow, 8);
    mass(a, at(disc(0, 0, 24)), STEEL, 4);
    a.line(at('M-116 -10C-112 -64 -74 -106 -20 -116'), '#FFFFFF', 7, 0.7);
  }),

  object('sensor', (a) => {
    const { blue, yellow } = RAMPS;
    // Four pins, the board, then the two eyes.
    mass(a, [0, 1, 2, 3].map((i) => roundRect(188 + i * 38, 340, 16, 86, 5)).join(''), yellow, 3);
    mass(a, roundRect(172, 334, 162, 36, 9), NIGHT, 5);
    carve(a, rect(32, 118, 438, 232, 30), [9, 13], blue, { shade: 0.03, bevel: 5 });
    for (const x of [62, 440]) for (const y of [148, 320]) { a.dot(x, y, 13, 13, yellow.base); a.dot(x, y, 7, 7, INK); }
    mass(a, roundRect(220, 138, 62, 30, 15), STEEL, 4);
    a.line('M230 318L274 318M230 300L274 300', blue.light, 6, 0.7);
    let grid = '';
    for (let i = -5; i <= 5; i++) grid += `M-72 ${i * 13.4}L72 ${i * 13.4}M${i * 13.4} -72L${i * 13.4} 72`;
    for (const x of [142, 360]) {
      const rim = disc(x, 232, 96);
      sides(a, rim, [12, 16], STEEL);
      mass(a, rim, STEEL, 9);
      a.flat(disc(x, 232, 73), STEEL.shade);
      a.flat(disc(x + 2, 235, 70), INK);
      a.clip(disc(x, 232, 71), () => a.line(put(grid, x, 232), '#5A6BB4', 5, 0.8));
      a.shine(x - 62, 170, 17, 8, -38, 0.9);
    }
  }),

  object('light-bulb', (a) => {
    const { yellow, orange } = RAMPS;
    const glass = 'M256 34C342 34 408 100 408 184C408 244 374 280 350 314C338 332 334 350 332 374L180 374C178 350 174 332 162 314C138 280 104 244 104 184C104 100 170 34 256 34Z';
    mass(a, glass, { light: '#FFF3BF', base: '#FFD042', deep: '#F79A1E', shade: yellow.shade }, 14, () => {
      a.dot(256, 214, 156, 156, glow(a, '#FFFFFF', 0.95));
      a.line('M236 380L216 246M276 380L296 246', orange.deep, 7, 0.85);
      a.line('M216 246L232 216L244 250L256 216L268 250L280 216L296 246', orange.base, 10);
    });
    for (let i = 0; i < 3; i++) mass(a, put(rect(-76, -15, 152, 30, 15), 256, 388 + i * 26, -3), STEEL, 6);
    mass(a, facet([[200, 452, 4], [312, 452, 4], [286, 484, 12], [226, 484, 12]]), NIGHT, 6);
    a.shine(160, 128, 16, 36, 34, 0.85);
    a.shine(136, 190, 7, 13, 8, 0.7);
  }),

  object('robot-arm', (a) => {
    a.group('translate(-26 -60) scale(1.1)', () => {
      const { orange, turquoise, yellow } = RAMPS;
      const depth: Point = [15, -10];
      // Foot and turntable.
      box(a, [58, 440, 250, 44, 16], [20, -13], NIGHT, { px: 7, bevel: 4 });
      const at = (d: string) => put(d, 190, 436, -90);
      a.flat(at(rod(0, 46, 88, 82, 0.16)), around(a, STEEL, [190, 0], [-1, 0], 88));
      mass(a, at(disc(46, 0, 82 * 0.16, 82)), STEEL, 3);
      // A cable runs from the foot to the elbow.
      a.tube('M118 414C40 372 48 236 122 176', 14, NIGHT);
      // Limbs and joints.
      carve(a, link(196, 344, 52, 146, 150, 42), depth, orange, { shade: 0.08, bevel: 5 });
      carve(a, link(146, 150, 44, 372, 132, 34), depth, orange, { shade: 0.1, bevel: 5 });
      for (const [x, y, r] of [[196, 344, 35], [146, 150, 30], [372, 132, 22]]) {
        a.ball(x, y, r, r, NIGHT, { gloss: false, shade: 0.1 });
        a.ball(x, y, r * 0.56, r * 0.56, STEEL, { gloss: false, shade: 0.12 });
      }
      // Gripper.
      mass(a, roundRect(346, 168, 56, 48, 10), STEEL, 7);
      bars(a, [['M336 262L314 312L338 360', 27], ['M412 262L434 312L410 360', 27]], NIGHT);
      mass(a, roundRect(344, 338, 16, 48, 7), turquoise, 3);
      mass(a, roundRect(388, 338, 16, 48, 7), turquoise, 3);
      box(a, [306, 212, 136, 48, 17], [12, -8], orange, { px: 7, bevel: 4 });
      a.ball(374, 236, 11, 11, yellow, { gloss: false });
    });
  }),

  object('antenna', (a) => {
    const { coral, yellow } = RAMPS;
    const at = (d: string) => put(d, 206, 240, -42);
    // Mast and foot.
    mass(a, facet([[194, 290, 6], [236, 290, 6], [240, 450, 6], [190, 450, 6]]), STEEL, 9);
    mass(a, 'M118 482C106 482 103 474 106 464C115 439 156 430 216 430C276 430 317 439 326 464C329 474 326 482 314 482Z', NIGHT, 9);
    a.shine(160, 450, 22, 6, -8, 0.4);
    // The bowl from behind, then its rim and its hollow.
    mass(a, at('M0 -184C-164 -184 -164 184 0 184Z'), coral, 15);
    mass(a, at(disc(0, 0, 86, 184)), { ...coral, base: '#FF8078' }, 5);
    const hollow = at(disc(0, 0, 73, 168));
    a.flat(hollow, a.linear([[0, '#9DADDD'], [0.55, '#DDE5F8'], [1, '#FFFFFF']], 45));
    a.clip(hollow, () => {
      a.line([48, 112].map((r) => at(disc(-r * 0.1, 0, r * 0.43, r))).join(''), '#8C9CCF', 4, 0.55);
      a.line(at('M-90 0L90 0M-50 -160L20 160M50 -160L-60 160'), '#8C9CCF', 4, 0.4);
    });
    for (const y of [-108, 108, 0]) a.tube(at(y ? `M34 ${y}L150 0` : 'M-14 0L150 0'), 10, STEEL, { gloss: false });
    a.ball(318, 140, 25, 25, yellow);
    bars(a, [50, 86, 122].map((r) => [put(`M${round(r * 0.76)} ${round(-r * 0.64)}C${round(r * 1.08)} ${round(-r * 0.26)} ${round(r * 1.08)} ${round(r * 0.26)} ${round(r * 0.76)} ${round(r * 0.64)}`, 318, 140, -42), 17]), yellow);
  }),

  object('switch', (a) => {
    const { leaf } = RAMPS;
    const at = space(247, 256, 14, 58);
    const [ox, oy] = at(0, 0, 0);
    const [dx, dy] = at(0, -86, 0);
    const face = (d: string, y: number) => warp(d, (x, z) => at(x, y, z));
    const shell = face(rect(-166, -204, 332, 408, 66), 40);
    sides(a, shell, [dx - ox, dy - oy], NIGHT);
    mass(a, shell, NIGHT, 9);
    a.line(`M${at(-160, 40, 130).join(' ')}L${at(-160, 40, -136).join(' ')}Q${at(-160, 40, -198).join(' ')} ${at(-98, 40, -198).join(' ')}L${at(96, 40, -198).join(' ')}`, NIGHT.light, 5, 0.75);
    a.flat(face(rect(-128, -168, 256, 336, 32), 40), NIGHT.shade);
    // The rocker: the far half is pressed down, the near half stands up. One is on, zero is off.
    const [far, ridge, near] = [40, 70, 138];
    const slope = (d: string, z0: number, y0: number, z1: number, y1: number) => warp(d, (x, z) => at(x, y0 + ((z - z0) / (z1 - z0)) * (y1 - y0), z));
    const corner = (x: number, y: number, z: number) => at(x, y, z).join(' ');
    const on: Ramp = { light: '#E6FCBB', base: '#8BE062', deep: leaf.base, shade: leaf.deep };
    a.flat(`M${corner(116, near - 8, 156)}Q${corner(116, near, 156)} ${corner(116, near - 4, 146)}L${corner(116, ridge, 0)}L${corner(116, far, -156)}L${corner(116, 40, 156)}Z`, leaf.shade);
    a.flat(`M${corner(-104, near, 156)}L${corner(104, near, 156)}Q${corner(116, near, 156)} ${corner(116, near - 14, 156)}L${corner(116, 40, 156)}L${corner(-116, 40, 156)}L${corner(-116, near - 14, 156)}Q${corner(-116, near, 156)} ${corner(-104, near, 156)}Z`, a.linear([[0, leaf.deep], [1, leaf.shade]]));
    mass(a, slope(facet([[-116, -156, 22], [116, -156, 22], [116, 1, 0.1], [-116, 1, 0.1]]), -156, far, 0, ridge), on, 5);
    mass(a, slope(facet([[-116, 0, 0.1], [116, 0, 0.1], [116, 156, 14], [-116, 156, 14]]), 0, ridge, 156, near), leaf, 5);
    a.line(`M${corner(-113, ridge, 0)}L${corner(113, ridge, 0)}`, '#FFFFFF', 4, 0.65);
    a.line(`M${corner(-98, near, 154)}L${corner(98, near, 154)}`, leaf.light, 5, 0.8);
    a.flat(slope(rect(-13, -126, 26, 96, 13), -156, far, 0, ridge), '#FFFFFF');
    a.flat(slope(disc(0, 82, 46) + disc(0, 82, 23, 23, -1), 0, ridge, 156, near), '#FFFFFF');
  }),

  object('magnet', (a) => {
    const { red } = RAMPS;
    const at = (d: string) => put(d, 247, 252, 38, 0.93);
    const depth: Point = [13, 16];
    const bow = 'M-170 -86L-170 40C-170 134 -94 210 0 210C94 210 170 134 170 40L170 -86L78 -86L78 40C78 83 43 118 0 118C-43 118 -78 83 -78 40L-78 -86Z';
    const tips = [-170, 78].map((x) => facet([[x, -186, 9], [x + 92, -186, 9], [x + 92, -84, 1], [x, -84, 1]]));
    for (const tip of tips) sides(a, at(tip), depth, STEEL);
    sides(a, at(bow), depth, red);
    for (const tip of tips) mass(a, at(tip), STEEL, 9);
    mass(a, at(bow), red, 14);
    a.line(at('M-166 -88L-82 -88M82 -88L166 -88'), red.shade, 5, 0.45);
    a.line(at('M-146 -62L-146 40C-146 80 -130 116 -104 142'), '#FFFFFF', 13, 0.6);
    a.line(at('M-88 164C-84 167 -80 169 -76 171'), '#FFFFFF', 12, 0.5);
    a.line(at('M-150 -162L-150 -112M98 -162L98 -112'), '#FFFFFF', 9, 0.85);
  }),

  object('screwdriver', (a) => {
    const { purple, yellow } = RAMPS;
    const at = (d: string) => put(d, 256, 256, 135, 1, -1);
    // Blade, then collar and handle.
    mass(a, at(facet([[20, -15, 2], [226, -15, 6], [256, -28, 8], [302, -17, 3], [302, 17, 3], [256, 28, 8], [226, 15, 6], [20, 15, 2]])), STEEL, 8);
    a.line(at('M50 -6L222 -6'), '#FFFFFF', 6, 0.9);
    mass(a, at(facet([[4, -30, 6], [50, -25, 6], [50, 25, 6], [4, 30, 6]])), yellow, 7);
    const grip = at('M-296 0C-296 -48 -276 -64 -246 -64L-96 -64C-66 -64 -62 -44 -34 -44L4 -44C18 -44 22 -38 22 -26L22 26C22 38 18 44 4 44L-34 44C-62 44 -66 64 -96 64L-246 64C-276 64 -296 48 -296 0Z');
    mass(a, grip, purple, 14, () => {
      for (const y of [-34, 0, 34]) {
        a.line(at(`M-242 ${y}L-108 ${y}`), purple.shade, 14, 0.5);
        a.line(at(`M-240 ${y + 5}L-110 ${y + 5}`), purple.light, 4, 0.35);
      }
    });
    a.line(at('M-258 -50L-120 -51'), '#FFFFFF', 9, 0.6);
  }),

  object('drone', (a) => {
    const { snow, blue, coral, yellow } = RAMPS;
    type Rotor = [x: number, y: number, rx: number, ry: number, turn: number];
    const rotors: Rotor[] = [[132, 146, 86, 46, 24], [380, 146, 86, 46, -32], [116, 312, 94, 54, -18], [396, 312, 94, 54, 40]];
    const rotor = ([x, y, rx, ry, turn]: Rotor) => {
      const oval = (dy: number, w: number, color: string, extra = '') => a.raw(`<ellipse cx="${x}" cy="${y + dy}" rx="${rx - 7}" ry="${ry - 7}" fill="none" stroke="${color}" stroke-width="${w}"${extra}/>`);
      a.dot(x, y, rx - 8, ry - 8, '#DDF1FF', 0.3);
      oval(9, 14, blue.deep);
      oval(0, 14, blue.base);
      oval(-1.5, 5, blue.light, ` stroke-dasharray="${Math.round(rx * 1.7)} 900" stroke-dashoffset="-${Math.round(rx * 2.3)}" stroke-linecap="round"`);
      const blade = 'M0 0C16 -22 52 -30 84 -12C88 -4 84 6 74 8C46 10 20 8 0 0Z';
      const d = [turn, turn + 180].map((t) => warp(put(blade, 0, 0, t), (px, py) => [round(x + (px * rx) / 100), round(y + (py * ry) / 100)])).join('');
      mass(a, d, NIGHT, 3);
      a.ball(x, y - 3, 15, 13, yellow, { gloss: false, shade: 0.12 });
    };
    const armTo = ([x, y]: Rotor) => {
      a.tube(`M256 ${y < 200 ? 226 : 262}L${x} ${y + 20}`, 24, NIGHT, { gloss: false });
      mass(a, roundRect(x - 19, y + 2, 38, 38, 13), NIGHT, 5);
    };
    for (const r of rotors.slice(0, 2)) { armTo(r); rotor(r); }
    a.tube('M222 290L212 400M290 290L300 400', 14, NIGHT, { gloss: false });
    a.tube('M184 404L236 404M276 404L328 404', 17, NIGHT);
    rotors.slice(2).forEach(armTo);
    // Body, canopy and camera.
    mass(a, 'M160 236C160 182 200 156 256 156C312 156 352 182 352 236C352 286 312 306 256 306C200 306 160 286 160 236Z', snow, 13, () => a.line('M150 238C176 272 336 272 362 238', coral.base, 11));
    mass(a, 'M198 208C198 178 222 168 256 168C290 168 314 178 314 208C314 230 290 238 256 238C222 238 198 230 198 208Z', blue, 8);
    a.shine(228, 190, 16, 7, -18, 0.75);
    a.ball(256, 294, 38, 36, NIGHT, { gloss: false });
    a.ball(256, 297, 24, 24, blue, { gloss: false });
    a.shine(248, 288, 8, 5, -36, 0.9);
    rotors.slice(2).forEach(rotor);
  }),
];
