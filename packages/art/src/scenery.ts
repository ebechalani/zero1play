/**
 * Scenery in the Zero1 style, shared by backgrounds, islands and the home screen.
 * Every prop stands on the point (x, y): its feet, not its centre. `s` is a scale,
 * where 1 suits a 1600 by 900 scene in the middle distance.
 */
import { Art, blob, ellipse, mix, polygon, RAMPS, roundRect, star, type Paint, type Ramp } from './kit.ts';

export interface PropOptions {
  paint?: Paint;
  /** Fades into the distance: a colour and an amount from 0 to 1. */
  haze?: [string, number];
  flip?: boolean;
  /** Soft contact shadow. Default true. */
  ground?: boolean;
}

export function hazed(paint: Paint, haze?: [string, number]): Ramp {
  const r: Ramp = typeof paint === 'string' ? RAMPS[paint] : paint;
  if (!haze) return r;
  const [color, amount] = haze;
  return { light: mix(r.light, color, amount), base: mix(r.base, color, amount), deep: mix(r.deep, color, amount), shade: mix(r.shade, color, amount) };
}

function at(a: Art, x: number, y: number, s: number, options: PropOptions, shadowWidth: number, content: (a: Art) => void) {
  if (options.ground !== false) a.shadow(x + 6 * s, y, shadowWidth * s, shadowWidth * 0.2 * s, 0.22 * (1 - (options.haze?.[1] ?? 0)));
  a.group(`translate(${x} ${y}) scale(${options.flip ? -s : s} ${s})`, content);
}

/** A One carrying a Zero. */
export function roundTree(a: Art, x: number, y: number, s = 1, o: PropOptions & { fruit?: Paint } = {}) {
  const crown = hazed(o.paint ?? 'leaf', o.haze);
  at(a, x, y, s, o, 62, () => {
    a.pill(-11, -100, 22, 102, hazed('bark', o.haze), { r: 9, gloss: false });
    a.ball(0, -142, 66, 64, crown, { gloss: false, inside: () => { a.dot(26, -112, 24, 17, crown.deep, 0.3); a.dot(-24, -122, 14, 10, crown.deep, 0.2); } });
    a.shine(-28, -176, 17, 8, -36, 0.45);
    if (o.fruit) for (const [fx, fy] of [[-26, -140], [18, -166], [28, -128], [-6, -112]] as const) a.ball(fx, fy, 9, 9, hazed(o.fruit, o.haze));
  });
}

/** Two or three Zeros stacked on a One. */
export function tallTree(a: Art, x: number, y: number, s = 1, o: PropOptions = {}) {
  const crown = hazed(o.paint ?? 'forest', o.haze);
  at(a, x, y, s, o, 56, () => {
    a.pill(-10, -90, 20, 92, hazed('bark', o.haze), { r: 8, gloss: false });
    a.ball(0, -104, 58, 48, crown, { gloss: false });
    a.ball(0, -156, 46, 44, crown, { gloss: false });
    a.ball(0, -202, 30, 32, crown, { gloss: false });
    a.shine(-13, -218, 9, 5, -36, 0.45);
  });
}

export function pine(a: Art, x: number, y: number, s = 1, o: PropOptions & { snow?: boolean } = {}) {
  const crown = hazed(o.paint ?? 'forest', o.haze);
  at(a, x, y, s, o, 52, () => {
    a.pill(-9, -44, 18, 46, hazed('bark', o.haze), { r: 7, gloss: false });
    for (const [top, half, bottom] of [[-128, 62, -30], [-172, 49, -84], [-212, 35, -132]] as const) {
      a.solid(polygon([[0, top], [half, bottom], [-half, bottom]], 0.26), crown, { shade: 0.08 });
      if (o.snow) a.clip(polygon([[0, top], [half, bottom], [-half, bottom]], 0.26), () => a.flat(blob([[-half, top + (bottom - top) * 0.4], [-half * 0.3, top + (bottom - top) * 0.62], [0, top + (bottom - top) * 0.44], [half * 0.36, top + (bottom - top) * 0.6], [half, top + (bottom - top) * 0.36], [0, top - 20]]), '#FFFFFF', 0.95));
    }
  });
}

export function palm(a: Art, x: number, y: number, s = 1, o: PropOptions = {}) {
  const leaf = hazed(o.paint ?? 'leaf', o.haze);
  at(a, x, y, s, o, 50, () => {
    a.tube('M0 0C-6 -60 4 -120 26 -168', 20, hazed('wood', o.haze), { gloss: false });
    for (const [angle, length] of [[-168, 86], [-132, 80], [-92, 70], [-50, 80], [-14, 86], [18, 70]] as const) {
      a.group(`translate(26 -170) rotate(${angle})`, () => a.solid(`M0 -4C${length * 0.35} -28 ${length * 0.8} -20 ${length} 12C${length * 0.7} 6 ${length * 0.35} 12 0 8Z`, leaf, { shade: 0.12 }));
    }
    a.ball(18, -160, 10, 10, hazed('bark', o.haze));
    a.ball(36, -158, 10, 10, hazed('bark', o.haze));
  });
}

export function bush(a: Art, x: number, y: number, s = 1, o: PropOptions & { berries?: Paint } = {}) {
  const leaf = hazed(o.paint ?? 'leaf', o.haze);
  at(a, x, y, s, o, 74, () => {
    const d = blob([[-70, -6], [-74, -36], [-44, -58], [-14, -84], [28, -78], [50, -52], [74, -34], [68, -4], [0, 2]], 0.95);
    a.solid(d, leaf, { shade: 0.1 });
    a.shine(-22, -64, 14, 6, -30, 0.4);
    if (o.berries) for (const [bx, by] of [[-40, -30], [-6, -50], [30, -40], [48, -20], [8, -20]] as const) a.ball(bx, by, 7, 7, hazed(o.berries, o.haze));
  });
}

export function flower(a: Art, x: number, y: number, s = 1, o: PropOptions & { center?: Paint; height?: number } = {}) {
  const petal = hazed(o.paint ?? 'coral', o.haze);
  const h = o.height ?? 54;
  at(a, x, y, s, { ground: false, ...o }, 20, () => {
    a.tube(`M0 0C-3 ${-h * 0.4} 2 ${-h * 0.7} 0 ${-h}`, 6, hazed('leaf', o.haze), { gloss: false });
    a.solid(`M0 ${-h * 0.35}C10 ${-h * 0.62} 24 ${-h * 0.6} 28 ${-h * 0.56}C24 ${-h * 0.3} 10 ${-h * 0.2} 0 ${-h * 0.35}Z`, hazed('leaf', o.haze));
    for (let i = 0; i < 6; i++) a.group(`translate(0 ${-h - 6}) rotate(${i * 60})`, () => a.solid(ellipse(0, -13, 8.5, 11), petal, { shade: 0.1 }));
    a.ball(0, -h - 6, 9, 9, hazed(o.center ?? 'yellow', o.haze));
  });
}

export function grass(a: Art, x: number, y: number, s = 1, o: PropOptions = {}) {
  const r = hazed(o.paint ?? 'leaf', o.haze);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.flat('M-20 0C-22 -14 -28 -22 -34 -26C-22 -26 -12 -16 -9 0Z', r.deep);
    a.flat('M-9 0C-8 -20 -5 -34 1 -42C4 -28 5 -14 6 0Z', r.base);
    a.flat('M5 0C8 -14 16 -24 28 -28C22 -20 18 -10 18 0Z', r.deep);
  });
}

export function mushroom(a: Art, x: number, y: number, s = 1, o: PropOptions = {}) {
  const cap = hazed(o.paint ?? 'coral', o.haze);
  at(a, x, y, s, o, 34, () => {
    a.pill(-13, -40, 26, 42, hazed('cream', o.haze), { r: 11, gloss: false });
    a.solid('M-42 -34C-44 -72 -20 -90 0 -90C20 -90 44 -72 42 -34C24 -26 -24 -26 -42 -34Z', cap, { inside: () => { a.dot(-16, -62, 8, 7, '#FFFFFF', 0.92); a.dot(14, -72, 6, 5, '#FFFFFF', 0.92); a.dot(24, -48, 7, 6, '#FFFFFF', 0.92); a.dot(-2, -42, 5, 4, '#FFFFFF', 0.92); } });
  });
}

export function rock(a: Art, x: number, y: number, s = 1, o: PropOptions = {}) {
  at(a, x, y, s, o, 56, () => {
    a.solid(blob([[-52, 0], [-50, -28], [-22, -48], [16, -44], [46, -24], [52, 0], [0, 4]], 0.7), hazed(o.paint ?? 'metal', o.haze), { shade: 0.13 });
    a.shine(-20, -34, 11, 4.5, -28, 0.45);
  });
}

export function cactus(a: Art, x: number, y: number, s = 1, o: PropOptions = {}) {
  const r = hazed(o.paint ?? 'forest', o.haze);
  at(a, x, y, s, o, 40, () => {
    a.tube('M-22 -50C-46 -50 -48 -62 -47 -88', 19, r, { gloss: false });
    a.tube('M22 -36C44 -36 46 -50 45 -70', 17, r, { gloss: false });
    a.pill(-22, -126, 44, 128, r, { r: 22 });
    a.ball(0, -128, 10, 8, hazed('pink', o.haze));
  });
}

/** A lamp post: a thin One with a glowing Zero. */
export function lamp(a: Art, x: number, y: number, s = 1, o: PropOptions = {}) {
  at(a, x, y, s, o, 26, () => {
    a.pill(-5, -132, 10, 134, hazed(o.paint ?? 'ink', o.haze), { r: 5, gloss: false });
    a.dot(0, -150, 46, 46, a.radial([[0, '#FFF3B0', 0.75], [1, '#FFE08A', 0]]));
    a.ball(0, -150, 20, 20, hazed('yellow', o.haze));
  });
}

/** Clouds are clusters of Zeros. (x, y) is the centre of the flat base. */
export function cloud(a: Art, x: number, y: number, s = 1, o: PropOptions & { opacity?: number } = {}) {
  const r = hazed(o.paint ?? 'snow', o.haze);
  a.group(`translate(${x} ${y}) scale(${o.flip ? -s : s} ${s})`, () => {
    const d = 'M-92 0C-124 0 -128 -44 -92 -48C-90 -88 -36 -100 -16 -72C2 -104 62 -96 62 -54C104 -62 122 -2 82 0Z';
    a.solid(d, r, { shade: 0.1, light: [-0.6, -1.2] });
  }, o.opacity ?? 1);
}

export function fence(a: Art, x: number, y: number, s = 1, posts = 5, o: PropOptions = {}) {
  const wood = hazed(o.paint ?? 'cream', o.haze);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    const width = posts * 34;
    a.pill(-width / 2, -46, width, 10, wood, { r: 5, gloss: false });
    a.pill(-width / 2, -24, width, 10, wood, { r: 5, gloss: false });
    for (let i = 0; i < posts; i++) a.pill(-width / 2 + 8 + i * 34, -64, 17, 66, wood, { r: 8, gloss: false });
  });
}

/** A signpost without words. `mark` may draw something on the board, centred on (0, 0). */
export function sign(a: Art, x: number, y: number, s = 1, o: PropOptions & { mark?: (a: Art) => void } = {}) {
  at(a, x, y, s, o, 34, () => {
    a.pill(-8, -90, 16, 92, hazed('bark', o.haze), { r: 6, gloss: false });
    a.solid(roundRect(-52, -128, 104, 58, 18), hazed(o.paint ?? 'wood', o.haze));
    if (o.mark) a.group('translate(0 -99)', o.mark);
  });
}

export function crystal(a: Art, x: number, y: number, s = 1, o: PropOptions = {}) {
  const r = hazed(o.paint ?? 'purple', o.haze);
  at(a, x, y, s, o, 40, () => {
    for (const [dx, h, w, angle] of [[-24, 62, 24, -16], [22, 54, 22, 18], [0, 92, 30, 0]] as const) {
      a.group(`translate(${dx} 0) rotate(${angle})`, () => {
        a.solid(polygon([[-w / 2, 0], [-w / 2, -h * 0.72], [0, -h], [w / 2, -h * 0.72], [w / 2, 0]], 0.12), r, { shade: 0.16 });
        a.flat(`M${-w * 0.28} ${-h * 0.14}V${-h * 0.68}L${-w * 0.04} ${-h * 0.86}V${-h * 0.14}Z`, '#FFFFFF', 0.35);
      });
    }
  });
}

/** The sun with a soft glow. (x, y) is its centre. */
export function sun(a: Art, x: number, y: number, r = 70) {
  a.dot(x, y, r * 2.6, r * 2.6, a.radial([[0, '#FFF6C9', 0.9], [0.4, '#FFE9A0', 0.45], [1, '#FFE08A', 0]]));
  a.ball(x, y, r, r, 'yellow', { gloss: false, shade: 0.05 });
  a.shine(x - r * 0.36, y - r * 0.44, r * 0.26, r * 0.13, -34, 0.6);
}

/** Tiny lights for night skies. */
export function sparkles(a: Art, points: [number, number, number][], color = '#FFFFFF') {
  for (const [x, y, r] of points) {
    if (r >= 5) a.flat(star(x, y, r * 1.7, r * 0.55, 4, -90, 0.12), color, 0.95);
    else a.dot(x, y, r * 0.6, r * 0.6, color, 0.85);
  }
}

/**
 * A rolling hill or ground layer from the left edge to the right edge.
 * `ridge` are the points of the skyline; the shape is closed at `bottom`.
 */
export function ground(a: Art, ridge: [number, number][], bottom: number, paint: Paint, options: { haze?: [string, number]; rim?: number } = {}) {
  const r = hazed(paint, options.haze);
  const line = smoothLine(ridge);
  const [firstX] = ridge[0];
  const [lastX] = ridge[ridge.length - 1];
  const d = `${line}L${lastX} ${bottom}L${firstX} ${bottom}Z`;
  a.flat(d, a.linear([[0, mix(r.base, r.light, 0.5)], [0.45, r.base], [1, mix(r.base, r.deep, 0.75)]]));
  a.clip(d, () => a.line(line, r.light, options.rim ?? 10, 0.65));
}

/** A smooth open curve through points, starting with `M`. */
export function smoothLine(points: [number, number][]): string {
  const k = 1 / 6;
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const f = (v: number) => Math.round(v * 10) / 10;
    d += `C${f(p1[0] + (p2[0] - p0[0]) * k)} ${f(p1[1] + (p2[1] - p0[1]) * k)} ${f(p2[0] - (p3[0] - p1[0]) * k)} ${f(p2[1] - (p3[1] - p1[1]) * k)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/** Water with soft light bands. Fills from `top` to `bottom`. */
export function water(a: Art, top: number, bottom: number, width = 1600, paint: Paint = 'turquoise') {
  const r = hazed(paint);
  a.flat(`M0 ${top}H${width}V${bottom}H0Z`, a.linear([[0, mix(r.light, r.base, 0.35)], [0.5, r.base], [1, mix(r.base, r.deep, 0.8)]]));
  const height = bottom - top;
  for (let i = 0; i < 9; i++) {
    const y = top + height * (0.08 + (i / 9) * 0.86);
    const w = 60 + i * 16;
    const x = ((i * 397) % (width - 200)) + 60;
    a.line(`M${x} ${y}q${w / 4} ${-6 - i} ${w / 2} 0t${w / 2} 0`, '#FFFFFF', 4 + i * 0.4, 0.35);
  }
}
