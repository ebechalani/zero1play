/**
 * World backgrounds, second half: Creative Studio, Discovery World, Life City,
 * Robotics Factory, Digital Heroes and My Classroom. Each one is 1600 by 900.
 *
 * All six share one stage: the horizon near y 600, a level floor around y 792 where
 * characters stand, a calm middle for the game, and stories at the edges.
 */
import { background } from '../define.ts';
import { Art, blob, ellipse, INK, mix, RAMPS, roundRect, type Paint, type Ramp } from '../../../art/src/kit.ts';
import { bush, cactus, crystal, grass, hazed, rock, roundTree, smoothLine, sparkles } from '../../../art/src/scenery.ts';

type Pt = [number, number];
type Haze = [string, number];
const { PI, cos, hypot, max, min, round, sin } = Math;
const f = (value: number) => round(value * 10) / 10;

/* ---------- helpers shared by the scenes ---------- */

/** Repeatable chance, so a picture is the same on every build. */
function seeded(seed: number): () => number {
  let state = (seed * 7919) % 2147483647;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

/** Draws something once and places it as often as needed. Keeps the files small. */
function stamp(a: Art, name: string, content: (part: Art) => void) {
  const part = new Art(`${a.name}-${name}`, a.width, a.height);
  content(part);
  const id = a.def((key) => `<g id="${key}">${part.inner()}</g>`);
  return (transform: string, opacity = 1) => {
    a.raw(`<use href="#${id}" transform="${transform}"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`);
  };
}

const smooth = (points: Pt[]) => smoothLine(points.map(([x, y]): Pt => [f(x), f(y)]));

/** Evenly spread points on a smooth curve through `points`. */
function along(points: Pt[], steps: number): Pt[] {
  const dense: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[max(0, i - 1)], points[i], points[i + 1], points[min(points.length - 1, i + 2)]];
    for (let j = 0; j < 20; j++) {
      const t = j / 20;
      const at = (k: 0 | 1) =>
        0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3);
      dense.push([at(0), at(1)]);
    }
  }
  dense.push(points[points.length - 1]);
  const reach = [0];
  for (let i = 1; i < dense.length; i++) reach.push(reach[i - 1] + hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const out: Pt[] = [];
  let i = 0;
  for (let step = 0; step <= steps; step++) {
    const want = (reach[reach.length - 1] * step) / steps;
    while (i < dense.length - 2 && reach[i + 1] < want) i++;
    const t = (want - reach[i]) / (reach[i + 1] - reach[i] || 1);
    out.push([dense[i][0] + (dense[i + 1][0] - dense[i][0]) * t, dense[i][1] + (dense[i + 1][1] - dense[i][1]) * t]);
  }
  return out;
}

/** The same line moved sideways. Positive values move a left-to-right line down. */
function shifted(line: Pt[], by: number): Pt[] {
  return line.map(([x, y], i) => {
    const [ax, ay] = line[max(0, i - 1)];
    const [bx, by2] = line[min(line.length - 1, i + 1)];
    const length = hypot(bx - ax, by2 - ay) || 1;
    return [x - ((by2 - ay) / length) * by, y + ((bx - ax) / length) * by];
  });
}

/** A broad brush stroke: bristle marks of uneven width side by side, with a dry, ragged start and end. */
function brushStroke(
  a: Art,
  path: Pt[],
  width: number,
  colors: [top: string, bottom: string],
  options: { strands?: number; dry?: [number, number]; seed?: number; hairs?: number; hair?: [string, string] } = {},
) {
  const { strands = 9, dry = [0, 0.2], seed = 1, hairs = 6, hair = ['#FFFFFF', colors[1]] } = options;
  const random = seeded(seed);
  const steps = 72;
  const middle = along(path, steps);
  const mark = (offset: number, from: number, to: number, color: string, thickness: number, points: number, opacity = 1) => {
    const line = shifted(middle, offset);
    a.line(smooth(Array.from({ length: points }, (_, j) => line[round(from + ((to - from) * j) / (points - 1))])), color, thickness, opacity);
  };
  const shares = Array.from({ length: strands }, () => 0.55 + random() * 0.9);
  const unit = width / shares.reduce((sum, share) => sum + share, 0);
  let offset = -width / 2;
  shares.forEach((share, i) => {
    const thick = share * unit;
    const tone = min(1, max(0, i / (strands - 1) + (random() - 0.5) * 0.34));
    mark(offset + thick / 2, dry[0] * steps * random(), steps - dry[1] * steps * random(), mix(colors[0], colors[1], tone), thick + unit * 0.5, 7);
    offset += thick;
  });
  for (let i = 0; i < hairs; i++) {
    const from = (dry[0] * 0.6 + random() * 0.45) * steps;
    mark((random() - 0.5) * width * 0.92, from, min(steps * (1 - dry[1] * 0.6), from + (0.22 + random() * 0.3) * steps), hair[i % 2], 2 + random() * 2.5, 5, 0.4);
  }
}

/** A cloud outline: a row of circles standing on a flat base. */
function cloudShape(circles: [number, number, number][], base: number): string {
  const angle = (from: [number, number, number], x: number, y: number) => ((Math.atan2(y - from[1], x - from[0]) * 180) / PI + 360) % 360;
  let d = `M${f(circles[0][0])} ${base}`;
  let start = 90;
  circles.forEach((circle, i) => {
    const next = circles[i + 1];
    let [x, y] = [circle[0], base];
    let end = 450;
    if (next) {
      const gap = hypot(next[0] - circle[0], next[1] - circle[1]);
      const reach = (gap * gap + circle[2] ** 2 - next[2] ** 2) / (2 * gap);
      const rise = Math.sqrt(max(0, circle[2] ** 2 - reach ** 2));
      const [ux, uy] = [(next[0] - circle[0]) / gap, (next[1] - circle[1]) / gap];
      [x, y] = [circle[0] + ux * reach + uy * rise, circle[1] + uy * reach - ux * rise];
      end = angle(circle, x, y);
      if (end < start) end += 360;
    }
    d += `A${f(circle[2])} ${f(circle[2])} 0 ${end - start > 180 ? 1 : 0} 1 ${f(x)} ${f(y)}`;
    if (next) start = angle(next, x, y);
  });
  return `${d}Z`;
}

/** A small rounded bar: one path with a soft gradient, for details a few pixels thick. */
function bar(a: Art, x: number, y: number, w: number, h: number, paint: Paint, r = min(w, h) / 2) {
  a.flat(roundRect(x, y, w, h, r), a.volume(paint));
}

/** Soft air between two layers of depth. */
function mist(a: Art, y: number, height: number, color: string, opacity: number) {
  a.flat(`M0 ${y - height / 2}H1600V${y + height / 2}H0Z`, a.linear([[0, color, 0], [0.5, color, opacity], [1, color, 0]]));
}

/* ---------- Creative Studio ---------- */

/** A giant pencil planted in the ground like a tree. (x, y) is the middle of its foot. */
function pencil(a: Art, x: number, y: number, w: number, h: number, paint: Paint, haze?: Haze, lean = 0) {
  const r = hazed(paint, haze);
  const wood = hazed('wood', haze);
  const half = w / 2;
  const cone = w * 1.3;
  const lead = w * 0.42;
  const tip = (half * lead) / cone;
  const neck = -(h - cone);
  const hump = w * 0.13;
  const face = half * 0.42;
  a.group(`translate(${x} ${y})${lean ? ` rotate(${lean})` : ''}`, () => {
    a.solid(`M${f(-half)} ${f(neck + hump)}L${f(-tip)} ${f(-h + lead)}H${f(tip)}L${f(half)} ${f(neck + hump)}Z`, wood, {
      shade: 0,
      inside: () => {
        a.flat(`M0 ${-h}L${f(face)} ${f(neck + hump)}H${half}Z`, wood.deep, 0.6);
        a.flat(`M0 ${-h}L${f(-face)} ${f(neck + hump)}H${-half}Z`, wood.light, 0.7);
      },
    });
    a.solid(`M${f(-tip - 1)} ${f(-h + lead)}L-3 ${f(-h + 6)}Q0 ${-h - 1} 3 ${f(-h + 6)}L${f(tip + 1)} ${f(-h + lead)}Q0 ${f(-h + lead + tip * 0.7)} ${f(-tip - 1)} ${f(-h + lead)}Z`, r, { shade: 0.12 });
    a.solid(
      `M${f(-half)} 0V${f(neck + hump)}Q${f(-half * 0.71)} ${f(neck - hump)} ${f(-face)} ${f(neck + hump)}Q0 ${f(neck - hump * 1.5)} ${f(face)} ${f(neck + hump)}Q${f(half * 0.71)} ${f(neck - hump)} ${f(half)} ${f(neck + hump)}V0Q0 ${f(w * 0.14)} ${f(-half)} 0Z`,
      r,
      {
        shade: 0,
        inside: () => {
          a.flat(`M${-half} 20V${-h}H${f(-face)}V20Z`, r.light, 0.62);
          a.flat(`M${half} 20V${-h}H${f(face)}V20Z`, r.deep, 0.8);
        },
      },
    );
    a.shine(-half * 0.71, neck + w * 0.95, w * 0.055, w * 0.42, 0, 0.7);
  });
}

/** A giant paint brush standing on its handle. The bristles are the crown of the tree. */
function brushTree(a: Art, x: number, y: number, s: number, paint: Paint, handle: Paint, haze?: Haze, lean = 0) {
  const r = hazed(paint, haze);
  const cream = hazed('cream', haze);
  const metal = hazed('metal', haze);
  a.group(`translate(${x} ${y}) rotate(${lean}) scale(${s})`, () => {
    a.solid('M-10 4C-12 -70 -25 -130 -24 -196C-23 -232 -19 -246 -18 -266H18C19 -246 23 -232 24 -196C25 -130 12 -70 10 4Z', hazed(handle, haze), { shade: 0.16 });
    a.shine(-11, -196, 4, 30, 2, 0.6);
    a.solid('M-36 -326C-60 -346 -86 -384 -80 -424C-70 -478 -16 -478 12 -536C30 -494 84 -470 82 -420C80 -384 58 -348 36 -326Z', r, {
      shade: 0.09,
      inside: () => {
        a.flat('M-100 -372C-80 -350 -62 -354 -52 -370C-42 -386 -28 -372 -24 -352C-18 -334 -6 -336 -1 -356C6 -382 24 -384 34 -364C46 -346 70 -350 100 -378V-300H-100Z', cream.base);
        a.flat('M34 -364C46 -346 70 -350 100 -378V-300H14C26 -326 34 -340 34 -364Z', cream.deep, 0.8);
        a.line('M-22 -328C-26 -336 -34 -344 -38 -352M0 -328V-344M20 -328C24 -338 28 -344 30 -350', cream.shade, 3, 0.5);
      },
    });
    a.shine(-44, -426, 9, 25, 24, 0.6);
    a.solid('M-20 -260L-37 -324Q-38 -332 -30 -332H30Q38 -332 37 -324L20 -260Q0 -252 -20 -260Z', metal, {
      shade: 0.1,
      inside: () => a.line('M-38 -308Q0 -297 38 -308M-32 -284Q0 -273 32 -284', metal.shade, 4, 0.55),
    });
    a.line('M-24 -322L-15 -268', '#FFFFFF', 5, 0.75);
  });
}

/** A bucket of paint. With `spill`, paint runs over its rim. */
function paintPot(a: Art, transform: string, paint: Paint, options: { haze?: Haze; spill?: boolean } = {}) {
  const r = hazed(paint, options.haze);
  const metal = hazed('metal', options.haze);
  const snow = hazed('snow', options.haze);
  a.group(transform, () => {
    if (options.spill !== false) {
      a.line('M-50 -88C-60 -164 60 -164 50 -88', metal.deep, 6);
      a.line('M-51 -90C-59 -164 57 -165 49 -90', metal.light, 2.5);
    }
    a.solid('M-51 -92L-43 -8C-40 5 40 5 43 -8L51 -92Z', snow, { shade: 0.13, inside: () => a.flat('M-60 -34Q0 -20 60 -34V-20Q0 -6 -60 -20Z', r.base, 0.9) });
    a.dot(0, -92, 53, 14, metal.deep);
    a.dot(-1, -93.5, 52, 13, metal.light);
    a.dot(0, -92, 45, 10, r.deep);
    a.dot(2, -90.5, 41, 8, r.base);
    if (options.spill === false) return;
    a.dot(-14, -92, 16, 3, '#FFFFFF', 0.55);
    a.solid('M-47 -92C-50 -72 -46 -46 -36 -46C-26 -46 -30 -66 -21 -68C-11 -70 -16 -40 -5 -40C6 -40 0 -62 10 -64C18 -66 16 -50 23 -50C32 -50 29 -70 33 -81C10 -76 -28 -78 -47 -92Z', r, { shade: 0.1 });
    a.shine(-38, -66, 2.8, 9, 0, 0.7);
  });
}

/** A little heap of ground that hides the foot of something planted in it, and its shadow. */
function planted(a: Art, x: number, y: number, w: number, color: string, light: string) {
  a.shadow(x + w * 0.5, y + 4, w * 1.5, w * 0.24, 0.26, '#A93A7C');
  a.flat(`M${f(x - w)} ${y + 14}C${f(x - w * 0.7)} ${y - 4} ${f(x - w * 0.4)} ${y - 13} ${x - 2} ${y - 13}C${f(x + w * 0.44)} ${y - 13} ${f(x + w * 0.7)} ${y - 3} ${f(x + w)} ${y + 14}Z`, a.linear([[0, color], [0.66, color], [1, color, 0]]));
  a.line(`M${f(x - w * 0.66)} ${y - 2}C${f(x - w * 0.5)} ${y - 8} ${f(x - w * 0.3)} ${y - 11} ${x} ${y - 11}`, light, 4, 0.8);
}

/** The brush that is still painting the sky. The tip is at (0, 0), the handle points left. */
function skyBrush(a: Art, transform: string) {
  a.group(transform, () => {
    a.solid('M-184 -27C-214 -36 -262 -36 -320 -28C-430 -14 -560 -12 -640 -9V9C-560 12 -430 16 -320 29C-262 36 -214 36 -184 27Z', 'turquoise', { shade: 0.14, light: [0.1, -1.4] });
    a.line('M-222 -19C-270 -21 -320 -14 -366 -9', '#FFFFFF', 7, 0.55);
    const bristles = 'M-122 -42C-96 -66 -56 -68 -16 -52C16 -38 40 -12 50 22C22 30 -10 46 -50 52C-84 56 -108 50 -122 42Z';
    a.solid(bristles, 'pink', {
      shade: 0.1,
      light: [0.1, -1.4],
      inside: () => {
        a.flat('M-68 -90C-52 -60 -84 -52 -74 -34C-66 -20 -46 -28 -46 -12C-46 4 -80 0 -78 20C-76 36 -54 34 -60 60L-130 70V-80Z', RAMPS.cream.base);
        a.flat('M-78 20C-76 36 -54 34 -60 60L-130 70V26C-110 32 -92 30 -78 20Z', RAMPS.cream.deep, 0.8);
        a.line('M-118 -22L-94 -26M-118 0H-90M-118 22L-98 25', RAMPS.cream.shade, 3, 0.55);
      },
    });
    a.shine(-22, -34, 20, 6, 24, 0.6);
    a.solid('M-118 -45Q-110 -46 -110 -38V38Q-110 46 -118 45L-190 29Q-182 0 -190 -29Z', 'metal', {
      shade: 0.1,
      light: [0.1, -1.4],
      inside: () => a.line('M-142 -48Q-131 0 -142 48M-166 -42Q-155 0 -166 42', RAMPS.metal.shade, 4, 0.5),
    });
    a.line('M-122 -29L-182 -18', '#FFFFFF', 6, 0.75);
  });
}

/** An easel with a painting of this very landscape, not finished yet. */
function easel(a: Art, x: number, y: number, s: number) {
  a.shadow(x + 24, y + 2, 92 * s, 15 * s, 0.24, '#A93A7C');
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.tube('M4 -286L22 -14', 10, 'bark', { gloss: false });
    a.tube('M-10 -292L-66 0', 13, 'wood');
    a.tube('M10 -292L66 0', 13, 'wood');
    a.pill(-9, -306, 18, 48, 'wood', { gloss: false });
    a.solid(roundRect(-96, -272, 192, 150, 9), 'cream', { shade: 0.035 });
    a.clip(roundRect(-87, -263, 172, 132, 5), () => {
      a.flat('M-90 -266H90V-120H-90Z', '#FFFDF6');
      a.flat('M-90 -266H52C64 -250 40 -236 58 -222C36 -212 50 -196 28 -190H-90Z', '#FFC7DB');
      a.dot(-8, -196, 21, 21, '#FFE48E');
      a.line('M-94 -196C-66 -216 -40 -206 -12 -184', '#D9A5E4', 17);
      a.line('M46 -204C28 -200 18 -192 6 -184', '#FFB1A6', 15);
      a.line('M-94 -166C-64 -186 -34 -176 -4 -148', '#FFD25E', 24);
      a.line('M-94 -140C-60 -154 -30 -142 -6 -130', '#FF9CC4', 20);
      a.line('M6 -182C-4 -174 14 -168 10 -156C6 -146 16 -142 14 -134', '#2FC4B4', 8);
      a.line('M22 -160C40 -178 62 -182 84 -180M24 -138C44 -148 62 -148 82 -144M64 -146V-196L69 -206L74 -196V-146', '#B9A9C9', 2.4, 0.9);
      a.flat('M-74 -150V-222L-67 -238L-60 -222V-150Z', '#14B8A6');
      a.flat('M-74 -222L-67 -238L-60 -222Z', '#F2C078');
    });
    a.pill(-84, -128, 168, 14, 'wood', { gloss: false });
    a.pill(34, -136, 46, 8, 'coral', { gloss: false });
    a.pill(-66, -135, 34, 7, 'turquoise', { gloss: false });
  });
}

function crayon(a: Art, x: number, y: number, h: number, paint: Paint, lean = 0) {
  const r = hazed(paint);
  a.group(`translate(${x} ${y}) rotate(${lean})`, () => {
    a.solid(`M-11 ${-h * 0.76}L-6 ${-h}Q0 ${-h - 5} 6 ${-h}L11 ${-h * 0.76}Z`, r, { shade: 0.14 });
    a.solid(roundRect(-15, -h * 0.79, 30, h * 0.8, 5), r, {
      shade: 0.12,
      inside: () => a.line(`M-15 ${-h * 0.69}H15M-15 ${-h * 0.14}H15`, r.deep, 4, 0.75),
    });
    a.dot(-1, -h * 0.42, 8, 14, r.light, 0.75);
  });
}

/** A squeezed tube lying on the ground, with a curl of paint. The nozzle points left. */
function paintTube(a: Art, transform: string, paint: Paint) {
  const r = hazed(paint);
  a.group(transform, () => {
    a.tube('M-14 2C-40 -4 -46 22 -70 18C-96 14 -86 -10 -112 -6C-132 -3 -134 16 -152 14', 19, r);
    a.pill(-20, -10, 26, 22, 'metal', { r: 5, gloss: false });
    a.solid('M134 -33L22 -26C6 -24 0 -14 0 0C0 14 6 24 22 26L134 33Z', 'snow', {
      shade: 0.12,
      inside: () => a.flat('M44 -40H104V40H44Z', r.base),
    });
    a.flat('M44 -27.4L104 -31V-20L44 -17Z', r.light, 0.7);
    a.flat('M44 27.2L104 31V20L44 17Z', r.deep, 0.7);
    a.pill(126, -38, 17, 76, 'metal', { r: 5, gloss: false });
    a.dot(74, 0, 12, 12, '#FFFFFF', 0.9);
  });
}

/** A curl of wood from the pencil sharpener: it lies on the ground like a flower. */
function shaving(a: Art, transform: string, paint: Paint) {
  const r = hazed(paint);
  const rim: Pt[] = Array.from({ length: 10 }, (_, i) => [cos((150 + i * 32) * (PI / 180)) * 36, sin((150 + i * 32) * (PI / 180)) * 36]);
  let edge = `M${f(rim[0][0])} ${f(rim[0][1])}`;
  for (let i = 1; i < rim.length; i++) edge += `Q${f((rim[i - 1][0] + rim[i][0]) * 0.68)} ${f((rim[i - 1][1] + rim[i][1]) * 0.68)} ${f(rim[i][0])} ${f(rim[i][1])}`;
  a.group(transform, () => {
    a.solid(`${edge}L0 0Z`, 'wood', { shade: 0.08 });
    a.line(rim.slice(1, 9).map(([x, y]) => `M${f(x * 0.24)} ${f(y * 0.24)}L${f(x * 0.8)} ${f(y * 0.8)}`).join(''), RAMPS.wood.deep, 2.4, 0.5);
    a.line(edge, r.base, 6);
    a.dot(0, 0, 6, 6, RAMPS.wood.deep, 0.8);
  });
}

/** Spilled paint: one big drop and a few small ones, thick enough to shine. */
function splat(a: Art, x: number, y: number, s: number, paint: Paint) {
  const r = hazed(paint);
  const d = blob([[-86, 2], [-62, -13], [-34, -10], [-14, -21], [26, -18], [44, -9], [82, -12], [92, 3], [58, 10], [40, 20], [2, 15], [-30, 22], [-52, 12]], 1);
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.group('translate(1 4)', () => a.flat(d, r.deep));
    a.flat(d, r.base);
    a.dot(-112, 8, 11, 4, r.base);
    a.dot(116, -4, 9, 3.4, r.base);
    a.line('M-52 -5C-34 -9 -18 -14 2 -14', '#FFFFFF', 4.5, 0.6);
  });
}

function studio(a: Art) {
  const pink = { top: '#FFB3D2', base: '#FF9FC6', low: '#F584B4', rim: '#FFD9E8' };

  /* Sky: warm paper on which a huge brush is painting the pink of the morning. */
  a.flat('M0 0H1600V900H0Z', a.linear([[0, '#FFC4DB'], [0.28, '#FFD8E0'], [0.5, '#FFEBD6'], [0.68, '#FFF8D6']]));
  brushStroke(a, [[1400, 96], [1120, 150], [800, 118], [560, 134], [414, 112]], 112, ['#FFB6D2', '#FFC3DA'], { strands: 11, dry: [0.4, 0.02], seed: 5, hairs: 8, hair: ['#FFFFFF', '#FF9CC4'] });

  /* The sun comes up behind the valley: a Zero with two rings of light. */
  a.dot(800, 560, 620, 300, a.radial([[0, '#FFF6BE', 1], [0.45, '#FFF7CF', 0.7], [1, '#FFF7D4', 0]]));
  a.dot(800, 548, 158, 158, '#FFF3B4', 0.5);
  a.dot(800, 548, 124, 124, '#FFEFA2', 0.6);
  a.dot(800, 548, 90, 90, a.linear([[0, '#FFF1AE'], [1, '#FFDF7E']]));

  /* Far hills: two long strokes that cross behind the valley. */
  brushStroke(a, [[-60, 540], [140, 462], [360, 456], [600, 540], [900, 700]], 190, ['#F4D3EE', '#E3B4E3'], { strands: 9, dry: [0, 0], seed: 3, hair: ['#FFFFFF', '#D79BDB'] });
  brushStroke(a, [[1660, 520], [1460, 452], [1236, 456], [1000, 544], [700, 690]], 190, ['#FFB4AE', '#FFD6C8'], { strands: 9, dry: [0, 0.2], seed: 16, hair: ['#FFFFFF', '#FF9C9E'] });
  mist(a, 640, 190, '#FFF3CB', 1);

  /* Middle hills in sunshine yellow, with a pencil forest and a brush grove far away. */
  a.flat('M0 650C300 640 560 646 780 634C1000 646 1300 640 1600 650V780H0Z', a.linear([[0, '#FFF0B4'], [0.5, '#FFDF88']]));
  const farPencil = stamp(a, 'pencil', (b) => {
    b.flat('M-9 0V-62L0 -86L9 -62V0Z', '#F6D3A0');
    b.flat('M-9 0V-60Q-4.5 -67 0 -61Q4.5 -67 9 -60V0Z', '#F49DB9');
    b.flat('M3 0V-62Q6 -66 9 -60V0Z', '#DE7FA6');
    b.flat('M-2.8 -78.5L0 -86L2.8 -78.5Z', '#DE7FA6');
  });
  const farBrush = stamp(a, 'brush', (b) => {
    b.flat('M-2.5 0L-5 -44H5L2.5 0Z', '#F2A98F');
    b.flat('M-6 -42L-8 -54H8L6 -42Z', '#C3CBE4');
    b.flat('M-8 -53C-24 -66 -20 -82 -8 -88C-2 -91 2 -98 4 -104C8 -94 20 -88 20 -76C20 -66 14 -58 8 -53Z', '#8FD9CB');
    b.flat('M6 -98C10 -92 20 -86 20 -76C20 -66 14 -58 8 -53H0C10 -62 12 -80 6 -98Z', '#6FC5B8');
  });
  for (const [x, y, k] of [[494, 508, 0.6], [527, 521, 0.86], [566, 538, 0.54], [602, 552, 0.72]] as const) farPencil(`translate(${x} ${y}) scale(${k})`);
  for (const [x, y, k] of [[1040, 560, 0.52], [1074, 542, 0.78], [1118, 520, 0.6]] as const) farBrush(`translate(${x} ${y}) scale(${k})`);
  brushStroke(a, [[-60, 640], [150, 594], [380, 606], [610, 690], [800, 836]], 236, ['#FFEBA8', '#FFCF5A'], { strands: 10, dry: [0, 0.13], seed: 8, hairs: 8, hair: ['#FFFFFF', '#F5B63A'] });
  brushStroke(a, [[1660, 616], [1440, 584], [1220, 612], [1040, 690], [880, 836]], 236, ['#FFC94C', '#FFE79C'], { strands: 10, dry: [0, 0.13], seed: 4, hairs: 8, hair: ['#FFFFFF', '#F5B63A'] });

  /* A paint pot has tipped over: that is where the river comes from. */
  const left: Pt[] = [[872, 612], [800, 620], [716, 642], [706, 666], [786, 690], [832, 714], [838, 752]];
  const right: Pt[] = [[902, 638], [880, 641], [862, 652], [888, 668], [986, 686], [1076, 712], [1104, 752]];
  const between = (t: number): Pt[] => left.map(([x, y], i) => [x + (right[i][0] - x) * t, y + (right[i][1] - y) * t]);
  const river = `${smooth(left)}${smooth([...right].reverse()).replace('M', 'L')}Z`;
  a.shadow(958, 642, 84, 13, 0.22, '#C9620F');
  a.group('translate(2 7)', () => a.flat(river, '#36B5A8'));
  paintPot(a, 'translate(990 606) rotate(-82) scale(.92)', 'turquoise', { haze: ['#FFF6D8', 0.2], spill: false });
  a.flat(river, a.linear([[0, '#A4EEE3'], [0.5, '#6BDFD1'], [1, '#3ECDBD']]));
  a.flat('M898 592C905 588 913 588 918 592C919 612 915 632 906 642C896 646 884 642 878 642C870 640 850 622 860 614C876 610 888 604 898 592Z', a.linear([[0, '#A9F0E5'], [1, '#94E9DD']]));
  a.line('M897 600C890 609 881 614 868 617', '#FFFFFF', 5, 0.75);
  a.line(smooth(between(0.2)), '#FFFFFF', 5, 0.5);
  a.line(smooth(between(0.44).slice(1)), '#FFB5D2', 6, 0.85);
  a.line(smooth(between(0.64).slice(2)), '#FFE79C', 5, 0.9);
  a.line(smooth(between(0.84).slice(3)), '#27B3A5', 5, 0.5);

  /* Near ground: one level stroke of pink. */
  brushTree(a, 1268, 742, 0.6, 'turquoise', 'yellow', ['#FFE9D8', 0.34], 3);
  pencil(a, 268, 744, 46, 330, 'coral', ['#FFE9D8', 0.34], -2);
  const front = smooth([[-20, 744], [260, 731], [560, 739], [860, 732], [1180, 739], [1420, 730], [1620, 742]]);
  a.flat(`${front}V920H-20Z`, a.linear([[0, pink.top], [0.4, pink.base], [1, pink.low]]));
  a.line(front, pink.rim, 9, 0.9);
  brushStroke(a, [[-40, 822], [300, 812], [760, 822], [1200, 812], [1640, 824]], 136, ['#FFABCD', '#F88DBA'], { strands: 7, dry: [0.12, 0.16], seed: 6, hairs: 9, hair: ['#FFFFFF', '#E9689F'] });

  skyBrush(a, 'translate(388 120) rotate(33) scale(1.18)');

  pencil(a, 174, 760, 70, 452, 'yellow', ['#FFE9D8', 0.1], 3);
  planted(a, 174, 762, 62, pink.base, pink.rim);
  pencil(a, 78, 788, 104, 628, 'turquoise', undefined, -1.5);
  planted(a, 80, 792, 92, pink.base, pink.rim);
  easel(a, 330, 760, 0.84);

  brushTree(a, 1392, 760, 0.84, 'yellow', 'coral', ['#FFE9D8', 0.1], -4);
  planted(a, 1392, 762, 38, pink.base, pink.rim);
  brushTree(a, 1520, 786, 1.14, 'pink', 'turquoise', undefined, 3);
  planted(a, 1520, 788, 52, pink.base, pink.rim);

  splat(a, 676, 872, 0.6, 'yellow');
  splat(a, 1096, 872, 0.66, 'turquoise');
  shaving(a, 'translate(208 838) rotate(-14) scale(.9 .66)', 'turquoise');
  shaving(a, 'translate(292 872) rotate(30) scale(.74 .56)', 'yellow');
  crayon(a, 34, 902, 96, 'coral', -5);
  crayon(a, 74, 906, 112, 'yellow', 2);
  crayon(a, 114, 906, 88, 'pink', 4);
  paintTube(a, 'translate(1330 866) rotate(5) scale(.8)', 'coral');
  paintPot(a, 'translate(1482 884) scale(.92)', 'yellow');
  paintPot(a, 'translate(1570 896) scale(1.16)', 'turquoise');
}

/* ---------- Discovery World ---------- */

const ROCK: Ramp = { light: '#FFC796', base: '#F08F5E', deep: '#CB6350', shade: '#96434F' };

/** A palm leaf that arches to the right. Its stalk is at (0, 0). */
function frondShape(length: number, teeth = 9): string {
  const at = (t: number): Pt => [2 * (1 - t) * t * length * 0.48 + t * t * length, -2 * (1 - t) * t * length * 0.46 + t * t * length * 0.2];
  const side = (t: number, wide: number, forward = 0): Pt => {
    const [x, y] = at(t);
    const [bx, by] = at(t + 0.01);
    const d = hypot(bx - x, by - y);
    const [ux, uy] = [(bx - x) / d, (by - y) / d];
    return [x - uy * wide + ux * forward, y + ux * wide + uy * forward];
  };
  const wide = (t: number) => length * 0.2 * sin(PI * min(1, t * 0.86 + 0.12)) ** 0.8;
  const p = ([x, y]: Pt) => `${f(x)} ${f(y)}`;
  let d = `M0 -3Q${p(side(0.32, -length * 0.05))} ${p(side(0.62, -length * 0.03))}T${p(at(1))}`;
  for (let i = teeth; i > 0; i--) {
    const t = i / (teeth + 1);
    d += `Q${p(side(t, wide(t), length * 0.1))} ${p(side(t - 0.035, wide(t) * 0.42))}`;
  }
  return `${d}L0 5Z`;
}

/** A hot-air balloon. (x, y) is the middle of the envelope, which is 200 wide at scale 1. */
function balloon(a: Art, x: number, y: number, s: number, paint: Paint, stripe: Paint, haze?: Haze) {
  const main = hazed(paint, haze);
  const other = hazed(stripe, haze);
  const wood = hazed('wood', haze);
  const down = (k: number) => `C${f(k * 62)} -104 ${f(k * 102)} -58 ${f(k * 102)} -4C${f(k * 102)} 46 ${f(k * 52)} 84 ${f(k * 26)} 122`;
  const up = (k: number) => `L${f(k * 26)} 122C${f(k * 52)} 84 ${f(k * 102)} 46 ${f(k * 102)} -4C${f(k * 102)} -58 ${f(k * 62)} -104 0 -104Z`;
  const gore = (from: number, to: number) => `M0 -104${down(from)}${up(to)}`;
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.line('M-20 132L-14 172M20 132L14 172M-7 136L-5 172M7 136L5 172', hazed('bark', haze).deep, 2.6);
    a.flat('M0 128C8 138 7 150 0 154C-7 150 -8 138 0 128Z', hazed('yellow', haze).base);
    a.solid(`M0 -104${down(1)}${up(-1)}`, main, {
      shade: 0,
      inside: () => {
        for (const [from, to] of [[-0.84, -0.5], [-0.17, 0.17], [0.5, 0.84]]) a.flat(gore(from, to), other.base);
        a.flat(gore(-1, -0.84), main.light, 0.35);
        a.flat(gore(0.62, 1.1), main.shade, 0.16);
        a.flat(gore(0.82, 1.1), main.shade, 0.2);
        a.flat('M-110 40C-60 62 60 62 110 40V130H-110Z', main.shade, 0.12);
      },
    });
    a.shine(-42, -56, 11, 25, 32, 0.7);
    a.solid('M-28 119L-20 137H20L28 119Q0 126 -28 119Z', main, { shade: 0.2 });
    a.solid(roundRect(-19, 170, 38, 31, 8), wood, { shade: 0.12, inside: () => a.line('M-20 181H20M-20 191H20M-9 170V202M3 170V202M14 170V202', wood.deep, 2, 0.55) });
    a.pill(-22, 165, 44, 9, wood, { gloss: false });
  });
}

/** What an explorer needs: a pack with a map, a sleeping mat and a magnifying glass. */
function explorerPack(a: Art, x: number, y: number, s: number) {
  a.shadow(x + 26 * s, y, 104 * s, 18 * s, 0.28, '#A9552F');
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.pill(16, -184, 25, 94, 'cream', { r: 4, rotate: 14, gloss: false });
    a.dot(40, -183, 12.4, 5, '#FFFBF0', 1, 14);
    a.dot(40, -183, 7.4, 2.8, RAMPS.cream.shade, 0.8, 14);
    a.line('M20 -150L45 -144', RAMPS.coral.base, 8);
    a.solid(roundRect(-56, -112, 112, 116, 38), 'coral', { shade: 0.09 });
    a.pill(-64, -138, 128, 38, 'turquoise', {});
    a.line('M-32 -138V-101M32 -138V-101', RAMPS.bark.base, 9);
    a.solid('M-57 -70C-58 -96 -44 -104 -24 -104H24C44 -104 58 -96 57 -70C55 -48 28 -40 0 -40C-28 -40 -55 -48 -57 -70Z', { ...RAMPS.coral, base: '#FF7C78' }, { shade: 0.1 });
    a.solid(roundRect(-36, -34, 72, 34, 15), 'wood', { shade: 0.12 });
    a.pill(-8, -56, 16, 30, 'yellow', { gloss: false });
    a.shine(-38, -84, 5, 12, 38, 0.5);
  });
  a.group(`translate(${x + 128 * s} ${y + 2 * s}) scale(${s})`, () => {
    a.shadow(8, 2, 56, 10, 0.24, '#A9552F');
    a.pill(18, -16, 62, 16, 'bark', { rotate: 12 });
    a.dot(-6, -26, 25, 25, '#D6F4F6', 0.85);
    a.ring(-6, -26, 32, 32, 9, 'yellow');
    a.line('M-20 -30C-18 -38 -12 -42 -6 -42', '#FFFFFF', 4.5, 0.8);
  });
}

/** Friendly old bones that look out of the sand. */
function fossil(a: Art, x: number, y: number, s: number) {
  const bone: Ramp = { light: '#FFFFFF', base: '#FFF1DA', deep: '#E9C79C', shade: '#BF8F66' };
  a.shadow(x + 60 * s, y + 2, 170 * s, 20 * s, 0.24, '#A9552F');
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    for (const [rx, h] of [[8, 58], [40, 70], [74, 72], [108, 62], [138, 44]]) a.tube(`M${rx} ${-h}C${rx + 30} ${-h * 0.94} ${rx + 32} ${-h * 0.4} ${rx + 20} 8`, 11, bone, { gloss: false });
    for (const [bx, by, r] of [[-22, -46, 12], [0, -58, 13], [24, -68, 14], [50, -74, 15], [78, -74, 15], [105, -68, 14], [130, -56, 12], [151, -42, 11], [168, -27, 9.5], [181, -13, 8], [191, 0, 6.5]]) a.ball(bx, by, r, r * 0.9, bone, { gloss: false, shade: 0.14 });
    a.solid('M-26 -52C-34 -84 -78 -90 -104 -70C-126 -56 -148 -48 -150 -26C-150 -12 -130 -10 -110 -10H-44C-26 -12 -22 -30 -26 -52Z', bone, { shade: 0.1 });
    a.dot(-70, -54, 14, 15, '#B98560');
    a.dot(-67, -51, 11, 12, '#9A6750');
    a.dot(-132, -38, 5, 3.6, '#B98560', 1, -20);
    a.line('M-140 -20C-116 -16 -92 -20 -64 -28', '#C99B72', 4.5);
    a.shine(-92, -72, 13, 5, -24, 0.8);
  });
}

function desert(a: Art) {
  const palmLeaf: Ramp = { light: '#C4EE7F', base: '#62C257', deep: '#2F9A58', shade: '#1B7256' };

  /* Sky: the blue of the day above, the gold of the evening below. */
  a.flat('M0 0H1600V900H0Z', a.linear([[0, '#79C4F0'], [0.16, '#A6DAF3'], [0.3, '#DDEDF0'], [0.4, '#FFEFD6'], [0.52, '#FFD9A6'], [0.68, '#FFB97C']]));
  a.dot(286, 540, 640, 330, a.radial([[0, '#FFF9DC', 1], [0.4, '#FFEDBE', 0.6], [1, '#FFE7D0', 0]]));
  a.flat('M1482 46A42 42 0 1 0 1524 108A34 34 0 1 1 1482 46Z', '#FFFFFF', 0.55);
  const puff = (x: number, y: number, k: number, circles: [number, number, number][], opacity: number) =>
    a.group(`translate(${x} ${y}) scale(${k})`, () => {
      const d = cloudShape(circles, 0);
      a.flat(d, a.linear([[0, '#FFFFFF'], [0.55, '#FFF3E2'], [1, '#FFD0A8']]));
    }, opacity);
  puff(566, 372, 1, [[0, -13, 13], [40, -26, 26], [86, -34, 34], [134, -22, 22], [176, -12, 12], [214, -8, 8]], 0.62);
  puff(948, 318, 0.9, [[0, -9, 9], [36, -16, 16], [82, -30, 30], [128, -38, 38], [176, -24, 24], [220, -12, 12]], 0.55);
  puff(20, 262, 1.1, [[0, -12, 12], [44, -28, 28], [96, -40, 40], [150, -30, 30], [198, -16, 16], [236, -9, 9]], 0.7);
  puff(690, 214, 0.66, [[0, -9, 9], [38, -20, 20], [82, -28, 28], [122, -14, 14]], 0.42);

  /* The low sun. */
  a.dot(286, 520, 108, 108, '#FFF8D6', 0.65);
  a.dot(286, 520, 70, 70, a.linear([[0, '#FFFCEA'], [1, '#FFE27C']]));

  /* Far away: a table mountain and three pyramids in the dust. */
  a.flat('M1004 600C1010 570 1026 548 1034 516C1036 506 1046 504 1060 504H1150C1164 504 1170 508 1174 518C1180 540 1192 548 1196 560C1220 556 1260 554 1282 560C1300 566 1304 586 1312 600Z', '#EFAE84');
  a.flat('M1004 600C1010 570 1026 548 1034 516C1036 506 1046 504 1060 504H1082C1066 530 1072 560 1050 600Z', '#FFD2A0');
  a.line('M1040 532H1170M1030 556H1190', '#DE9672', 4, 0.35);
  const pyramid = (x: number, top: number, half: number, lit: string, dark: string) => {
    const h = 604 - top;
    a.flat(`M${x - half} 604L${x - 4} ${top + 4}Q${x} ${top} ${x + 4} ${top + 5}L${x + half} 604Z`, lit);
    a.flat(`M${x} ${top + 1}Q${x + 2} ${top + 2} ${x + 4} ${top + 5}L${x + half} 604H${f(x + half * 0.3)}Z`, dark);
    let courses = '';
    for (let i = 1; i < 6; i++) courses += `M${f(x - (half * i) / 6 + 5)} ${f(top + (h * i) / 6)}L${f(x + half * 0.3 * (i / 6) - 5)} ${f(top + (h * i) / 6 + 2)}`;
    a.line(courses, '#EDB27C', 2.5, 0.55);
  };
  pyramid(640, 502, 116, '#FFE9BF', '#E9AA7F');
  pyramid(968, 480, 138, '#FFE7B9', '#E6A47A');
  pyramid(800, 426, 200, '#FFEDC4', '#E29A72');
  mist(a, 600, 110, '#FFDFAB', 0.95);

  /* Dunes, one behind the other: a sunny face, a cool face, and the crest between them. */
  const dune = (lit: string, cool: string, crest: string, colors: [string, string, string, string]) => {
    a.flat(lit, a.linear([[0, colors[0]], [1, colors[1]]]));
    a.flat(cool, a.linear([[0, colors[2]], [1, colors[3]]]));
    a.flat(crest, '#FFF3D4', 0.8);
  };
  dune(
    'M-20 610C150 594 330 604 470 590C600 578 700 604 800 608C930 612 1030 588 1160 576C1300 566 1460 590 1620 586V720H-20Z',
    'M1160 576C1300 566 1460 590 1620 586V720H1300C1210 676 1262 644 1222 622C1180 604 1130 602 1160 576Z',
    'M1160 576C1130 602 1180 604 1222 622C1262 644 1210 676 1300 720C1214 676 1265 643 1224 620.4C1182 602 1134 601 1160 576Z',
    ['#FFDCA2', '#F9BF82', '#E8A47A', '#F0B486'],
  );
  dune(
    'M-20 690C140 672 300 644 430 614C490 600 530 592 562 592C600 602 720 654 880 694L980 718V764H-20Z',
    'M562 592C600 602 720 654 880 694L980 718V764H610C560 740 668 718 632 686C600 658 530 638 562 592Z',
    'M562 592C530 638 600 658 632 686C668 718 560 740 610 764C566 740 673 717 636 683.6C603 655 536 636 562 592Z',
    ['#FFDC9F', '#F6BD7B', '#DE9170', '#E9A57A'],
  );
  dune(
    'M600 776C760 734 900 708 1010 658C1050 638 1076 628 1104 626C1150 634 1250 686 1400 692C1480 696 1560 686 1620 682V776Z',
    'M1104 626C1150 634 1250 686 1400 692C1480 696 1560 686 1620 682V776H1150C1100 750 1204 730 1170 696C1140 666 1072 666 1104 626Z',
    'M1104 626C1072 666 1140 666 1170 696C1204 730 1100 750 1150 776C1106 750 1209 729 1174 693.6C1143 663 1078 664 1104 626Z',
    ['#FFD694', '#F4B773', '#D98968', '#E59E72'],
  );

  /* The rock arch holds the sun like a ring. */
  const outside: Pt[] = [[36, 768], [44, 690], [30, 610], [58, 520], [70, 440], [134, 372], [226, 352], [322, 344], [410, 372], [462, 440], [470, 520], [488, 600], [478, 690], [500, 768]];
  const inside: Pt[] = [[396, 768], [380, 690], [392, 610], [376, 536], [330, 484], [268, 466], [210, 490], [176, 548], [184, 620], [170, 690], [186, 768]];
  const arch = `${smooth(outside)}${smooth(inside).replace('M', 'L')}Z`;
  a.group('translate(20 -3)', () => a.flat(arch, a.linear([[0, '#C9614C'], [1, '#B4534C']])));
  a.solid(arch, ROCK, {
    shade: 0.03,
    inside: () => {
      a.line('M20 470C120 440 200 456 280 436C360 420 430 440 500 424', '#FFC08E', 16, 0.55);
      a.line('M20 556C80 540 130 556 200 546M370 540C410 530 450 546 510 534', '#FFB681', 22, 0.5);
      a.line('M20 500C70 492 120 502 190 490M370 488C420 480 450 490 510 480', '#C85E4B', 8, 0.35);
      a.line('M20 636C80 624 130 640 200 628M370 630C420 622 450 634 510 624', '#D86F50', 14, 0.45);
      a.line('M20 700C80 690 130 704 200 694M370 694C420 688 460 700 510 690', '#FFB681', 12, 0.4);
      a.line('M120 392C200 372 300 372 420 384', '#D86F50', 9, 0.35);
      a.dot(108, 588, 13, 17, '#C25A49', 0.7);
      a.dot(111, 591, 10, 13, '#A84B49', 0.7);
      a.dot(438, 662, 9, 12, '#A84B49', 0.6);
    },
  });
  a.shine(112, 424, 34, 11, -44, 0.35);
  a.line('M262 350V296', RAMPS.bark.base, 7);
  a.flat('M264 298C282 290 292 306 314 296C308 310 310 318 314 330C292 338 282 320 264 330Z', RAMPS.turquoise.base);
  a.flat('M291 299.4C299 301 306 299.6 314 296C308 310 310 318 314 330C306 333 298 331 291 327C287 317 287 309 291 299.4Z', RAMPS.turquoise.deep, 0.5);

  /* Level sand in front, with wind ripples. */
  const front = smooth([[-20, 742], [300, 732], [700, 740], [1100, 733], [1360, 739], [1620, 732]]);
  a.flat(`${front}V920H-20Z`, a.linear([[0, '#FFDA9E'], [0.35, '#FAC784'], [1, '#EBA062']]));
  a.line(front, '#FFF0CF', 8, 0.9);
  const shade = a.linear([[0, '#C9705A', 0.42], [1, '#C9705A', 0]], 0);
  a.flat('M392 744C430 736 480 736 510 742C640 762 760 784 900 806C700 806 500 780 392 744Z', shade);
  a.flat('M40 748C80 738 150 738 190 744C300 776 420 806 560 826C380 830 160 800 40 748Z', shade);
  const wind = seeded(9);
  let dark = '';
  let bright = '';
  for (const [x, y, count] of [[560, 776, 2], [952, 766, 2], [1010, 818, 3], [318, 838, 3], [520, 868, 3], [900, 872, 3], [212, 786, 2], [1500, 858, 2]] as const) {
    for (let i = 0; i < count; i++) {
      const w = 84 + wind() * 66;
      const [sx, sy] = [round(x + i * 46 + wind() * 18), round(y + i * 11)];
      const arc = (dy: number, h: number, thin: number) => `M${sx} ${sy + dy}Q${f(sx + w * 0.42)} ${f(sy + dy - h)} ${f(sx + w)} ${sy + dy + 2}Q${f(sx + w * 0.44)} ${f(sy + dy - h + thin)} ${sx} ${sy + dy}Z`;
      dark += arc(0, 13, 7);
      bright += arc(4, 12, 6);
    }
  }
  a.flat(bright, '#FFEBC2', 0.75);
  a.flat(dark, '#D5874F', 0.42);
  const walk = along([[830, 912], [772, 850], [812, 792], [742, 752], [700, 722], [650, 700]], 21);
  walk.forEach(([x, y], i) => {
    if (i === 0 || i > 20) return;
    const [bx, by] = walk[i - 1];
    const size = 1 - i * 0.036;
    const turn = (Math.atan2((y - by) * 2.2, x - bx) * 180) / PI;
    const side = (i % 2 ? 1 : -1) * 11 * size;
    a.dot(x + side, y, 9.5 * size, 5 * size, '#CC7C50', 0.5, max(-60, min(60, turn < -90 ? turn + 180 : turn)) * 0.5);
  });

  /* A pair of cacti by the arch. */
  cactus(a, 566, 748, 0.62, { paint: 'leaf', haze: ['#FFD9A0', 0.14] });
  cactus(a, 618, 744, 0.38, { paint: 'leaf', haze: ['#FFD9A0', 0.24], flip: true });

  /* The oasis. */
  const frond = stamp(a, 'frond', (b) => {
    b.solid(frondShape(150), palmLeaf, { shade: 0.1 });
    b.line('M4 0Q70 -66 146 28', palmLeaf.light, 3.5, 0.7);
  });
  const backFrond = stamp(a, 'back', (b) => b.flat(frondShape(150), b.linear([[0, '#3FA85A'], [1, '#1F7F58']])));
  const trunk = stamp(a, 'trunk', (b) => {
    b.solid('M-22 0C-13 -90 0 -196 30 -300L52 -296C32 -200 18 -90 24 0Q0 14 -22 0Z', 'wood', {
      shade: 0.16,
      inside: () => {
        let rings = '';
        for (let i = 1; i < 11; i++) rings += `M${f(-24 + i * 4.6)} ${-i * 28}q24 10 48 -2`;
        b.line(rings, RAMPS.wood.shade, 4, 0.35);
      },
    });
  });
  const palmTree = (x: number, y: number, s: number, flip = 1) => {
    trunk(`translate(${x} ${y}) scale(${f(flip * s * 100) / 100} ${s})`);
    a.group(`translate(${f(x + flip * 41 * s)} ${f(y - 300 * s)}) scale(${s})`, () => {
      for (const [side, angle, k] of [[1, -58, 0.92], [-1, -50, 0.96], [1, 34, 0.86], [-1, 40, 0.84], [1, -14, 0.98], [-1, -10, 1]]) backFrond(`scale(${side} 1) rotate(${angle}) scale(${k})`);
      for (const [side, angle, k] of [[-1, -78, 0.8], [1, -34, 1.06], [-1, -28, 1.04], [1, 10, 1], [-1, 14, 0.98]]) frond(`scale(${side} 1) rotate(${angle}) scale(${k})`);
      for (const [cx, cy] of [[-12, 10], [13, 12], [1, 20]]) a.ball(cx, cy, 12, 12, 'bark');
    });
  };
  a.shadow(1440, 768, 260, 34, 0.24, '#A9552F');
  a.flat('M1210 752C1236 722 1290 704 1370 698C1460 690 1560 692 1640 702V776H1230C1214 772 1204 762 1210 752Z', a.linear([[0, '#B5DD72'], [0.6, '#6DBF5C'], [1, '#4FA65A']]));
  a.line('M1216 746C1244 720 1296 706 1372 699C1460 691 1560 693 1640 703', '#E0F3A0', 6, 0.7);
  palmTree(1306, 716, 0.64, -1);
  palmTree(1560, 716, 1.2);
  palmTree(1420, 718, 0.96);
  bush(a, 1492, 728, 0.6, { paint: 'forest', berries: 'coral', ground: false });
  bush(a, 1356, 723, 0.36, { paint: 'forest', ground: false });
  for (const [x, y, k] of [[1296, 722, 0.62], [1318, 722, 0.5], [1404, 726, 0.8], [1436, 726, 0.66], [1546, 726, 0.9], [1582, 727, 0.76]] as const) grass(a, x, y, k, { paint: palmLeaf });
  const shore = 'M1246 762C1254 738 1340 726 1440 726C1530 725 1600 730 1640 738V808C1540 812 1440 806 1380 802C1310 798 1240 792 1246 762Z';
  a.flat(shore, '#E0A066');
  a.clip('M1268 763C1276 744 1352 734 1442 734C1530 733 1600 738 1640 746V798C1540 802 1444 796 1386 793C1320 789 1262 786 1268 763Z', () => {
    a.flat('M1240 730H1640V810H1240Z', a.linear([[0, '#9BEBE0'], [0.4, '#45CDBF'], [1, '#169A9C']]));
    a.flat('M1400 730C1404 756 1420 774 1412 802H1446C1450 776 1438 754 1436 730ZM1566 730C1570 756 1584 774 1578 802H1616C1620 776 1610 754 1606 730Z', '#138C8F', 0.28);
    a.line('M1300 757H1360M1318 772H1348M1462 750H1506M1470 776H1520M1356 787H1384', '#FFFFFF', 5, 0.6);
    a.flat('M1536 778A24 8 0 1 0 1584 778L1562 777L1572 771A24 8 0 0 0 1536 778ZM1424 764A17 6 0 1 0 1458 764L1442 763L1450 759A17 6 0 0 0 1424 764Z', '#3E9F5A');
  });
  a.flat('M1552 772C1546 764 1550 758 1554 756C1556 760 1558 764 1558 768C1560 760 1563 755 1566 752C1570 758 1571 764 1570 768C1572 764 1576 760 1580 758C1582 764 1580 770 1572 774C1566 777 1558 777 1552 772Z', RAMPS.pink.base);
  for (const [x, h, lean] of [[1236, 74, -5], [1250, 96, 2], [1266, 66, 8]] as const) {
    a.group(`translate(${x} 790) rotate(${lean})`, () => {
      a.line(`M0 0V${-h}`, '#4C9F55', 4.5);
      a.pill(-6, -h - 12, 12, 34, 'bark', { gloss: false });
    });
  }
  grass(a, 1252, 794, 0.9, { paint: palmLeaf });
  grass(a, 1590, 812, 1.15, { paint: palmLeaf });
  rock(a, 1210, 794, 0.34, { paint: ROCK, ground: false });
  rock(a, 1518, 812, 0.44, { paint: ROCK, ground: false });

  balloon(a, 1236, 172, 0.8, 'coral', 'yellow');
  balloon(a, 470, 132, 0.46, 'turquoise', 'cream', ['#E3EEE9', 0.24]);
  balloon(a, 872, 74, 0.28, 'orange', 'cream', ['#D5E8E4', 0.38]);

  /* Stories in the sand. */
  rock(a, 34, 768, 0.62, { paint: ROCK });
  rock(a, 512, 760, 0.42, { paint: ROCK });
  explorerPack(a, 92, 876, 0.92);
  fossil(a, 1270, 878, 0.78);
  const heap: Pt[] = [[1104, 904], [1140, 882], [1200, 871], [1262, 874], [1330, 870], [1398, 875], [1450, 888], [1484, 904]];
  a.flat(`${smooth(heap)}Z`, '#EDA667');
  a.line(smooth(heap.slice(1, 7)), '#FFDDA8', 5, 0.8);
}

/* ---------- Life City ---------- */

const CITY_AIR = '#DDF2FF';

/** A striped shop awning with a scalloped edge. (x, y) is the middle of its top edge. */
function awning(a: Art, x: number, y: number, w: number, h: number, count: number, paint: Paint) {
  const r = hazed(paint);
  const step = w / count;
  a.group(`translate(${x} ${y})`, () => {
    a.flat(`M${-w * 0.47} ${h * 0.5}H${w * 0.47}V${h + step * 0.9}H${-w * 0.47}Z`, '#5B4A8A', 0.16);
    const stripe = (i: number) => {
      const from = -w / 2 + i * step;
      return `M${f(from * 0.9)} 0H${f((from + step) * 0.9)}L${f(from + step)} ${h}A${f(step / 2)} ${f(step * 0.42)} 0 0 1 ${f(from)} ${h}Z`;
    };
    const all = Array.from({ length: count }, (_, i) => stripe(i));
    a.flat(all.join(''), r.base);
    a.flat(all.filter((_, i) => i % 2).join(''), '#FFFFFF');
    a.flat(all.join(''), a.linear([[0, '#FFFFFF', 0.35], [0.4, '#FFFFFF', 0], [0.62, r.shade, 0], [1, r.shade, 0.32]]));
    bar(a, -w * 0.46, -6, w * 0.92, 11, paint);
  });
}

function city(a: Art) {
  /* Morning sky. */
  a.flat('M0 0H1600V900H0Z', a.linear([[0, '#63BCF8'], [0.28, '#9DD9FF'], [0.52, '#D3EFFF'], [0.7, '#F6FCFF']]));
  a.dot(404, 84, 460, 360, a.radial([[0, '#FFFFFF', 0.9], [0.22, '#FFFFFF', 0.5], [0.55, '#FFFFFF', 0.16], [1, '#FFFFFF', 0]]));
  a.dot(404, 84, 68, 68, '#FFFDF0', 0.7);
  a.dot(404, 84, 48, 48, a.linear([[0, '#FFF3B8'], [1, '#FFD766']]));
  const cumulus = (x: number, y: number, k: number, circles: [number, number, number][], opacity = 1) =>
    a.group(`translate(${x} ${y}) scale(${k})`, () => a.solid(cloudShape(circles, 0), { light: '#FFFFFF', base: '#FBFDFF', deep: '#CFE6FB', shade: '#A9CDF0' }, { shade: 0.1, light: [-0.5, -1.2] }), opacity);
  cumulus(1010, 150, 1, [[0, -16, 16], [38, -38, 38], [98, -56, 56], [164, -40, 40], [214, -20, 20]], 0.95);
  cumulus(606, 104, 0.62, [[0, -18, 18], [46, -40, 40], [104, -30, 30], [146, -14, 14]], 0.9);
  cumulus(690, 372, 0.8, [[0, -10, 10], [36, -26, 26], [84, -18, 18], [116, -9, 9]], 0.6);

  /* Far away: a park with a big wheel and a clock tower. */
  const far = '#B4D9F5';
  const farther = '#C9E5FA';
  a.flat('M560 660V574Q560 562 572 562H590V538Q606 512 622 538V562H646V592H668V660ZM930 660V566Q930 556 940 556H962V528Q962 518 972 518H1004Q1014 518 1014 528V580H1040V660Z', farther);
  a.line('M892 640L868 506L844 640M868 506V640', far, 7);
  for (let i = 0; i < 10; i++) {
    const [dx, dy] = [cos((i * PI) / 5) * 88, sin((i * PI) / 5) * 88];
    if (i < 5) a.line(`M${f(868 - dx)} ${f(506 - dy)}L${f(868 + dx)} ${f(506 + dy)}`, far, 2.5, 0.8);
  }
  a.line(ellipse(868, 506, 88, 88), far, 7);
  a.line(ellipse(868, 506, 60, 60), far, 3, 0.8);
  for (let i = 0; i < 10; i++) {
    const [dx, dy] = [round(868 + cos((i * PI) / 5) * 88), round(506 + sin((i * PI) / 5) * 88)];
    a.flat(`M${dx - 10} ${dy + 3}Q${dx} ${dy - 8} ${dx + 10} ${dy + 3}V${dy + 13}Q${dx + 10} ${dy + 18} ${dx + 5} ${dy + 18}H${dx - 5}Q${dx - 10} ${dy + 18} ${dx - 10} ${dy + 13}Z`, i % 2 ? '#F5B9C1' : '#FADB93');
    a.flat(roundRect(dx - 6, dy + 3, 12, 7, 2), '#F3FAFF');
  }
  a.dot(868, 506, 13, 13, '#FFFFFF');
  a.dot(868, 506, 7, 7, far);
  a.flat('M714 660V452H770V660Z', a.linear([[0, '#D5EAFA'], [1, '#B7DAF4']], 0));
  a.flat('M704 456Q704 446 714 446H770Q780 446 780 456V462H704Z', '#E9F5FE');
  a.flat('M710 446C712 418 736 412 742 386C748 412 772 418 774 446Z', '#F2B4B9');
  a.flat('M742 386C748 412 772 418 774 446H752C756 424 744 412 742 386Z', '#DE9DB0');
  a.dot(742, 496, 20, 20, '#FFFFFF');
  a.line('M742 484V496L751 502', '#8CA9D8', 3.4);
  a.flat(roundRect(730, 540, 10, 30, 5) + roundRect(746, 540, 10, 30, 5), '#97C1E8');
  mist(a, 640, 110, '#EAF7FF', 0.9);

  /* The park at the end of the street. */
  a.flat('M480 664C600 634 1000 634 1120 664V700H480Z', a.linear([[0, '#C6EBA6'], [1, '#9BD98C']]));
  const farTree = stamp(a, 'tree', (b) => roundTree(b, 0, 0, 1, { haze: [CITY_AIR, 0.46], ground: false }));
  for (const [x, y, k] of [[604, 654, 0.5], [650, 650, 0.36], [962, 650, 0.38], [1008, 655, 0.52], [806, 646, 0.3]] as const) farTree(`translate(${x} ${y}) scale(${k})`);

  /* Ground: pavement with a small road. Every line runs to the point (800, 626). */
  a.flat('M0 664H480C560 656 1040 656 1120 664H1600V900H0Z', a.linear([[0, '#FDF1E1'], [0.4, '#FBE6CF'], [1, '#F0D0B4']]));
  const lane = (k: number, y: number) => f(800 + k * (y - 626));
  const band = (from: number, to: number, y0: number, y1: number) => `M${lane(from, y0)} ${y0}H${lane(to, y0)}L${lane(to, y1)} ${y1}H${lane(from, y1)}Z`;
  a.line([[2.7, 672], [4, 678], [6, 690], [9.5, 700]].map(([k, y]) => `M${lane(-k, y)} ${y}L${lane(-k, 900)} 900M${lane(k, y)} ${y}L${lane(k, 900)} 900`).join('') + 'M0 712H640M960 712H1600M0 752H560M1040 752H1600M0 812H460M1140 812H1600', '#E6C3A5', 3, 0.5);
  a.flat(band(-1.9, 1.9, 658, 900), '#D8B9A6');
  a.flat(band(-1.86, 1.86, 657, 893), '#FFFBF3');
  a.flat(band(-1.7, 1.7, 658, 900), a.linear([[0, '#C6D5F0'], [0.45, '#AABBE3'], [1, '#93A5D6']]));
  a.flat(`M${lane(-1.7, 658)} 658H${lane(-1.58, 658)}L${lane(-1.58, 900)} 900H${lane(-1.7, 900)}Z`, '#7F90C6', 0.45);
  a.flat(band(-0.05, 0.05, 672, 682) + band(-0.05, 0.05, 694, 708) + band(-0.05, 0.05, 724, 744), '#FFFFFF', 0.85);
  a.flat(Array.from({ length: 9 }, (_, i) => band((i - 4) * 0.37 - 0.1, (i - 4) * 0.37 + 0.1, 770, 848)).join(''), '#FFFFFF', 0.9);

  /* Windows, drawn once for each distance. */
  const windowAt = (haze: number) =>
    stamp(a, `window${round(haze * 10)}`, (b) => {
      const snow = hazed('snow', [CITY_AIR, haze]);
      b.solid(roundRect(-35, -45, 70, 90, 16), snow, { shade: 0.07 });
      b.flat(roundRect(-26, -36, 52, 72, 10), b.linear([[0, mix('#CFF0FF', CITY_AIR, haze)], [1, mix('#6DB4F0', CITY_AIR, haze)]]));
      b.flat('M-26 -26Q-26 -36 -16 -36H-2C-4 -14 -14 2 -26 6ZM26 -26Q26 -36 16 -36H2C4 -14 14 2 26 6Z', mix('#FFE3B0', CITY_AIR, haze), 0.95);
      b.line('M0 -36V36M-26 2H26', snow.base, 5);
      b.flat('M-20 30L4 6H18L-6 30Z', '#FFFFFF', 0.4);
      bar(b, -41, 38, 82, 12, snow);
    });
  const [near, middle, distant] = [windowAt(0), windowAt(0.2), windowAt(0.42)];
  const flowerBox = stamp(a, 'box', (b) => {
    b.flat(blob([[-38, 4], [-40, -10], [-24, -16], [-8, -12], [8, -18], [24, -12], [40, -10], [38, 4]], 0.9), RAMPS.leaf.base);
    for (const [x, y, c] of [[-30, -10, 'coral'], [-14, -16, 'yellow'], [3, -14, 'coral'], [19, -17, 'pink'], [33, -9, 'yellow'], [-22, -2, 'pink'], [11, -4, 'coral']] as const) b.dot(x, y, 6.4, 6.4, RAMPS[c].base);
    bar(b, -41, -1, 82, 19, 'wood', 8);
  });
  /** A house front: wall, a shaded or sunny side towards the street, and a rounded roof. */
  const house = (x: number, y: number, w: number, h: number, wall: Paint, roof: Paint, top: 'gable' | 'arch', haze: number, content: () => void) => {
    const paint = hazed(wall, [CITY_AIR, haze]);
    const tiles = hazed(roof, [CITY_AIR, haze]);
    const half = w / 2;
    const side = x < 800 ? 1 : -1;
    const deep = w * 0.1;
    a.group(`translate(${x} ${y})`, () => {
      if (haze < 0.2) a.shadow(round(side * deep * 0.5 + 8), 1, round(half * 1.2), round(w * 0.05), 0.36, '#8A5870');
      a.flat(`M${side * half} 0V${-h}L${side * (half + deep)} ${f(-h + deep * 0.4)}V${f(-deep * 0.5)}Z`, side > 0 ? paint.shade : paint.light);
      if (side > 0) a.flat(`M${half} 0V${-h}L${half + deep} ${f(-h + deep * 0.4)}V${f(-deep * 0.5)}Z`, paint.deep, 0.6);
      const peak = top === 'gable' ? half * 1.02 : half * 0.9;
      a.solid(top === 'gable' ? `M${-half} 0V${-h}L0 ${f(-h - peak)}L${half} ${-h}V0Z` : `M${-half} 0V${-h}C${-half} ${f(-h - peak * 0.72)} ${f(-half * 0.56)} ${f(-h - peak)} 0 ${f(-h - peak)}C${f(half * 0.56)} ${f(-h - peak)} ${half} ${f(-h - peak * 0.72)} ${half} ${-h}V0Z`, paint, { shade: haze > 0.25 ? 0 : 0.035 });
      if (top === 'gable') {
        a.tube(`M${f(-half * 1.1)} ${f(-h + half * 0.1)}L0 ${f(-h - peak)}L${f(half * 1.1)} ${f(-h + half * 0.1)}`, w * 0.115, tiles);
      } else {
        const hood = (wide: number, high: number, low: number, from: 'M' | 'L') => {
          const k = from === 'M' ? 1 : -1;
          return `${from}${f(-half * wide * k)} ${f(-h + low)}C${f(-half * wide * k)} ${f(-h - peak * high * 0.74)} ${f(-half * wide * 0.56 * k)} ${f(-h - peak * high)} 0 ${f(-h - peak * high)}C${f(half * wide * 0.56 * k)} ${f(-h - peak * high)} ${f(half * wide * k)} ${f(-h - peak * high * 0.74)} ${f(half * wide * k)} ${f(-h + low)}`;
        };
        a.solid(`${hood(1.14, 1.24, w * 0.05, 'M')}Q${f(half * 1.12)} ${f(-h + w * 0.09)} ${f(half * 1.03)} ${f(-h + w * 0.07)}${hood(0.93, 0.86, w * 0.03, 'L')}Q${f(-half * 1.03)} ${f(-h + w * 0.11)} ${f(-half * 1.14)} ${f(-h + w * 0.05)}Z`, tiles, { shade: 0.05 });
        a.shine(f(-half * 0.74), f(-h - peak * 0.72), w * 0.1, w * 0.026, -50, 0.55);
      }
      content();
    });
  };
  const door = (x: number, w: number, h: number, paint: Paint, haze = 0) => {
    const r = hazed(paint, [CITY_AIR, haze]);
    a.flat(`M${x - w / 2 - 6} 0V${-h + w * 0.4}Q${x - w / 2 - 6} ${-h - 6} ${x} ${-h - 6}Q${x + w / 2 + 6} ${-h - 6} ${x + w / 2 + 6} ${-h + w * 0.4}V0Z`, hazed('snow', [CITY_AIR, haze]).base);
    a.solid(`M${x - w / 2} 0V${-h + w * 0.4}Q${x - w / 2} ${-h} ${x} ${-h}Q${x + w / 2} ${-h} ${x + w / 2} ${-h + w * 0.4}V0Z`, r, { shade: haze ? 0 : 0.08 });
    a.dot(x, -h * 0.66, w * 0.26, w * 0.26, mix('#BFE8FF', CITY_AIR, haze));
    a.dot(x + w * 0.3, -h * 0.36, w * 0.07, w * 0.07, RAMPS.yellow.base);
  };

  /* Left side, back to front. */
  house(520, 676, 84, 112, 'cream', 'coral', 'arch', 0.42, () => {
    distant('translate(-20 -84) scale(.34)');
    distant('translate(20 -84) scale(.34)');
    distant('translate(0 -128) scale(.3)');
    door(0, 20, 38, 'sky', 0.42);
  });
  house(424, 698, 116, 168, 'pink', 'blue', 'gable', 0.3, () => {
    middle('translate(-28 -138) scale(.46)');
    middle('translate(28 -138) scale(.46)');
    middle('translate(-28 -76) scale(.46)');
    middle('translate(28 -76) scale(.46)');
    a.dot(0, -190, 13, 13, '#F4FAFF');
    a.dot(0, -190, 9, 9, '#A9D3F5');
    door(0, 27, 50, 'yellow', 0.3);
  });
  const streetTree = stamp(a, 'street-tree', (b) => roundTree(b, 0, 0, 0.62, { haze: [CITY_AIR, 0.2] }));
  streetTree('translate(482 706)');
  house(304, 730, 158, 262, 'sky', 'blue', 'arch', 0.1, () => {
    for (const y of [-240, -154]) for (const x of [-37, 37]) middle(`translate(${x} ${y}) scale(.66)`);
    a.ring(0, -300, 19, 19, 6, 'snow');
    a.dot(0, -300, 13, 13, '#7FC1F2');
    door(-34, 42, 78, 'coral', 0.08);
    middle('translate(36 -62) scale(.66)');
    bar(a, -64, -100, 60, 11, 'yellow');
  });

  /* The bakery. */
  bar(a, 24, 246, 38, 96, 'coral', 8);
  bar(a, 17, 238, 52, 16, 'cream');
  house(96, 776, 282, 386, 'cream', 'coral', 'gable', 0, () => {
    a.ring(0, -448, 34, 34, 10, 'snow');
    a.dot(0, -448, 25, 25, a.linear([[0, '#CFF0FF'], [1, '#6DB4F0']]));
    a.line('M0 -471V-425M-23 -448H23', '#F1F5FF', 5);
    near('translate(-58 -322) scale(1.02)');
    near('translate(58 -322) scale(1.02)');
    flowerBox('translate(-58 -266)');
    flowerBox('translate(58 -266)');
    a.solid(roundRect(-126, -136, 158, 112, 14), 'wood', { shade: 0.05 });
    a.flat(roundRect(-116, -126, 138, 92, 8), a.linear([[0, '#FFF3CF'], [1, '#FFD894']]));
    bar(a, -110, -64, 126, 8, 'wood');
    a.solid(blob([[-30, -66], [-34, -88], [-12, -104], [12, -90], [12, -68]], 0.9), { light: '#FFD9A0', base: '#E8A255', deep: '#C2743A', shade: '#8E5A34' }, { shade: 0.12 });
    a.line('M-18 -96L-12 -84M-4 -98L2 -86', '#FFE6BE', 4);
    for (const [x, tilt] of [[-84, -14], [-70, 2], [-56, 16]] as const) a.pill(x - 7, -116, 14, 56, { light: '#FFD9A0', base: '#E8A255', deep: '#C2743A', shade: '#8E5A34' }, { rotate: tilt, gloss: false });
    a.flat('M-94 -78H-46L-52 -60H-88Z', RAMPS.bark.base);
    a.dot(-88, -44, 13, 9, '#E8A255');
    a.dot(-62, -44, 13, 9, '#D98F47');
    a.dot(-36, -44, 13, 9, '#E8A255');
    a.dot(-8, -44, 13, 9, '#D98F47');
    a.flat('M-112 -34L-66 -126H-44L-90 -34Z', '#FFFFFF', 0.22);
    door(82, 62, 134, 'turquoise');
    awning(a, -4, -196, 262, 46, 9, 'coral');
  });
  a.line('M250 512H290', RAMPS.ink.base, 6);
  a.line('M262 514V526M282 514V526', RAMPS.ink.base, 3);
  a.ball(272, 552, 30, 30, 'cream', { gloss: false });
  a.line('M262 566C248 556 254 538 265 541C274 544 272 556 280 566M282 566C296 556 290 538 279 541C270 544 272 556 264 566', '#C2743A', 5.4);

  /* Right side, back to front. */
  house(1080, 676, 84, 118, 'sky', 'yellow', 'gable', 0.42, () => {
    distant('translate(-20 -88) scale(.34)');
    distant('translate(20 -88) scale(.34)');
    door(0, 20, 40, 'coral', 0.42);
  });
  house(1176, 698, 116, 176, 'yellow', 'coral', 'arch', 0.32, () => {
    middle('translate(-28 -146) scale(.46)');
    middle('translate(28 -146) scale(.46)');
    middle('translate(-28 -84) scale(.46)');
    middle('translate(28 -84) scale(.46)');
    a.dot(0, -198, 13, 13, '#F4FAFF');
    a.dot(0, -198, 9, 9, '#A9D3F5');
    door(0, 27, 50, 'blue', 0.35);
  });
  streetTree('translate(1118 706)');
  house(1296, 730, 158, 250, 'coral', 'blue', 'gable', 0.12, () => {
    for (const y of [-226, -144]) for (const x of [-37, 37]) middle(`translate(${x} ${y}) scale(.64)`);
    a.ring(0, -286, 16, 16, 5, 'snow');
    a.dot(0, -286, 11, 11, '#7FC1F2');
    door(36, 42, 78, 'yellow', 0.08);
    middle('translate(-34 -60) scale(.64)');
  });

  /* The toy shop. */
  house(1506, 776, 282, 380, { light: '#D8F1FF', base: '#8CCBF7', deep: '#5AA4E6', shade: '#3B7CC4' }, 'blue', 'arch', 0, () => {
    a.ring(0, -448, 34, 34, 10, 'snow');
    a.dot(0, -448, 25, 25, a.linear([[0, '#CFF0FF'], [1, '#6DB4F0']]));
    a.line('M0 -471V-425M-23 -448H23', '#F1F5FF', 5);
    near('translate(-58 -322) scale(1.02)');
    near('translate(58 -322) scale(1.02)');
    flowerBox('translate(-58 -266)');
    flowerBox('translate(58 -266)');
    a.solid(roundRect(-34, -136, 160, 112, 14), 'snow', { shade: 0.05 });
    a.flat(roundRect(-24, -126, 140, 92, 8), a.linear([[0, '#FFF3CF'], [1, '#FFD894']]));
    bar(a, -6, -108, 8, 60, 'wood');
    bar(a, -22, -52, 40, 14, 'blue');
    bar(a, -19, -66, 34, 14, 'turquoise');
    bar(a, -15, -80, 26, 14, 'yellow');
    bar(a, -12, -94, 20, 14, 'coral');
    a.ball(52, -60, 22, 22, 'coral', { inside: () => a.flat('M46 -84C62 -72 62 -46 46 -36H62C78 -50 78 -72 62 -84Z', '#FFFFFF', 0.95) });
    bar(a, 84, -64, 26, 26, 'purple', 6);
    bar(a, 90, -89, 22, 25, 'leaf', 6);
    a.flat('M-20 -34L26 -126H48L2 -34Z', '#FFFFFF', 0.22);
    door(-82, 62, 134, 'coral');
    awning(a, 4, -196, 262, 46, 9, 'yellow');
  });

  /* The traffic light. Green: we may cross. */
  a.shadow(1266, 790, 46, 9, 0.3);
  bar(a, 1249, 560, 14, 230, 'metal');
  bar(a, 1238, 778, 36, 14, 'metal');
  a.solid(roundRect(1224, 452, 64, 156, 30), 'ink', { shade: 0.08 });
  a.dot(1256, 484, 19, 19, '#7A3557');
  a.dot(1256, 530, 19, 19, '#7D6440');
  a.dot(1256, 576, 40, 40, a.radial([[0, '#A6FFB0', 0.75], [1, '#7BEA8C', 0]]));
  a.ball(1256, 576, 19, 19, 'leaf');

  /* Lamp with hanging flowers, and the baker's bicycle. */
  const basket = stamp(a, 'basket', (b) => {
    b.line('M0 -34L-17 -2M0 -34L17 -2M0 -34V-6', RAMPS.ink.base, 2);
    b.flat(blob([[-24, 2], [-20, -11], [-6, -14], [8, -15], [21, -10], [24, 3], [15, 9], [-14, 9]], 0.9), RAMPS.leaf.base);
    for (const [x, y, c] of [[-16, -5, 'coral'], [-5, -10, 'yellow'], [7, -9, 'coral'], [17, -3, 'pink'], [-19, 5, 'pink'], [19, 6, 'yellow']] as const) b.dot(x, y, 4.6, 4.6, RAMPS[c].base);
    b.flat('M-18 2H18C17 16 8 22 0 22C-8 22 -17 16 -18 2Z', RAMPS.wood.deep);
    b.flat('M-18 2H10C9 14 4 20 -2 21.8C-9 21 -17 15 -18 2Z', RAMPS.wood.base);
  });
  a.shadow(392, 784, 44, 8, 0.28);
  bar(a, 376, 536, 11, 248, 'ink');
  bar(a, 367, 772, 29, 14, 'ink');
  a.line('M381 574H346Q340 574 340 580M381 574H416Q422 574 422 580', RAMPS.ink.base, 5);
  bar(a, 368, 540, 27, 9, 'ink');
  a.ball(381, 522, 23, 23, 'yellow');
  basket('translate(340 612)');
  basket('translate(422 612)');
  a.shadow(312, 794, 86, 9, 0.24);
  a.group('translate(262 762)', () => {
    for (const x of [0, 98]) {
      a.line(`M${x - 20} -20L${x + 20} 20M${x - 20} 20L${x + 20} -20M${x} -28V28M${x - 28} 0H${x + 28}`, '#C3CEEA', 1.8);
      a.line(ellipse(x, 0, 29, 29), RAMPS.ink.base, 6);
    }
    a.line('M0 0L28 -46H74L46 2ZM28 -46L46 2M98 0L74 -46L70 -62', RAMPS.coral.deep, 6.5);
    a.line('M-1 -1L27 -47H73L45 1ZM97 -1L73 -47L69 -63', RAMPS.coral.base, 4);
    a.line('M28 -46L24 -58M70 -62C76 -70 86 -68 88 -60', RAMPS.ink.base, 5);
    bar(a, 10, -67, 30, 11, 'bark');
    a.ball(46, 2, 7, 7, 'metal', { gloss: false });
    a.pill(84, -98, 9, 50, { light: '#FFD9A0', base: '#E8A255', deep: '#C2743A', shade: '#8E5A34' }, { rotate: -14, gloss: false });
    a.pill(97, -96, 9, 48, { light: '#FFD9A0', base: '#E8A255', deep: '#C2743A', shade: '#8E5A34' }, { rotate: 10, gloss: false });
    a.solid('M74 -62H114L108 -34Q107 -30 102 -30H86Q81 -30 80 -34Z', 'wood', { shade: 0.12, inside: () => a.line('M74 -52H114M76 -42H112', RAMPS.wood.shade, 2, 0.45) });
  });

  /* A kite that flew into a tree. */
  a.line('M1146 606C1158 622 1142 636 1154 650C1164 662 1150 674 1158 686', '#FFFFFF', 3);
  a.flat('M1140 634L1148 640L1156 634V648L1148 642L1140 648ZM1149 664L1157 670L1165 664V678L1157 672L1149 678Z', RAMPS.coral.base);
  a.solid('M1138 548L1166 574L1146 608L1116 582Z', 'yellow', { shade: 0.06, inside: () => { a.flat('M1138 548L1166 574L1140 578Z', RAMPS.coral.base); a.flat('M1140 578L1146 608L1116 582Z', RAMPS.coral.base); } });

  /* Hopscotch, drawn with chalk. */
  a.line(`${ellipse(136, 856, 25, 11)}M178 846H226L214 868H163ZM238 831H288L278 851H227ZM225 854H276L265 877H212ZM300 846H345L333 868H287Z`, '#FFFFFF', 4.5, 0.85);
  a.line('M254 841H262M240 866H249', RAMPS.pink.base, 6, 0.7);

  /* Post and flowers in the corners. */
  a.shadow(1546, 890, 70, 12, 0.3);
  bar(a, 1520, 868, 62, 26, 'coral', 9);
  a.solid('M1512 880V786C1512 744 1590 744 1590 786V880Z', 'coral', { shade: 0.08 });
  bar(a, 1505, 776, 92, 17, 'coral');
  bar(a, 1526, 806, 50, 10, 'ink');
  a.flat(roundRect(1531, 834, 40, 27, 6), '#FFFFFF');
  a.line('M1533 838L1551 850L1569 838', RAMPS.coral.base, 3.4);
  a.shine(1527, 772, 7, 13, 30, 0.6);
  a.shadow(1440, 890, 56, 10, 0.26);
  bar(a, 1402, 836, 70, 54, 'wood', 9);
  a.flat('M1431 836H1443V890H1431Z', RAMPS.turquoise.base);
  a.ball(1427, 829, 12, 8, 'turquoise', { rotate: 24, gloss: false });
  a.ball(1448, 829, 12, 8, 'turquoise', { rotate: -24, gloss: false });

  const pot = blob([[-14, 862], [-6, 818], [18, 800], [42, 812], [64, 796], [88, 820], [92, 862]], 0.9);
  a.shadow(50, 894, 74, 11, 0.28);
  a.solid(pot, 'leaf', { shade: 0.06 });
  a.solid('M-10 850H88L78 898H0Z', 'sky', { shade: 0.1 });
  bar(a, -14, 842, 106, 18, 'sky');
  for (const [x, y, c] of [[8, 826, 'coral'], [34, 818, 'yellow'], [58, 824, 'pink'], [76, 838, 'coral'], [22, 842, 'pink'], [46, 842, 'coral']] as const) {
    a.flat([0, 72, 144, 216, 288].map((t) => ellipse(f(x + cos((t * PI) / 180) * 6.4), f(y + sin((t * PI) / 180) * 6.4), 5.4, 5.4)).join(''), RAMPS[c].base);
    a.dot(x, y, 4, 4, c === 'yellow' ? '#FFFFFF' : RAMPS.yellow.base);
  }
}

/* ---------- Robotics Factory ---------- */

const STEEL: Ramp = { light: '#FFFFFF', base: '#E6ECFB', deep: '#BECAE9', shade: '#8E9CCB' };
const AIR = '#EEF4FF';

/** The outline of a gear. Teeth of gears with the same `module` fit into each other. */
function gearShape(teeth: number, module: number): string {
  const r = (teeth * module) / 2;
  const p = (radius: number, angle: number) => `${f(cos(angle) * radius)} ${f(sin(angle) * radius)}`;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const at = (i * 2 * PI) / teeth;
    const step = PI / teeth;
    d += `${i ? 'L' : 'M'}${p(r - module * 0.62, at - step * 0.62)}L${p(r + module * 0.42, at - step * 0.34)}L${p(r + module * 0.42, at + step * 0.34)}L${p(r - module * 0.62, at + step * 0.62)}`;
  }
  return `${d}Z`;
}

/** A thick toy gear with round holes. `turn` is the angle of its first tooth in degrees. */
function gear(a: Art, x: number, y: number, teeth: number, module: number, paint: Paint, turn = 0, options: { haze?: Haze; holes?: number; depth?: number } = {}) {
  const r = hazed(paint, options.haze);
  const size = (teeth * module) / 2;
  const depth = options.depth ?? module * 0.42;
  const id = a.def((key) => `<path id="${key}" d="${gearShape(teeth, module)}" stroke-width="${f(module * 0.3)}" stroke-linejoin="round"/>`);
  const cog = (color: string, dx: number, dy: number) => a.raw(`<use href="#${id}" fill="${color}" stroke="${color}" transform="translate(${f(x + dx)} ${f(y + dy)}) rotate(${f(turn)})"/>`);
  cog(r.deep, depth * 0.7, depth);
  cog(a.radial([[0, r.light], [0.5, r.base], [1, r.base]], 0.3, 0.22, 0.9), 0, 0);
  a.line(ellipse(x, y, f(size * 0.74), f(size * 0.74)), r.deep, module * 0.16, 0.5);
  a.line(`M${f(x - size * 0.62)} ${f(y - size * 0.36)}A${f(size * 0.72)} ${f(size * 0.72)} 0 0 1 ${f(x - size * 0.1)} ${f(y - size * 0.71)}`, '#FFFFFF', module * 0.3, 0.6);
  const holes = options.holes ?? 0;
  for (let i = 0; i < holes; i++) {
    const angle = ((i + 0.5) * 2 * PI) / holes + (turn * PI) / 180;
    const [hx, hy, hr] = [x + cos(angle) * size * 0.47, y + sin(angle) * size * 0.47, size * 0.135];
    a.dot(hx, hy, hr, hr, r.shade, 0.9);
    a.dot(hx + hr * 0.16, hy + hr * 0.2, hr * 0.84, hr * 0.84, r.deep);
  }
  a.dot(x + size * 0.02, y + size * 0.03, size * 0.22, size * 0.22, r.deep);
  a.dot(x, y, size * 0.2, size * 0.2, a.volume(STEEL));
  a.dot(x, y, size * 0.08, size * 0.08, r.shade);
}

function factory(a: Art) {
  /* The far wall, bright with daylight. */
  a.flat('M0 0H1600V900H0Z', a.linear([[0, '#D3DFF6'], [0.4, '#E9F0FD'], [0.72, '#F7FAFF']]));
  a.line('M0 128H1600M0 296H1600M0 464H1600M530 0V664M1070 0V664', '#C4D1EE', 3, 0.5);

  /* Round windows. The middle one is a gear. */
  const view = (cx: number, cy: number, r: number, content: () => void) => {
    a.clip(ellipse(cx, cy, r, r), () => {
      a.flat(`M${cx - r} ${cy - r}H${cx + r}V${cy + r}H${cx - r}Z`, a.linear([[0, '#8FD0FB'], [0.6, '#D6F0FF'], [1, '#FFF7E4']]));
      content();
    });
  };
  const id = a.def((key) => `<path id="${key}" d="${gearShape(18, 25)}" stroke-width="8" stroke-linejoin="round"/>`);
  a.raw(`<use href="#${id}" fill="#C2CFEC" stroke="#C2CFEC" transform="translate(806 334)"/><use href="#${id}" fill="#F3F6FE" stroke="#F3F6FE" transform="translate(800 326)"/>`);
  a.dot(800, 326, 190, 190, '#C2CFEC');
  view(800, 326, 182, () => {
    a.dot(700, 200, 200, 200, a.radial([[0, '#FFFFFF', 0.9], [1, '#FFFFFF', 0]]));
    a.flat(cloudShape([[866, 322, 14], [898, 304, 32], [944, 312, 24], [976, 324, 12]], 336), '#FFFFFF', 0.9);
    a.flat(cloudShape([[640, 390, 10], [668, 374, 26], [706, 384, 16]], 400), '#FFFFFF', 0.8);
    a.flat('M600 470C680 430 760 430 830 452C890 470 950 452 1000 436V520H600Z', '#BDE8B4');
    a.flat('M600 500C700 462 800 480 1000 470V520H600Z', '#A3DDA0');
  });
  a.line('M800 144V508M618 326H982', '#F3F6FE', 12);
  a.line(ellipse(800, 326, 78, 78), '#F3F6FE', 12);
  a.dot(800, 326, 20, 20, '#F3F6FE');
  for (const x of [452, 1148]) {
    a.dot(x + 4, 332, 92, 92, '#C2CFEC');
    a.dot(x, 326, 92, 92, '#F3F6FE');
    a.dot(x, 326, 74, 74, '#C2CFEC');
    view(x, 326, 70, () => {
      a.flat(cloudShape([[x - 40, 344, 10], [x - 12, 328, 26], [x + 26, 340, 14]], 354), '#FFFFFF', 0.9);
      a.flat(`M${x - 80} 384C${x - 30} 364 ${x + 30} 372 ${x + 80} 360V400H${x - 80}Z`, '#BDE8B4');
    });
    a.line(`M${x} 256V396M${x - 70} 326H${x + 70}`, '#F3F6FE', 9);
  }
  /* Daylight falls in from the left. */
  a.flat('M676 190L924 462L1300 760H760L640 420Z', a.linear([[0, '#FFFFFF', 0.45], [1, '#FFFFFF', 0]], 50));
  a.flat('M400 274L504 378L760 760H480L386 352Z', a.linear([[0, '#FFFFFF', 0.4], [1, '#FFFFFF', 0]], 60));

  /* The front wall opens in one big arch. */
  const arch = 'M300 668V336C300 130 530 34 800 34C1070 34 1300 130 1300 336V668';
  a.group('translate(16 14)', () => a.line(arch, '#A9B9E2', 30, 0.35));
  a.flat(`${arch}H1600V0H0V668Z`, a.linear([[0, '#BCCBEC'], [0.5, '#D3DEF5'], [1, '#E4EBFA']]));
  a.line('M0 214H282M0 440H270M1330 214H1600M1330 440H1600M150 0V664M1450 0V664', '#A9B9E2', 3, 0.45);
  a.tube(arch, 38, STEEL);
  dotted(a, 'M302 650V336C302 132 530 36 800 36C1070 36 1302 132 1302 336V650', 9, 61, '#A9B8E0');
  dotted(a, 'M300 648V334C300 130 530 34 800 34C1070 34 1300 130 1300 334V648', 5, 61, '#FFFFFF');

  /* Gears that turn each other. */
  a.shadow(98, 340, 200, 200, 0.24, '#56639A');
  a.shadow(250, 130, 130, 130, 0.2, '#56639A');
  a.shadow(278, 474, 100, 100, 0.2, '#56639A');
  gear(a, 262, 456, 8, 18, 'yellow', 9, { holes: 0 });
  gear(a, 74, 318, 18, 18, 'orange', 0, { holes: 6 });
  gear(a, 232, 108, 11, 18, 'turquoise', 4, { holes: 5 });

  /* Pipes, a valve and two gauges. */
  const flange = (x: number, y: number, w: number, h: number, paint: Paint) => a.pill(x - w / 2, y - h / 2, w, h, paint, { r: 6, gloss: false });
  a.tube('M1376 -30V150Q1376 200 1426 200H1640', 44, 'turquoise');
  flange(1376, 74, 62, 20, 'turquoise');
  flange(1500, 200, 20, 62, 'turquoise');
  a.tube('M1560 -30V60Q1560 104 1516 104H1490Q1450 104 1450 144V520', 36, 'orange');
  flange(1450, 292, 52, 18, 'orange');
  flange(1450, 452, 52, 18, 'orange');
  a.ring(1450, 372, 38, 38, 11, 'coral');
  a.line('M1450 344V400M1422 372H1478', RAMPS.coral.base, 8);
  a.ball(1450, 372, 11, 11, 'yellow', { gloss: false });
  for (const [x, y, r, tilt] of [[1546, 306, 44, 36], [1546, 400, 30, -28]] as const) {
    a.ring(x, y, r, r, r * 0.22, STEEL);
    a.dot(x, y, r * 0.78, r * 0.78, '#FFFFFF');
    a.line(`M${f(x - r * 0.5)} ${f(y + r * 0.2)}A${f(r * 0.54)} ${f(r * 0.54)} 0 0 1 ${x} ${f(y - r * 0.54)}`, RAMPS.turquoise.base, r * 0.16);
    a.line(`M${f(x + r * 0.18)} ${f(y - r * 0.5)}A${f(r * 0.54)} ${f(r * 0.54)} 0 0 1 ${f(x + r * 0.5)} ${f(y + r * 0.2)}`, RAMPS.orange.base, r * 0.16);
    a.line(`M${x} ${f(y + r * 0.1)}L${f(x + sin((tilt * PI) / 180) * r * 0.44)} ${f(y - cos((tilt * PI) / 180) * r * 0.44)}`, INK, r * 0.11);
    a.dot(x, y + r * 0.1, r * 0.11, r * 0.11, INK);
  }

  /* Floor with a soft shine and big round-cornered tiles. */
  a.flat('M0 664H1600V900H0Z', a.linear([[0, '#E3EAFA'], [0.4, '#CDD9F3'], [1, '#A7B7E0']]));
  a.flat('M0 654H1600V670H0Z', '#B7C5E8');
  a.flat('M0 654H1600V659H0Z', '#FBFCFF');
  const toEye = (x: number, y: number) => f(800 + ((x - 800) * (y - 500)) / 170);
  a.line([-300, 20, 340, 660, 940, 1260, 1580, 1900].map((x) => `M${x} 670L${toEye(x, 900)} 900`).join('') + 'M0 702H1600M0 760H1600M0 850H1600', '#8FA2D4', 3, 0.35);
  a.flat('M0 736H1600V744H0Z', '#FFB26B', 0.85);
  a.flat('M0 744H1600V747H0Z', '#C97B3C', 0.3);

  /* The conveyor belt with today's parts: rings and pillars, what else? */
  const cool: Haze = [AIR, 0.2];
  a.dot(800, 722, 720, 16, a.radial([[0, '#56639A', 0.34], [0.8, '#56639A', 0.24], [1, '#56639A', 0]]));
  for (const x of [330, 560, 800, 1040, 1270]) a.pill(x - 11, 650, 22, 74, STEEL, { r: 7, gloss: false });
  a.pill(134, 606, 1332, 58, hazed('ink', [AIR, 0.34]), { gloss: false });
  a.flat(roundRect(150, 618, 1300, 34, 17), '#DDE6F8');
  dotted(a, 'M176 635H1440', 25, 62, '#8E9CCB');
  dotted(a, 'M175 634H1440', 18, 62, '#F7F9FF');
  dotted(a, 'M176 635H1440', 7, 62, '#A9B8E0');
  a.flat(roundRect(146, 607, 1308, 7, 3.5), '#FFFFFF', 0.4);
  a.pill(338, 536, 72, 70, hazed('orange', cool), { r: 13, gloss: false });
  a.flat('M338 556H409V564H338Z', '#FFFFFF', 0.75);
  gear(a, 478, 555, 10, 9.4, hazed('turquoise', cool), 0, { depth: 3 });
  for (let i = 0; i < 6; i++) a.line(`M572 ${600 - i * 11}C590 ${606 - i * 11} 618 ${602 - i * 11} 628 ${594 - i * 11}`, i % 2 ? '#9AA9D6' : '#8393C6', 7);
  a.ring(728, 556, 50, 50, 21, hazed('blue', cool));
  a.pill(822, 506, 42, 100, hazed('yellow', cool));
  a.pill(930, 540, 80, 66, hazed('coral', cool), { r: 13, gloss: false });
  a.line(ellipse(970, 573, 15, 15), '#FFFFFF', 7, 0.85);
  gear(a, 1078, 557, 9, 9.4, hazed('yellow', cool), 10, { depth: 3 });

  /* A helpful robot arm. */
  const armPaint = hazed('orange', [AIR, 0.08]);
  a.solid('M1262 606C1262 566 1346 566 1346 606Z', STEEL, { shade: 0.14 });
  a.tube('M1304 574L1338 432', 38, armPaint);
  a.tube('M1338 432L1212 380', 30, armPaint);
  a.ball(1304, 574, 25, 25, STEEL);
  a.ball(1338, 432, 29, 29, STEEL);
  a.dot(1338, 432, 10, 10, RAMPS.turquoise.base);
  a.pill(1196, 366, 34, 56, STEEL, { r: 12, gloss: false });
  a.line('M1202 420Q1178 438 1190 462M1224 420Q1248 438 1236 462', RAMPS.metal.shade, 9);
  a.line('M1201 418Q1177 436 1189 460M1223 418Q1247 436 1235 460', RAMPS.metal.light, 5);
  a.solid('M1213 492C1186 474 1182 446 1199 442C1207 440 1212 446 1213 451C1214 446 1219 440 1227 442C1244 446 1240 474 1213 492Z', 'coral', { shade: 0.1 });
  a.shine(1198, 454, 4.5, 3, -30, 0.7);

  /* Machines at both ends of the belt. */
  a.shadow(96, 726, 150, 16, 0.3, '#56639A');
  a.solid('M-20 530H118Q160 530 160 572V724H-20Z', STEEL, { shade: 0.05, inside: () => a.flat('M-20 664H170V690H-20Z', RAMPS.turquoise.base) });
  a.solid('M-26 482H124L104 534H-26Z', 'turquoise', { shade: 0.08 });
  a.pill(-20, 468, 156, 22, 'turquoise', { gloss: false });
  a.dot(62, 602, 46, 46, '#A9B8E0');
  a.dot(60, 600, 42, 42, '#FFFFFF');
  a.dot(60, 600, 34, 34, a.linear([[0, '#9FE9F2'], [1, '#3FB9C4']]));
  gear(a, 60, 602, 8, 6.4, 'yellow', 0, { depth: 2 });
  a.flat('M34 588L60 566H72L38 606Z', '#FFFFFF', 0.45);
  for (const [y, c] of [[572, 'coral'], [600, 'yellow'], [628, 'leaf']] as const) a.ball(132, y, 9.5, 9.5, c);

  a.shadow(1520, 726, 150, 16, 0.3, '#56639A');
  a.solid('M1620 508H1452Q1410 508 1410 550V724H1620Z', STEEL, { shade: 0.05, inside: () => a.flat('M1400 664H1620V690H1400Z', RAMPS.orange.base) });
  a.pill(1420, 494, 60, 22, 'orange', { r: 7, gloss: false });
  a.solid(roundRect(1410, 578, 44, 62, 14), 'ink', { shade: 0.1 });
  a.solid(roundRect(1480, 546, 104, 74, 18), 'ink', { shade: 0.06 });
  a.line('M1494 590H1508L1518 566L1532 604L1543 584H1570', '#7DE8DA', 5);
  a.shine(1500, 558, 8, 3.4, -20, 0.5);
  a.line('M1498 642H1560', '#A9B8E0', 6);

  /* A ring of light on the floor: the place to try things out. */
  a.dot(800, 806, 336, 50, a.linear([[0, '#FFFFFF', 0.62], [1, '#FFFFFF', 0.16]]));
  a.line(ellipse(800, 806, 306, 43), '#5FD2CB', 5, 0.55);
  a.line('M560 779A306 43 0 0 1 760 763.4', '#FFFFFF', 5, 0.9);

  /* A toolbox. */
  a.shadow(150, 892, 138, 15, 0.34, '#3B4A86');
  a.group('translate(134 888)', () => {
    a.group('translate(-46 -70) rotate(-16)', () => {
      a.pill(-7, -88, 14, 100, 'metal', { gloss: false });
      a.solid('M-20 -92C-24 -108 -16 -120 -8 -124V-104H8V-124C16 -120 24 -108 20 -92C16 -78 -16 -78 -20 -92Z', 'metal', { shade: 0.14 });
    });
    a.group('translate(48 -70) rotate(13)', () => {
      a.pill(-4, -50, 8, 60, 'metal', { gloss: false });
      a.pill(-12, -106, 24, 60, 'yellow', { r: 10 });
    });
    a.group('translate(10 -70) rotate(4)', () => {
      a.pill(-7, -92, 14, 100, 'wood', { gloss: false });
      a.solid('M-30 -106C-30 -116 -22 -118 -10 -118H18Q28 -118 28 -108V-96Q28 -88 18 -88H-10C-18 -88 -20 -98 -30 -98Z', 'metal', { shade: 0.14 });
    });
    a.tube('M-54 -82V-104Q-54 -118 -40 -118H40Q54 -118 54 -104V-82', 13, 'ink', { gloss: false });
    a.solid(roundRect(-98, -78, 196, 80, 16), 'coral', { shade: 0.07 });
    a.pill(-104, -92, 208, 26, 'coral', { r: 11 });
    for (const x of [-58, 58]) a.pill(x - 11, -76, 22, 30, 'yellow', { r: 7, gloss: false });
    a.dot(0, -34, 15, 15, RAMPS.coral.deep, 0.6);
    a.dot(-1.5, -35.5, 11, 11, '#FFFFFF', 0.92);
  });

  /* Somebody waters a flower that grows in a nut. */
  a.shadow(1504, 890, 92, 13, 0.32, '#3B4A86');
  a.group('translate(1492 886)', () => {
    a.flat('M-70 -62L-36 -46V4L-62 -8Q-70 -12 -70 -20Z', RAMPS.metal.light);
    a.flat('M-36 -46H36V4H-36Z', RAMPS.metal.base);
    a.flat('M70 -62L36 -46V4L62 -8Q70 -12 70 -20Z', RAMPS.metal.deep);
    a.flat('M-70 -62L-36 -80H36L70 -62L36 -46H-36Z', STEEL.base);
    a.dot(0, -63, 34, 11, RAMPS.metal.shade);
    a.dot(1, -61, 30, 9, RAMPS.bark.deep);
    a.tube('M0 -60C-4 -90 8 -110 2 -140', 8, 'leaf', { gloss: false });
    a.solid('M0 -84C-10 -112 -36 -118 -54 -112C-50 -90 -26 -76 0 -84Z', 'leaf', { shade: 0.12 });
    a.solid('M3 -98C12 -124 34 -132 52 -128C50 -106 28 -90 3 -98Z', 'leaf', { shade: 0.12 });
    a.flat([0, 60, 120, 180, 240, 300].map((t) => ellipse(f(2 + cos((t * PI) / 180) * 17), f(-152 + sin((t * PI) / 180) * 17), 11, 11)).join(''), RAMPS.yellow.base);
    a.ball(2, -152, 11, 11, 'orange', { gloss: false });
  });
  a.shadow(1352, 888, 74, 11, 0.3, '#3B4A86');
  a.group('translate(1340 884)', () => {
    a.tube('M-34 -36C-66 -44 -64 -2 -34 -8', 9, 'orange', { gloss: false });
    a.tube('M10 -44C36 -84 56 -100 84 -104', 9, 'metal', { gloss: false });
    a.solid('M-42 0C-46 -34 -30 -52 -12 -62V-74H14V-62C32 -52 46 -34 42 0Q0 8 -42 0Z', 'orange', { shade: 0.1 });
    a.pill(-16, -84, 34, 15, 'metal', { gloss: false });
    a.shine(-21, -34, 5, 13, 24, 0.6);
  });
  a.flat('M1432 792C1438 800 1440 805 1436 809C1432 812 1426 809 1427 803C1428 799 1430 796 1432 792Z', '#6FC8F0');
  gear(a, 292, 872, 8, 7.4, 'turquoise', 12, { depth: 4 });
}

/** A row of round dots along a line: rivets, rollers, lights. */
function dotted(a: Art, d: string, size: number, gap: number, color: string) {
  a.raw(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${size}" stroke-linecap="round" stroke-dasharray="0 ${gap}"/>`);
}

/* ---------- Digital Heroes ---------- */

/** A protecting shield. (x, y) is its middle; it is 130 high at scale 1. */
function shield(a: Art, x: number, y: number, s: number, paint: Paint, haze?: Haze, tilt = 0) {
  const r = hazed(paint, haze);
  const rim = hazed('snow', haze);
  const shape = (k: number) => `M0 ${f(-64 * k)}C${f(18 * k)} ${f(-51 * k)} ${f(38 * k)} ${f(-46 * k)} ${f(57 * k)} ${f(-46 * k)}C${f(60 * k)} ${f(4 * k)} ${f(44 * k)} ${f(43 * k)} 0 ${f(66 * k)}C${f(-44 * k)} ${f(43 * k)} ${f(-60 * k)} ${f(4 * k)} ${f(-57 * k)} ${f(-46 * k)}C${f(-38 * k)} ${f(-46 * k)} ${f(-18 * k)} ${f(-51 * k)} 0 ${f(-64 * k)}Z`;
  a.dot(x, y, 120 * s, 120 * s, a.radial([[0, '#BFE3FF', 0.5], [0.5, '#A9C8FF', 0.2], [1, '#A9C8FF', 0]]));
  a.group(`translate(${x} ${y}) rotate(${tilt}) scale(${s})`, () => {
    a.solid(shape(1), rim, { shade: 0.08 });
    a.solid(shape(0.8), r, { shade: 0, inside: () => a.flat('M0 -70H70V80H0Z', r.deep, 0.55) });
    a.line('M-21 0L-5 17L23 -16', '#FFFFFF', 12);
    a.shine(-29, -27, 5, 10, 24, 0.55);
  });
}

function cyber(a: Art) {
  /* Evening: the last pink light below, the first stars above. */
  a.flat('M0 0H1600V900H0Z', a.linear([[0, '#2A2C7E'], [0.2, '#4340A8'], [0.42, '#6E60D4'], [0.58, '#A08AF0'], [0.7, '#F0BEEB']]));
  a.dot(800, 610, 900, 300, a.radial([[0, '#FFDCEB', 0.85], [0.5, '#F3C0EE', 0.4], [1, '#C9A4F4', 0]]));
  sparkles(a, [[92, 58, 3], [214, 34, 5], [338, 104, 2.6], [566, 44, 3], [610, 118, 2.4], [668, 60, 5.5], [742, 30, 2.6], [836, 74, 3], [930, 36, 5], [996, 128, 2.6], [1062, 58, 3.2], [1150, 104, 2.4], [1212, 40, 5.5], [1296, 88, 3], [1392, 48, 2.6], [1420, 150, 3], [1090, 214, 2.4], [250, 220, 2.6], [1330, 196, 2.4], [700, 164, 2.2], [902, 158, 2.4]], '#E6E9FF');
  /* A constellation: is it a padlock? */
  const lock: Pt[] = [[452, 134], [540, 129], [546, 200], [458, 205]];
  a.line('M452 134L540 129L546 200L458 205ZM468 133C461 64 522 59 524 130', '#C9D2FF', 2, 0.42);
  sparkles(a, [...lock.map(([x, y]): [number, number, number] => [x, y, 4.6]), [477, 88, 4], [504, 80, 5.2], [500, 165, 5.4]], '#FFFFFF');

  /* The heart of the city: a ring of light with a tower in it. A Zero and a One. */
  a.dot(800, 400, 420, 380, a.radial([[0, '#FFFFFF', 0.36], [0.4, '#E3D3FF', 0.28], [0.72, '#CDBAFF', 0.09], [1, '#C6B2FF', 0]]));
  a.line(ellipse(800, 396, 170, 170), '#D9CBFF', 40, 0.3);
  a.line(ellipse(800, 396, 170, 170), a.linear([[0, '#EDE6FF'], [1, '#C9B4FA']]), 22);
  a.line(ellipse(797, 392, 170, 170), '#FFFFFF', 5, 0.7);

  /* Far towers: capsules with rows of tiny lights. */
  const far = (x: number, top: number, w: number, color: string) => {
    a.flat(roundRect(x - w / 2, top, w, 700 - top, w / 2), a.linear([[0, color], [0.7, '#C5A9F3']]));
    a.flat(roundRect(x - w / 2 + w * 0.14, top + w * 0.34, w * 0.09, (640 - top) * 0.5, w * 0.05), '#FFFFFF', 0.28);
  };
  for (const [x, top, w, color] of [[470, 480, 58, '#A390F0'], [528, 520, 44, '#B09CF2'], [578, 452, 50, '#A390F0'], [632, 540, 56, '#B29FF3'], [968, 536, 54, '#B29FF3'], [1024, 462, 52, '#A390F0'], [1078, 512, 46, '#B09CF2'], [1134, 474, 60, '#A390F0'], [704, 560, 46, '#BBA8F5'], [896, 556, 46, '#BBA8F5']] as const) far(x, top, w, color);
  dotted(a, 'M462 520V640M478 520V640M578 494V640M1016 504V640M1032 504V640M1126 516V640M1142 516V640', 7, 22, '#FFF0C2');
  dotted(a, 'M528 552V640M632 576V640M968 572V640M1078 548V640M704 590V640M896 588V640', 7, 22, '#F0E4FF');
  a.flat(roundRect(763, 262, 74, 440, 37), a.linear([[0, '#F4EFFF'], [0.55, '#CBB9F9'], [1, '#C5A9F3']]));
  a.flat(roundRect(774, 290, 7, 220, 3.5), '#FFFFFF', 0.7);
  a.line('M800 262V214', '#EDE6FF', 6);
  dotted(a, 'M803 320V620', 26, 48, '#B7A0F2');
  dotted(a, 'M803 320V620', 16, 48, '#FFF3CB');

  /* Clouds. */
  const random = seeded(31);
  const bank = (y: number, size: number, colors: [string, string], opacity = 1) => {
    const circles: [number, number, number][] = [];
    for (let x = -60; x < 1700; x += size * (0.75 + random() * 0.5)) circles.push([round(x), round(y - size * random() * 0.55), round(size * (0.62 + random() * 0.42))]);
    a.group('', () => a.flat(cloudShape(circles, y + 90), a.linear([[0, colors[0]], [0.6, colors[1]]])), opacity);
  };
  bank(664, 62, ['#FBE0F4', '#D3B7F6']);

  /* Ring windows, dark and lit. */
  const lit = stamp(a, 'lit', (b) => {
    b.dot(0, 0, 40, 40, b.radial([[0, '#FFE9A0', 0.55], [1, '#FFE08A', 0]]));
    b.dot(1.5, 2, 20, 20, '#5A47C4');
    b.dot(0, 0, 20, 20, '#EDEBFF');
    b.dot(0, 0, 13.5, 13.5, b.linear([[0, '#FFF6CC'], [1, '#FFC94F']]));
  });
  const calm = stamp(a, 'calm', (b) => {
    b.dot(1.5, 2, 20, 20, '#5A47C4', 0.8);
    b.dot(0, 0, 20, 20, '#C9C8FF');
    b.dot(0, 0, 13.5, 13.5, b.linear([[0, '#8FC2FF'], [1, '#5468E0']]));
  });
  /** A capsule tower. `lights` is one letter for each window from top to bottom: L lit, d dark. */
  const tower = (x: number, top: number, w: number, paint: Paint, haze: number, columns: [number, string][], size: number, mast = 0) => {
    const r = hazed(paint, ['#9A88EE', haze]);
    if (mast) {
      a.line(`M${x} ${top + 8}V${top - mast}`, r.light, w * 0.07);
      a.dot(x, top - mast, w * 0.36, w * 0.36, a.radial([[0, '#BFF3FF', 0.8], [1, '#9BE7FF', 0]]));
      a.ball(x, top - mast, w * 0.11, w * 0.11, { light: '#FFFFFF', base: '#C6F4FF', deep: '#7CCBF0', shade: '#5AA4E6' }, { gloss: false });
    }
    a.solid(roundRect(x - w / 2, top, w, 860 - top, w / 2), r, { shade: 0.1, light: [-1, -0.25] });
    if (columns.length === 1) a.flat(roundRect(f(x - w * 0.37), f(top + w * 0.42), f(w * 0.075), f((700 - top) * 0.42), f(w * 0.04)), '#FFFFFF', 0.4);
    else a.shine(f(x - w * 0.3), f(top + w * 0.21), w * 0.045, w * 0.11, 42, 0.5);
    for (const [dx, lights] of columns) [...lights].forEach((light, i) => (light === 'L' ? lit : calm)(`translate(${f(x + dx * w)} ${f(top + w * 0.52 + i * size * 62)}) scale(${size})`));
  };

  /* The network: lines of light from mast to mast. */
  const spans: [Pt, Pt, Pt, Pt][] = [
    [[54, 68], [200, 100], [330, 240], [416, 400]],
    [[416, 400], [520, 260], [650, 196], [800, 206]],
    [[800, 206], [950, 196], [1100, 230], [1190, 374]],
    [[1190, 374], [1290, 220], [1420, 96], [1552, 58]],
  ];
  for (const [p0, p1, p2, p3] of spans) {
    const at = (t: number, k: 0 | 1) => (1 - t) ** 3 * p0[k] + 3 * (1 - t) ** 2 * t * p1[k] + 3 * (1 - t) * t * t * p2[k] + t ** 3 * p3[k];
    let length = 0;
    for (let t = 0; t < 1; t += 0.05) length += hypot(at(t + 0.05, 0) - at(t, 0), at(t + 0.05, 1) - at(t, 1));
    const d = `M${p0.join(' ')}C${[...p1, ...p2, ...p3].join(' ')}`;
    a.line(d, '#A9E8FF', 11, 0.13);
    a.line(d, '#D5F4FF', 2.6, 0.62);
    dotted(a, d, 7, f(length / round(length / 74)), '#FFFFFF');
  }
  a.dot(800, 206, 32, 32, a.radial([[0, '#FFF3B0', 0.85], [1, '#FFE08A', 0]]));
  a.ball(800, 206, 11, 11, { light: '#FFFFFF', base: '#FFF0B4', deep: '#FFD15C', shade: '#F08C1A' }, { gloss: false });

  tower(416, 440, 74, 'purple', 0.42, [[0.02, 'dLdL']], 0.72, 40);
  tower(1190, 420, 78, 'blue', 0.44, [[0.02, 'LdLd']], 0.74, 46);
  tower(338, 336, 92, 'blue', 0.34, [[0.02, 'LddL']], 0.9);
  tower(1276, 352, 90, 'purple', 0.32, [[0.02, 'dLLd']], 0.88);
  bank(716, 74, ['#E9CDF8', '#A997F2']);
  tower(180, 338, 108, 'purple', 0.1, [[-0.2, 'dLdL'], [0.22, 'LddL']], 0.8, 62);
  tower(1410, 318, 108, 'blue', 0.12, [[-0.2, 'LdLd'], [0.22, 'dLdL']], 0.8);
  tower(54, 142, 158, 'blue', 0, [[-0.2, 'dLdLdL'], [0.2, 'LddLLd']], 1.12, 74);
  tower(1552, 118, 166, 'purple', 0, [[-0.2, 'LdLddL'], [0.2, 'dLdLdd']], 1.14, 60);

  /* Small messages on their way through the network. */
  const message = (x: number, y: number, s: number, content: () => void) =>
    a.group(`translate(${x} ${y}) scale(${s})`, () => {
      a.dot(0, 0, 50, 50, a.radial([[0, '#BFF0FF', 0.5], [1, '#A9E8FF', 0]]));
      a.dot(0, 0, 30, 30, '#6E66DB', 0.9);
      a.line(ellipse(0, 0, 30, 30), '#D5F4FF', 3.5, 0.9);
      content();
      a.shine(-16, -18, 7, 3.4, -36, 0.7);
    });
  message(246, 176, 0.86, () => {
    a.flat(roundRect(-17, -11, 34, 24, 5), '#FFFFFF');
    a.line('M-15 -8L0 4L15 -8', RAMPS.coral.base, 3.4);
  });
  message(594, 254, 0.62, () => a.flat('M0 15C-17 3 -19 -13 -8 -15C-3 -16 -1 -12 0 -9C1 -12 3 -16 8 -15C19 -13 17 3 0 15Z', '#FF9FB4'));
  message(1352, 184, 0.86, () => {
    a.flat(roundRect(-17, -13, 34, 27, 5), '#FFFFFF');
    a.flat('M-13 10L-4 -3L2 5L7 0L13 10Z', RAMPS.turquoise.base);
    a.dot(6, -6, 3.6, 3.6, RAMPS.yellow.base);
  });

  /* Shields that float around the city and keep it safe. */
  shield(a, 556, 392, 0.46, 'turquoise', ['#A08AF0', 0.3], -8);
  shield(a, 1058, 372, 0.52, 'coral', ['#A08AF0', 0.3], 8);
  shield(a, 306, 268, 0.84, 'turquoise', undefined, -6);
  shield(a, 1296, 268, 0.9, 'coral', undefined, 7);

  /* The deck: a level floor of light. */
  a.flat('M0 742H1600V900H0Z', a.linear([[0, '#908BF6'], [0.4, '#6F69E3'], [1, '#4742B0']]));
  const posts = (x: number, d: string) => Array.from({ length: 16 }, (_, i) => `M${x + i * 100} ${d}`).join('');
  a.line(posts(50, '740V723'), '#7E77E6', 14);
  a.line(posts(47, '738V726'), '#BDB8FF', 4, 0.8);
  dotted(a, 'M50 719H1600', 14, 100, '#D3F6FF');
  a.flat('M0 736H1600V748H0Z', '#E8EAFF');
  a.flat('M0 748H1600V754H0Z', '#5A52CB', 0.5);
  a.dot(800, 806, 380, 56, a.radial([[0, '#C9D9FF', 0.62], [0.6, '#A9B8FF', 0.34], [1, '#A9B8FF', 0]]));
  a.line(ellipse(800, 806, 300, 42), '#BDF1FF', 5, 0.8);
  a.line(ellipse(800, 806, 250, 34), '#D9D4FF', 2.6, 0.5);
  const circuit = 'M498 806H400L360 834H190M360 782H300L268 770H96M1102 806H1200L1240 834H1410M1240 782H1300L1332 770H1504M700 847L672 872H560M900 847L928 872H1040';
  a.line(circuit, '#C7C6FF', 3.4, 0.5);
  a.line([[180, 834], [370, 782], [1420, 834], [1230, 782], [550, 872], [1050, 872]].map(([x, y]) => ellipse(x, y, 10, 5)).join(''), '#C7F2FF', 3.4, 0.75);

  /* Trees of light: a ring on a pillar. */
  const ringTree = (x: number, y: number, s: number, paint: Paint) => {
    a.shadow(x + 8 * s, y, 44 * s, 9 * s, 0.4, '#2A2C7E');
    a.group(`translate(${x} ${y}) scale(${s})`, () => {
      a.pill(-8, -112, 16, 114, 'snow', { gloss: false });
      a.dot(0, -152, 92, 92, a.radial([[0, '#C9F3FF', 0.5], [1, '#C9F3FF', 0]]));
      a.ring(0, -152, 50, 50, 20, paint);
      a.ball(0, -152, 12, 12, { light: '#FFFFFF', base: '#FFF0B4', deep: '#FFD15C', shade: '#F08C1A' }, { gloss: false });
    });
  };
  ringTree(312, 764, 0.78, 'pink');
  ringTree(204, 776, 1.06, 'turquoise');
  ringTree(1296, 764, 0.82, 'turquoise');
  ringTree(1404, 778, 1.1, 'pink');

  /* Crystals and clouds in the corners. */
  crystal(a, 66, 846, 1.35, { paint: 'blue', ground: false });
  crystal(a, 1520, 850, 1.45, { paint: 'purple', ground: false });
  const puff: Ramp = { light: '#FFFFFF', base: '#F1E2FD', deep: '#C5AFF6', shade: '#A08AF0' };
  a.solid(cloudShape([[-20, 868, 50], [44, 850, 60], [120, 858, 46], [176, 876, 34], [224, 894, 24]], 930), puff, { shade: 0.1, light: [-0.4, -1.2] });
  a.solid(cloudShape([[1368, 896, 24], [1416, 878, 34], [1478, 860, 48], [1556, 846, 58], [1630, 860, 50]], 930), puff, { shade: 0.1, light: [-0.4, -1.2] });
}

/* ---------- My Classroom ---------- */

/** A paper garland: little flags on a string that hangs between two points. */
function garland(a: Art, from: Pt, to: Pt, sag: number, count: number, colors: string[], size: number) {
  const mid: Pt = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag * 2];
  const at = (t: number): Pt => [(1 - t) ** 2 * from[0] + 2 * (1 - t) * t * mid[0] + t * t * to[0], (1 - t) ** 2 * from[1] + 2 * (1 - t) * t * mid[1] + t * t * to[1]];
  const flags = colors.map(() => '');
  let shade = '';
  for (let i = 0; i < count; i++) {
    const [x0, y0] = at((i + 0.1) / count);
    const [x1, y1] = at((i + 0.9) / count);
    const angle = Math.atan2(y1 - y0, x1 - x0);
    const tip: Pt = [(x0 + x1) / 2 - sin(angle) * size, (y0 + y1) / 2 + cos(angle) * size];
    const p = ([x, y]: Pt, [tx, ty]: Pt, k: number) => `${f(x + (tx - x) * k)} ${f(y + (ty - y) * k)}`;
    flags[i % colors.length] += `M${f(x0)} ${f(y0)}L${p([x0, y0], tip, 0.86)}Q${f(tip[0])} ${f(tip[1])} ${p([x1, y1], tip, 0.86)}L${f(x1)} ${f(y1)}Z`;
    shade += `M${f((x0 + x1) / 2)} ${f((y0 + y1) / 2)}L${p([(x0 + x1) / 2, (y0 + y1) / 2], tip, 0.93)}Q${f(tip[0])} ${f(tip[1])} ${p([x1, y1], tip, 0.86)}L${f(x1)} ${f(y1)}Z`;
  }
  flags.forEach((d, i) => a.flat(d, colors[i]));
  a.flat(shade, '#A9324F', 0.1);
  a.line(`M${from[0]} ${from[1]}Q${f(mid[0])} ${f(mid[1])} ${to[0]} ${to[1]}`, '#FFFFFF', 4);
}

function classroom(a: Art) {
  const wood: Ramp = { light: '#FFE3B8', base: '#EDBE84', deep: '#CC8E55', shade: '#9A6240' };

  /* A warm wall with coral panels below. */
  a.flat('M0 0H1600V680H0Z', a.linear([[0, '#FFE9D8'], [0.5, '#FFF5E8'], [1, '#FFEBDB']]));
  dotted(a, 'M40 60H1600M40 180H1600M40 300H1600M40 420H1600', 9, 120, '#FFE0CC');
  dotted(a, 'M100 120H1600M100 240H1600M100 360H1600M100 480H1600', 9, 120, '#FFE0CC');
  a.flat('M0 548H1600V680H0Z', a.linear([[0, '#FFB4A6'], [1, '#FF978E']]));
  let panels = '';
  for (let x = -40; x < 1600; x += 164) panels += roundRect(x + 12, 580, 140, 68, 18);
  a.flat(panels, '#FFC3B6', 0.75);
  a.line(panels, '#F4867F', 3, 0.45);
  a.flat('M0 540H1600V556H0Z', '#FFF7EE');
  a.flat('M0 556H1600V561H0Z', '#D9606A', 0.28);

  a.flat('M0 0H1600V680H0Z', a.linear([[0, '#F08A6A', 0], [0.6, '#F08A6A', 0], [1, '#F08A6A', 0.16]], 0));
  a.dot(236, 300, 460, 400, a.radial([[0, '#FFFFFF', 0.85], [0.5, '#FFFDF4', 0.5], [1, '#FFFBEF', 0]]));

  /* The big window and the garden behind it. */
  const pane = 'M66 520V250C66 150 142 100 230 100C318 100 394 150 394 250V520Z';
  a.shadow(246, 330, 230, 270, 0.16, '#E0785F');
  a.solid('M44 528V250C44 134 130 78 230 78C330 78 416 134 416 250V528Z', 'snow', { shade: 0.03 });
  a.clip(pane, () => {
    a.flat('M60 90H400V530H60Z', a.linear([[0, '#86CDFA'], [0.6, '#D6F1FF'], [1, '#F6FCF0']]));
    a.dot(130, 150, 190, 190, a.radial([[0, '#FFFFFF', 0.95], [0.4, '#FFFBE6', 0.5], [1, '#FFFFFF', 0]]));
    a.flat(cloudShape([[262, 214, 12], [288, 200, 26], [326, 208, 18], [350, 216, 10]], 226), '#FFFFFF', 0.9);
    a.flat('M40 440C130 400 220 420 300 404C350 396 400 400 420 404V540H40Z', '#BFE79B');
    roundTree(a, 330, 470, 1.05, { haze: ['#E6F6E4', 0.24], ground: false });
    roundTree(a, 120, 492, 1.5, { haze: ['#E6F6E4', 0.1], ground: false, fruit: 'coral' });
    roundTree(a, 232, 462, 0.7, { haze: ['#E6F6E4', 0.38], ground: false });
    a.flat('M40 486C140 456 300 470 420 456V540H40Z', '#93D47C');
  });
  a.line('M230 100V520M66 300H394', '#F1F5FF', 13);
  a.line('M236 106V294M236 306V516M72 306H224M242 306H388', '#C9D6F2', 3, 0.7);
  a.flat('M92 520L232 300H284L144 520ZM250 252L322 140H346L262 270Z', '#FFFFFF', 0.24);
  a.pill(24, 514, 412, 26, 'snow', { r: 11 });

  /* The board: empty, waiting for an idea. */
  a.shadow(812, 362, 370, 250, 0.2, '#E0785F');
  a.solid(roundRect(492, 150, 616, 374, 26), wood, { shade: 0.022 });
  a.flat(roundRect(512, 170, 576, 334, 14), a.linear([[0, '#74C5A3'], [0.55, '#5BB091'], [1, '#4B9F85']], 62));
  a.flat('M512 184Q512 170 526 170H1074Q1088 170 1088 184H538Q524 184 524 198V504Q512 504 512 490Z', '#2B7466', 0.35);
  const chalk = a.radial([[0, '#FFFFFF', 0.15], [0.55, '#FFFFFF', 0.07], [1, '#FFFFFF', 0]]);
  a.dot(716, 404, 176, 62, chalk, 1, -12);
  a.dot(930, 282, 132, 52, chalk, 1, -12);
  a.flat('M560 504L800 170H884L644 504ZM682 504L922 170H948L708 504Z', '#FFFFFF', 0.06);
  a.pill(540, 516, 520, 20, wood, { gloss: false });
  for (const [x, w, c] of [[602, 34, '#FFFFFF'], [646, 26, '#FFE08A'], [682, 30, '#FFB3A9'], [886, 28, '#A8E4F2']] as const) {
    a.flat(roundRect(x, 507, w, 10, 5), c);
    a.flat(roundRect(x, 512.5, w, 4.5, 2.2), '#B98A6A', 0.25);
  }
  a.pill(930, 494, 66, 23, 'turquoise', { r: 7, gloss: false });
  a.flat('M933 509H993V513Q993 517 989 517H937Q933 517 933 513Z', '#FFF3DC');

  /* Two drawings by the children: a tree in the sun, and a house. */
  const drawing = (x: number, y: number, tilt: number, content: () => void) =>
    a.group(`translate(${x} ${y}) rotate(${tilt})`, () => {
      a.flat(roundRect(-31, -37, 66, 80, 5), '#D98A72', 0.28);
      a.flat(roundRect(-33, -40, 66, 80, 5), '#FFFFFF');
      content();
      a.dot(0, -36, 5, 5, RAMPS.coral.base);
    });
  drawing(1152, 226, -4, () => {
    a.line('M-7 6V27', RAMPS.bark.base, 6);
    a.dot(-7, -2, 15, 14, RAMPS.leaf.base);
    a.dot(-12, -4, 2.6, 2.6, RAMPS.coral.base);
    a.dot(-2, 3, 2.6, 2.6, RAMPS.coral.base);
    a.dot(18, -20, 7, 7, RAMPS.yellow.base);
    a.line('M-26 31C-10 27 8 33 26 29', RAMPS.leaf.deep, 5);
  });
  drawing(1150, 334, 5, () => {
    a.flat('M-17 4H17V28H-17Z', '#8FD3FF');
    a.flat('M-24 5L0 -17L24 5Z', RAMPS.coral.base);
    a.flat('M-5 14H5V28H-5Z', '#FFFFFF');
    a.line('M-26 30H26', RAMPS.leaf.base, 5);
  });

  /* Floor of long wooden boards. */
  a.flat('M0 680H1600V900H0Z', a.linear([[0, '#F6D2A2'], [0.4, '#EFC08A'], [1, '#DDA067']]));
  const plank = (x: number, y: number) => f(800 + ((x - 800) * (y - 430)) / 250);
  a.line(Array.from({ length: 31 }, (_, i) => -750 + i * 100).map((x) => `M${x} 682L${plank(x, 900)} 900`).join(''), '#C98A55', 3, 0.4);
  const joint = seeded(12);
  a.line(Array.from({ length: 30 }, (_, i) => {
    const y = round(696 + joint() * 190);
    return `M${plank(-750 + i * 100, y)} ${y}H${plank(-650 + i * 100, y)}`;
  }).join(''), '#C98A55', 3, 0.4);
  a.flat('M0 662H1600V684H0Z', '#FFF7EE');
  a.flat('M0 684H1600V690H0Z', '#A9614A', 0.22);

  /* Paper garlands, and a clock between them. */
  const paper = ['#FF7F7B', '#FFC845', '#3CC4B4', '#8CCBF7', '#7CCB62'];
  garland(a, [-30, 20], [452, 34], 42, 9, paper, 42);
  garland(a, [452, 34], [758, 54], 24, 6, ['#FFC845', '#3CC4B4', '#8CCBF7', '#7CCB62', '#FF7F7B'], 36);
  garland(a, [842, 54], [1148, 34], 24, 6, ['#FFC845', '#FF7F7B', '#7CCB62', '#8CCBF7', '#3CC4B4'], 36);
  garland(a, [1148, 34], [1630, 20], 42, 9, paper, 42);
  for (const x of [452, 1148]) a.ball(x, 34, 9, 9, 'coral', { gloss: false });
  a.shadow(806, 98, 62, 60, 0.22, '#E0785F');
  a.ring(800, 90, 48, 48, 11, 'coral');
  a.dot(800, 90, 38, 38, '#FFFFFF');
  dotted(a, ellipse(800, 90, 29, 29), 5, 15.2, '#C9D3EE');
  a.line('M800 90V68M800 90L816 98', INK, 5);
  a.dot(800, 90, 4.5, 4.5, RAMPS.coral.base);

  /* On the window sill: a bean that climbs its stick, and a cactus. */
  const pot = (x: number, y: number, w: number, h: number, paint: Paint) => {
    a.solid(`M${x - w * 0.42} ${y - h * 0.8}H${x + w * 0.42}L${f(x + w * 0.32)} ${y - 4}Q${f(x + w * 0.31)} ${y} ${f(x + w * 0.26)} ${y}H${f(x - w * 0.26)}Q${f(x - w * 0.31)} ${y} ${f(x - w * 0.32)} ${y - 4}Z`, paint, { shade: 0.1 });
    a.pill(x - w / 2, y - h, w, h * 0.3, paint, { gloss: false });
  };
  a.group('translate(66 0)', () => {
    a.line('M112 484V372', RAMPS.wood.deep, 5);
    a.line('M108 484C96 466 128 452 114 436C100 420 126 410 114 394C106 384 112 376 118 370', RAMPS.leaf.deep, 4.5);
    a.flat('M118 452C132 436 148 438 156 444C150 458 134 462 118 452ZM108 428C94 414 78 418 72 426C80 438 96 440 108 428ZM118 404C130 388 146 390 152 396C148 408 132 412 118 404ZM114 372C104 358 90 360 84 366C90 378 104 380 114 372Z', RAMPS.leaf.base);
    pot(112, 516, 58, 44, 'coral');
  });
  cactus(a, 338, 486, 0.42, { paint: 'leaf', ground: false });
  pot(338, 516, 54, 40, 'yellow');

  /* School bags under the window. */
  const bag = (x: number, y: number, k: number, paint: Paint, pocket: Paint) => {
    a.shadow(x + 10 * k, y, 70 * k, 11 * k, 0.3, '#8E4A34');
    a.group(`translate(${x} ${y}) scale(${k})`, () => {
      a.line('M-14 -112C-14 -132 14 -132 14 -112', hazed(paint).deep, 8);
      a.solid('M-50 -8V-66C-50 -100 -30 -116 0 -116C30 -116 50 -100 50 -66V-8Q50 2 40 2H-40Q-50 2 -50 -8Z', paint, { shade: 0.08 });
      a.line('M-36 -66C-36 -90 -20 -98 0 -98C20 -98 36 -90 36 -66', hazed(paint).deep, 3.5, 0.6);
      a.solid(roundRect(-35, -52, 70, 46, 16), pocket, { shade: 0.1 });
      a.line('M-24 -36H24', hazed(pocket).deep, 3.5, 0.7);
      a.pill(12, -40, 7, 17, 'snow', { gloss: false });
      a.shine(-32, -84, 5, 12, 30, 0.5);
    });
  };
  bag(388, 712, 0.92, 'turquoise', 'yellow');
  bag(296, 722, 1.02, 'coral', { light: '#FFE9C2', base: '#FFC98B', deep: '#EE9A5A', shade: '#C9713A' });

  /* The bookshelf. */
  a.shadow(1382, 694, 210, 15, 0.34, '#8E4A34');
  a.shadow(1396, 500, 214, 220, 0.18, '#D9606A');
  a.solid(roundRect(1204, 314, 348, 376, 18), wood, { shade: 0.03 });
  a.flat(roundRect(1222, 332, 312, 104, 8) + roundRect(1222, 450, 312, 104, 8) + roundRect(1222, 568, 312, 104, 8), '#BC8052');
  a.flat('M1222 340Q1222 332 1230 332H1526Q1534 332 1534 340V350H1222ZM1222 458Q1222 450 1230 450H1526Q1534 450 1534 458V468H1222ZM1222 576Q1222 568 1230 568H1526Q1534 568 1534 576V586H1222Z', '#7F4A33', 0.35);
  const spines: Record<string, string> = {};
  let bands = '';
  let gleam = '';
  const colors = ['#FF6B6B', '#FBBF24', '#14B8A6', '#5CC45A', '#4C86F5', '#FF8FBC', '#FFF3DC', '#FF9640'];
  const books = (x: number, base: number, list: readonly (readonly [number, number, number])[]) => {
    let left = x;
    for (const [w, h, c] of list) {
      const color = colors[c];
      spines[color] = (spines[color] ?? '') + roundRect(left, base - h, w - 1.5, h, 4);
      gleam += roundRect(left + 3, base - h + 6, 3, h - 14, 1.5);
      bands += `M${left + 1} ${base - h + 16}h${w - 4}v5h${4 - w}ZM${left + 1} ${base - 18}h${w - 4}v5h${4 - w}Z`;
      left += w;
    }
  };
  books(1230, 436, [[22, 84, 0], [18, 74, 6], [26, 88, 2], [16, 78, 1], [22, 70, 4], [18, 86, 7]]);
  books(1390, 554, [[24, 86, 4], [18, 76, 5], [22, 82, 1], [18, 90, 3], [26, 74, 0], [18, 84, 6]]);
  books(1230, 672, [[18, 76, 3], [24, 88, 7], [20, 80, 5], [18, 72, 6], [26, 84, 4], [16, 78, 0], [20, 88, 1]]);
  for (const [color, d] of Object.entries(spines)) a.flat(d, color);
  a.flat(bands, '#7F2F4F', 0.16);
  a.flat(gleam, '#FFFFFF', 0.45);
  a.group('translate(1376 435) rotate(-13)', () => {
    a.flat(roundRect(-1, -82, 20, 82, 4), RAMPS.purple.base);
    a.flat(roundRect(2, -76, 3.4, 68, 1.7), '#FFFFFF', 0.45);
  });
  a.ball(1476, 408, 27, 27, 'yellow', { inside: () => a.flat('M1468 378C1488 392 1488 424 1468 438H1486C1506 422 1506 394 1486 378Z', RAMPS.coral.base) });
  a.pill(1424, 388, 15, 48, 'turquoise', { r: 5, gloss: false });
  for (const [x, y, c, hole] of [[1238, 486, 'coral', '#8C3350'], [1392, 604, 'turquoise', '#0B5F68']] as const) {
    a.solid(`M${x + 4} ${y + 10}H${x + 126}L${x + 120} ${y + 60}Q${x + 119} ${y + 68} ${x + 111} ${y + 68}H${x + 19}Q${x + 11} ${y + 68} ${x + 10} ${y + 60}Z`, c, { shade: 0.08 });
    a.pill(x, y, 130, 19, c, { r: 8, gloss: false });
    a.flat(roundRect(x + 46, y + 30, 38, 13, 6.5), hole, 0.85);
    a.flat(roundRect(x + 48, y + 40, 34, 3.5, 1.7), '#FFFFFF', 0.35);
  }

  /* On top: a globe, a plant that likes to climb down, and a paper plane that landed here. */
  a.pill(1244, 304, 62, 12, 'bark', { gloss: false });
  a.line('M1275 306V292M1301 206A54 54 0 0 1 1275 294A54 54 0 0 1 1236 278', RAMPS.wood.shade, 7);
  a.ball(1274, 238, 46, 46, 'sky', {
    inside: () => a.flat('M1232 214C1244 200 1262 196 1270 204C1280 212 1262 222 1264 232C1266 244 1250 248 1244 238C1240 230 1228 228 1232 214ZM1288 214C1300 206 1316 214 1322 228C1324 246 1312 262 1300 260C1288 256 1296 244 1288 236C1282 230 1280 220 1288 214ZM1252 262C1262 254 1278 258 1282 268C1280 280 1262 286 1254 278C1250 272 1248 266 1252 262Z', RAMPS.leaf.base),
  });
  a.shadow(1370, 313, 38, 5, 0.3, '#8E4A34');
  a.group('translate(-18 0)', () => {
    a.flat('M1376 296L1430 262L1384 316Z', '#4C9BE0');
    a.flat('M1338 288L1430 262L1376 296Z', '#BFE6FF');
    a.flat('M1384 316L1430 262L1398 304Z', '#8CCBF7');
    a.flat('M1376 296L1430 262L1386 303Z', '#2F7DCB', 0.5);
  });
  type Leaf = readonly [x: number, y: number, turn: number, size: number];
  const leaves = (list: readonly Leaf[], color: string, rib = '') => {
    const place = (shape: string) => list.map(([x, y, turn, size]) => {
      const [c, n] = [cos((turn * PI) / 180) * size, sin((turn * PI) / 180) * size];
      return shape.replace(/(-?\d+) (-?\d+)/g, (_, px: string, py: string) => `${f(x + Number(px) * c - Number(py) * n)} ${f(y + Number(px) * n + Number(py) * c)}`);
    }).join('');
    a.flat(place('M0 0C-14 -4 -20 -18 -12 -28C0 -28 10 -16 0 0Z'), color);
    if (rib) a.line(place('M-2 -4L-9 -21'), rib, 2.4, 0.6);
  };
  const { light: fresh, base: green, deep: dark } = RAMPS.leaf;
  a.line('M1500 280C1530 262 1556 280 1558 320C1560 356 1544 372 1552 404C1558 430 1548 444 1552 462M1500 280C1524 286 1528 318 1522 344C1518 362 1526 372 1522 388', dark, 4);
  leaves([[1544, 292, 60, 1], [1562, 322, 120, 1.1], [1550, 352, 10, 1], [1556, 384, 130, 1.1], [1552, 414, 20, 0.95], [1554, 444, 140, 0.95], [1552, 460, 185, 0.9], [1526, 312, 130, 0.95], [1520, 346, 20, 0.95], [1524, 372, 130, 0.85], [1522, 386, 185, 0.85]], a.linear([[0, '#79D266'], [1, green]]), dark);
  leaves([[1470, 268, -52, 1.5], [1480, 254, -24, 1.6], [1494, 248, 4, 1.7], [1508, 254, 34, 1.5], [1516, 268, 62, 1.5], [1462, 276, -84, 1.3]], a.linear([[0, green], [1, dark]]));
  a.dot(1494, 270, 27, 20, dark);
  leaves([[1478, 276, -66, 1.5], [1486, 268, -34, 1.6], [1497, 266, -2, 1.7], [1506, 270, 30, 1.6], [1512, 278, 70, 1.5]], a.linear([[0, fresh], [0.7, green]]), dark);
  pot(1494, 314, 62, 44, 'yellow');

  /* A round rug, the place to stand and play. */
  a.dot(806, 814, 372, 66, '#A9614A', 0.24);
  a.dot(800, 808, 364, 62, '#D9606A');
  a.dot(800, 802, 364, 62, '#FF8F8A');
  dotted(a, ellipse(800, 802, 341, 57.5), 6, 26, '#FFD9CB');
  a.dot(800, 802, 318, 53, '#FFE3CE');
  a.dot(800, 802, 296, 49, '#FFB39F');
  a.dot(800, 802, 232, 38, '#FFE9D6');
  a.dot(800, 802, 212, 34.5, '#FFD08A');
  a.dot(800, 802, 130, 21, '#FFE9D6');

  /* Sunlight through the panes of the window. */
  const patch = (u: number, y0: number, y1: number) => {
    const at = (x: number, y: number) => `${f(x + (y - 706) * 0.9)} ${y}`;
    return `M${at(430 + u * 158, y0)}L${at(576 + u * 158, y0)}L${at(576 + u * 158 + (y1 - y0) * 0.16, y1)}L${at(430 + u * 158, y1)}Z`;
  };
  a.flat(patch(0, 706, 762) + patch(1, 706, 762) + patch(0, 773, 856) + patch(1.06, 773, 856), a.linear([[0, '#FFFBDD', 0.62], [1, '#FFF6CC', 0.34]]));

  /* Corners: a big plant, and a pile of books with an apple. */
  a.shadow(96, 894, 118, 14, 0.36, '#8E4A34');
  const big: Ramp = { light: '#A6E07E', base: '#46B565', deep: '#258A5B', shade: '#17614F' };
  const leaf = stamp(a, 'leaf', (b) => {
    b.solid('M0 0C-44 -20 -66 -74 -52 -128C-42 -166 -16 -190 0 -204C16 -190 42 -166 52 -128C66 -74 44 -20 0 0Z', big, { shade: 0.06, inside: () => b.flat('M0 10V-210C20 -190 46 -166 60 -128C70 -74 44 -20 0 10Z', big.deep, 0.42) });
    b.line('M0 -4V-186M0 -44L-34 -72M0 -44L34 -72M0 -84L-38 -114M0 -84L38 -114M0 -124L-28 -150M0 -124L28 -150', big.light, 3.6, 0.55);
  });
  a.line('M84 830C80 770 50 740 30 700M88 830C92 760 96 720 104 660M92 830C104 780 132 760 160 734M86 830C70 800 30 790 6 780', big.shade, 8);
  leaf('translate(6 786) rotate(-62) scale(.6)');
  leaf('translate(30 706) rotate(-28) scale(.82)');
  leaf('translate(158 738) rotate(33) scale(.62)');
  leaf('translate(104 668) rotate(12) scale(.9)');
  leaf('translate(120 790) rotate(76) scale(.5)');
  pot(88, 896, 118, 84, 'yellow');

  a.shadow(1500, 892, 128, 14, 0.36, '#8E4A34');
  a.pill(1404, 862, 178, 30, 'turquoise', { r: 9, gloss: false });
  a.flat(roundRect(1424, 867, 158, 20, 5), '#FFF7E8');
  a.line('M1430 874H1580M1430 881H1580', '#E5CFB0', 2, 0.8);
  a.pill(1416, 834, 160, 29, 'purple', { r: 9, gloss: false });
  a.flat(roundRect(1416, 839, 142, 19, 5), '#FFF7E8');
  a.line('M1418 846H1552M1418 852H1552', '#E5CFB0', 2, 0.8);
  a.pill(1410, 808, 166, 27, 'coral', { r: 9, gloss: false });
  a.flat(roundRect(1428, 813, 148, 17, 5), '#FFF7E8');
  a.line('M1434 821H1574', '#E5CFB0', 2, 0.8);
  a.tube('M1494 748C1493 736 1496 728 1503 720', 6, 'bark', { gloss: false });
  a.solid('M1498 734C1506 720 1524 718 1535 727C1527 740 1510 744 1498 734Z', 'leaf');
  a.solid('M1494 747C1504 736 1528 736 1536 756C1544 780 1530 811 1511 811C1503 811 1500 808 1494 808C1488 808 1485 811 1477 811C1458 811 1444 780 1452 756C1460 736 1484 736 1494 747Z', 'red', { shade: 0.085 });
  a.shine(1466, 766, 6, 12, 22, 0.75);
}

export default [
  background('bg-studio', studio),
  background('bg-desert', desert),
  background('bg-city', city),
  background('bg-factory', factory),
  background('bg-cyber', cyber),
  background('bg-classroom', classroom),
];
