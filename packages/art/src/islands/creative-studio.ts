import { blob, ellipse, mix, type Art, type Paint, type Ramp } from '../kit.ts';
import { flower } from '../scenery.ts';
import { islandBase, shoreRock } from './base.ts';
import { arch, archDoor, archWindow, shrub, zeroWindow, type IslandDrawing } from './details.ts';
import { drum, drumPath, openCurve, rampFor, ribbon, TILT, type Pt } from './diorama.ts';

const CANVAS: Ramp = { light: '#FFFFFF', base: '#FFF3EA', deep: '#FFD9D0', shade: '#F2A9B4' };
const CAKE: Ramp = { light: '#FFEDB8', base: '#FFD062', deep: '#F5A02E', shade: '#C9620F' };
const RAINBOW: Paint[] = ['coral', 'orange', 'yellow', 'leaf', 'turquoise', 'purple'];

/**
 * Paint that runs over the rim of a pot in round drops of different length. It
 * covers the front from `start` to `end` (0 is left, 1 is right). `y` is the rim's middle.
 */
function drips(a: Art, cx: number, y: number, r: number, paint: Paint, lengths: number[], start: number, end: number) {
  const n = lengths.length;
  const front = (t: number, down: number): Pt => [cx - Math.cos(Math.PI * t) * r, y + Math.sin(Math.PI * t) * r * TILT + down];
  const at = (i: number) => start + ((end - start) * i) / n;
  const points: Pt[] = [front(start, -3)];
  lengths.forEach((length, i) => {
    const w = at(i + 1) - at(i);
    points.push(front(at(i) + w * 0.2, length * 0.72), front(at(i) + w * 0.5, length), front(at(i) + w * 0.8, length * 0.72));
    if (i < n - 1) points.push(front(at(i + 1), 9));
  });
  points.push(front(end, -3));
  const back = Array.from({ length: 9 }, (_, i) => front(end - ((end - start) * i) / 8, -9));
  const d = `${openCurve(points)}L${back.map(([x, py]) => `${x} ${py}`).join('L')}Z`;
  const p = rampFor(paint);
  a.group('translate(2 5)', () => a.flat(d, '#7A1F55', 0.18));
  a.flat(d, p.deep);
  a.clip(d, () => a.group('translate(-2.5 -4)', () => a.flat(d, a.linear([[0, mix(p.base, p.light, 0.55)], [0.35, p.base], [1, mix(p.base, p.deep, 0.55)]], 0))));
  lengths.forEach((length, i) => {
    if (length < 26 || i > n * 0.7) return;
    const [x, top] = front(at(i + 0.42), length * 0.62);
    a.shine(x, top, 2.6, Math.min(9, length * 0.2), 4, 0.7);
  });
}

/** An open paint can with a metal rim, standing on (cx, y). */
function pot(a: Art, cx: number, y: number, r: number, h: number, body: Paint, paint: Paint, lengths: number[], start = 0.1, end = 0.72) {
  const rim = r + 5;
  drum(a, cx, y, r, h, body, { lid: null, shade: 0.1, gloss: false });
  a.flat(drumPath(cx, y - h + 16, r, 8), rampFor(body).shade, 0.25);
  a.solid(drumPath(cx, y - h + 10, rim, 15), 'metal', { light: [-1, -0.2], shade: 0.16 });
  a.line(`M${cx - rim + 4} ${y - h + 2}A${rim} ${rim * TILT} 0 0 0 ${cx + rim * 0.2} ${y - h + 2 + rim * TILT}`, '#FFFFFF', 3, 0.7);
  a.flat(ellipse(cx, y - h - 5, rim, rim * TILT), a.linear([[0, '#FFFFFF'], [0.5, '#D5DEF7'], [1, '#8593C4']], 20));
  a.flat(ellipse(cx, y - h - 4, r - 3, (r - 3) * TILT), rampFor(paint).deep);
  a.flat(ellipse(cx - 1, y - h - 2, r - 5, (r - 5) * TILT), a.linear([[0, mix(rampFor(paint).base, rampFor(paint).light, 0.6)], [1, rampFor(paint).base]], 40));
  drips(a, cx, y - h - 4, rim, paint, lengths, start, end);
}

/** A flat splash of paint with two loose drops. */
function splat(a: Art, x: number, y: number, r: number, paint: Paint) {
  const color = rampFor(paint).base;
  const reach = [1.15, 0.78, 1.05, 0.72, 1.2, 0.8, 0.98, 0.7, 1.1, 0.76];
  a.flat(blob(reach.map((k, i): Pt => [x + Math.cos(i * 0.628) * r * k, y + Math.sin(i * 0.628) * r * k * 0.46]), 1), color);
  a.dot(x + r * 1.5, y + r * 0.2, r * 0.2, r * 0.11, color);
  a.dot(x - r * 1.42, y - r * 0.18, r * 0.15, r * 0.09, color);
  a.shine(x - r * 0.35, y - r * 0.14, r * 0.3, r * 0.08, -8, 0.75);
}

function pencilTower(a: Art, x: number, y: number, w: number, h: number) {
  const p = rampFor('yellow');
  const r = w / 2;
  a.group(`translate(${x} ${y})`, () => {
    const lead = 'M-8 -58L0 -78L8 -58Q0 -54 -8 -58Z';
    /* Three visible faces of a six-sided pencil. */
    const face = (x0: number, x1: number, y0: number, y1: number, fill: string) => a.flat(`M${x0} ${y0}L${x0} ${-h}L${x1} ${-h}L${x1} ${y1}Z`, fill);
    face(-r, -r * 0.42, -2, 6, a.linear([[0, mix(p.light, p.base, 0.2)], [1, mix(p.light, p.base, 0.55)]], 90));
    face(-r * 0.42, r * 0.42, 6, 6, a.linear([[0, p.base], [1, mix(p.base, p.deep, 0.18)]], 90));
    face(r * 0.42, r, 6, -2, a.linear([[0, p.deep], [1, mix(p.deep, p.shade, 0.3)]], 90));
    a.group(`translate(0 ${-h})`, () => {
      /* The paint reaches up behind the scallops of the wood. */
      a.flat(`M${-r} 1L${-r * 0.8} -10H${-r * 0.38}V1Z`, mix(p.light, p.base, 0.2));
      a.flat(`M${-r * 0.42} 1V-10H${r * 0.42}V1Z`, p.base);
      a.flat(`M${r * 0.38} 1V-10H${r * 0.8}L${r} 1Z`, p.deep);
      const cone = `M${-r} 0L-8 -58Q0 -54 8 -58L${r} 0Q${r * 0.72} -13 ${r * 0.42} 3Q0 -13 ${-r * 0.42} 3Q${-r * 0.72} -13 ${-r} 0Z`;
      a.solid(cone, 'wood', { shade: 0.12, light: [-1, -0.2] });
      a.solid(lead, 'purple', { shade: 0.16 });
    });
    archWindow(a, 0, -h * 0.62, 15, 27, { rim: 3.5, bars: false });
    archWindow(a, 0, -h * 0.34, 15, 27, { rim: 3.5, bars: false });
    a.line(`M${-r * 0.74} ${-h + 16}V-22`, '#FFFFFF', 4, 0.45);
  });
}

function brushTower(a: Art, x: number, y: number, h: number) {
  a.group(`translate(${x} ${y})`, () => {
    a.solid(`M-15 0C-15 ${-h * 0.2} -24 ${-h * 0.3} -23 ${-h * 0.52}H23C24 ${-h * 0.3} 15 ${-h * 0.2} 15 0Q0 8 -15 0Z`, 'turquoise', { shade: 0.16, light: [-1, -0.2] });
    a.shine(-13, -h * 0.4, 3.4, 24, 3, 0.65);
    a.solid(`M-24 ${-h * 0.5}V${-h * 0.72}H24V${-h * 0.5}Q0 ${-h * 0.5 + 12} -24 ${-h * 0.5}Z`, 'metal', {
      shade: 0.14,
      light: [-1, -0.2],
      inside: () => a.line(`M-30 ${-h * 0.56}Q0 ${-h * 0.56 + 12} 30 ${-h * 0.56}M-30 ${-h * 0.67}Q0 ${-h * 0.67 + 12} 30 ${-h * 0.67}`, '#8593C4', 4, 0.8),
    });
    a.solid(`M-25 ${-h * 0.7}C-38 ${-h * 0.84} -30 ${-h * 0.98} 6 ${-h * 1.16}C16 ${-h * 1.02} 40 ${-h * 0.86} 25 ${-h * 0.7}Q0 ${-h * 0.7 + 10} -25 ${-h * 0.7}Z`, 'wood', {
      shade: 0.1,
      inside: () => {
        a.solid(`M-44 ${-h * 0.84}Q-24 ${-h * 0.79} -12 ${-h * 0.85}T14 ${-h * 0.84}T44 ${-h * 0.86}V${-h * 1.2}H-44Z`, 'coral', { shade: 0.08 });
        a.line(`M-10 ${-h * 0.72}V${-h * 0.79}M4 ${-h * 0.71}V${-h * 0.79}M15 ${-h * 0.72}V${-h * 0.78}`, '#C98A4B', 2.6, 0.7);
      },
    });
    a.shine(-13, -h * 0.94, 4.6, 12, 28, 0.75);
  });
}

/** A paper windmill, drawn so that it looks right at every angle. */
function pinwheel(a: Art, x: number, y: number, r: number) {
  (['coral', 'yellow', 'turquoise', 'pink', 'orange', 'purple'] as const).forEach((paint, i) => {
    const p = rampFor(paint);
    a.group(`translate(${x} ${y}) rotate(${i * 60})`, () => {
      a.flat(`M0 0C${r * 0.1} ${-r * 0.5} ${r * 0.1} ${-r * 0.8} ${-r * 0.06} ${-r}C${r * 0.36} ${-r * 0.98} ${r * 0.66} ${-r * 0.74} ${r * 0.62} ${-r * 0.38}C${r * 0.4} ${-r * 0.2} ${r * 0.2} ${-r * 0.1} 0 0Z`, p.base);
      a.flat(`M0 0C${r * 0.1} ${-r * 0.5} ${r * 0.1} ${-r * 0.8} ${-r * 0.06} ${-r}C${r * 0.2} ${-r * 0.7} ${r * 0.24} ${-r * 0.36} 0 0Z`, p.light, 0.85);
    });
  });
  a.ball(x, y, r * 0.17, r * 0.17, 'cream', { gloss: false });
}

export const creativeStudio: IslandDrawing = {
  draw(a) {
    /* The river leaves the house, swings around once and runs straight over the edge at x = 214. */
    const river: Pt[] = [[265, 430], [259, 441], [240, 455], [220, 472], [214, 494], [214, 524]];
    const widths = [46, 54, 72, 88, 94, 94];
    const g = islandBase(a, { top: CANVAS, side: CAKE, lip: 'pink', seed: 7.7, drip: [16, 52], scallops: 10, strata: false, shadowColor: '#A93A7C', shadows: [[118, 422, 46], [498, 418, 40], [308, 410, 150, 0.34], [572, 407, 16, 0.3]] });

    pencilTower(a, 118, 418, 58, 262);
    brushTower(a, 498, 416, 296);
    a.pill(571, 324, 6, 82, 'cream', { gloss: false });

    /* Three paint cans make a house. */
    pot(a, 306, 402, 116, 122, 'pink', 'turquoise', [24, 52, 28, 70, 32, 50, 24], 0.06, 0.74);
    pot(a, 312, 284, 80, 98, 'yellow', 'coral', [20, 46, 24, 56, 22], 0.22, 0.86);
    pot(a, 304, 188, 49, 66, 'purple', 'yellow', [16, 38, 20, 30], 0.08, 0.7);
    a.tube('M254 116C258 40 350 40 354 116', 6, 'metal', { gloss: false });
    a.ball(254, 117, 6, 6, 'metal', { gloss: false });
    a.ball(354, 117, 6, 6, 'metal', { gloss: false });

    archDoor(a, 346, 437, 50, 72, 'purple', { frame: 'cream' });
    zeroWindow(a, 226, 388, 15, { bars: true });
    archWindow(a, 348, 290, 26, 36, { rim: 5 });
    zeroWindow(a, 274, 280, 11);
    zeroWindow(a, 318, 176, 10);

    /* The rainbow runs out of a little arch, over the edge and into the sea. */
    a.solid(arch(264, 442, 70, 47), 'cream', { shade: 0.07 });
    a.flat(arch(264, 442, 54, 38), '#5A1E6E');
    a.clip(g.surface, () => {
      a.group('translate(4 6)', () => a.flat(ribbon(river, widths), '#A93A7C', 0.22));
      RAINBOW.forEach((paint, i) => {
        const p = rampFor(paint);
        a.flat(ribbon(river, widths, [i / 6 - (i ? 0.012 : 0), (i + 1) / 6]), a.linear([[0, mix(p.base, p.deep, 0.35)], [0.16, p.base], [0.6, mix(p.base, p.light, 0.35)], [1, mix(p.base, p.light, 0.15)]], 90));
      });
      a.line(openCurve([[245, 443], [225, 456], [206, 470], [199, 484]]), '#FFFFFF', 4.5, 0.55);
    });
    const edge = (x: number) => {
      let best = g.cy + g.ry;
      let near = Infinity;
      for (let t = 95; t <= 150; t += 0.5) {
        const [rx, ry] = g.rim(t);
        if (Math.abs(rx - x) < near) [near, best] = [Math.abs(rx - x), ry];
      }
      return best;
    };
    const stripe = 94 / 6;
    RAINBOW.forEach((paint, i) => {
      const p = rampFor(paint);
      const [x0, x1] = [261 - (i + 1) * stripe, 261.6 - i * stripe];
      const [s0, s1] = [x0 - (261 - x0) * 0.1 - 2, x1 - (261 - x1) * 0.1 - 2];
      a.flat(`M${x0} ${edge(x0) - 3}C${s0} ${edge(x0) + 6} ${s0} ${edge(x0) + 30} ${s0} ${edge(x0) + 70}H${s1}C${s1} ${edge(x1) + 30} ${s1} ${edge(x1) + 6} ${x1} ${edge(x1) - 3}Z`, a.linear([[0, mix(p.base, p.light, 0.5)], [0.2, p.base], [1, mix(p.base, p.deep, 0.5)]], 90));
    });
    a.line(`M178 ${edge(178) + 14}V${edge(178) + 44}M226 ${edge(226) + 14}V${edge(226) + 36}`, '#FFFFFF', 4, 0.5);
    RAINBOW.forEach((paint, i) => {
      const x = 251 - i * 17.2;
      a.dot(x, edge(x) + 72, 13, 7.5, '#FFFFFF', 0.96);
      a.dot(x, edge(x) + 70.5, 8.5, 4.6, rampFor(paint).light);
    });

    shrub(a, 428, 452, 0.56, 'pink', 'yellow');
    shrub(a, 78, 420, 0.4, 'turquoise');
    flower(a, 402, 474, 0.44, { paint: 'turquoise' });
    flower(a, 140, 462, 0.4, { paint: 'purple' });
    splat(a, 474, 470, 19, 'yellow');
    splat(a, 540, 436, 14, 'turquoise');
    splat(a, 318, 472, 13, 'coral');
    shoreRock(a, 96, 514, 0.8, 'coral');
    shoreRock(a, 540, 520, 0.92, 'turquoise');
    shoreRock(a, 508, 534, 0.5, 'yellow');
  },
  parts: [
    { box: [536, 284, 76, 76], motion: 'spin', draw: (a) => pinwheel(a, 574, 322, 37) },
  ],
};
