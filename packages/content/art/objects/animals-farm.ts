/**
 * Farm animals and pets.
 * The helpers at the top are shared with the small animals.
 */
import { object } from '../define.ts';
import { ellipse, INK, mix, pathBox, RAMPS, roundRect, type Art, type Paint, type Ramp } from '../../../art/src/kit.ts';

export type Point = [x: number, y: number];
/** A place on a spine and how far the form reaches to each side of it. */
export type Joint = [x: number, y: number, half: number];

const round = (value: number) => Math.round(value * 10) / 10;
const rampFor = (paint: Paint): Ramp => (typeof paint === 'string' ? RAMPS[paint] : paint);

/** A solid whose core shade is `px` wide, so that the big and the small parts of one animal match. */
export function mass(a: Art, d: string, paint: Paint, px: number, inside?: () => void) {
  const { w, h } = pathBox(d);
  a.solid(d, paint, { shade: px / Math.min(w, h), inside });
}

/** Fur of a second colour: it takes the light and the shade of the whole form `d`. Use it inside that mass. */
export function coat(a: Art, d: string, areas: string, paint: Paint, px: number) {
  a.clip(areas, () => mass(a, d, paint, px));
}

/** The shadow that `parts` throw on the mass behind them. `at` is the transform of the parts. Use it inside the mass. */
export function cast(a: Art, at: string, parts: string[], paint: Paint, opacity = 0.55, dx = 9, dy = 20) {
  a.group(
    '',
    () => {
      for (const reach of [0.5, 1])
        a.group(`translate(${dx * reach} ${dy * reach}) ${at}`, () => {
          for (const d of parts) a.flat(d, rampFor(paint).deep);
        });
    },
    opacity,
  );
}

/** The same fur on the side turned away from us. */
export function far(paint: Paint, amount = 0.7): Ramp {
  const r = rampFor(paint);
  return { light: mix(r.base, r.deep, amount * 0.6), base: mix(r.base, r.deep, amount), deep: mix(r.deep, r.shade, amount * 0.55), shade: r.shade };
}

/** The same fur with less light, for a limb that lies on a body of its own colour. */
export function calm(paint: Paint, light = 0.3): Ramp {
  const r = rampFor(paint);
  return { ...r, light: mix(r.base, r.light, light) };
}

/** Mirrors a path made of absolute x y pairs. */
export const mirror = (d: string, axis = 0) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${round(axis * 2 - Number(x))} ${y}`);

/** A soft closed curve through points that may lie close together or far apart. */
export function smooth(points: Point[], roundness = 0.35): string {
  const count = points.length;
  const at = (i: number) => points[(i + count) % count];
  const handle = (i: number, reach: number) => {
    const [[ax, ay], [x, y], [bx, by]] = [at(i - 1), at(i), at(i + 1)];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    return `${round(x + ((bx - ax) / length) * reach)} ${round(y + ((by - ay) / length) * reach)}`;
  };
  let d = `M${round(points[0][0])} ${round(points[0][1])}`;
  for (let i = 0; i < count; i++) {
    const [[x0, y0], [x1, y1]] = [at(i), at(i + 1)];
    const reach = Math.hypot(x1 - x0, y1 - y0) * roundness;
    d += `C${handle(i, reach)} ${handle(i + 1, -reach)} ${round(x1)} ${round(y1)}`;
  }
  return `${d}Z`;
}

/** The outline of something that follows a curved spine: tails, horns, bent legs. Both ends are round. */
export function limb(spine: Joint[]): string {
  const last = spine.length - 1;
  const joint = (i: number) => spine[Math.max(0, Math.min(last, i))];
  /** Position, half width and heading on the smooth curve through the joints. */
  const at = (i: number, t: number) => {
    const [p0, p1, p2, p3] = [joint(i - 1), joint(i), joint(i + 1), joint(i + 2)];
    const value = (k: 0 | 1 | 2) => {
      const [m1, m2] = [(p2[k] - p0[k]) / 2, (p3[k] - p1[k]) / 2];
      return p1[k] + t * (m1 + t * (3 * (p2[k] - p1[k]) - 2 * m1 - m2 + t * (2 * (p1[k] - p2[k]) + m1 + m2)));
    };
    const slope = (k: 0 | 1) => {
      const [m1, m2] = [(p2[k] - p0[k]) / 2, (p3[k] - p1[k]) / 2];
      return m1 + 2 * t * (3 * (p2[k] - p1[k]) - 2 * m1 - m2) + 3 * t * t * (2 * (p1[k] - p2[k]) + m1 + m2);
    };
    const length = Math.hypot(slope(0), slope(1)) || 1;
    return { x: value(0), y: value(1), half: value(2), ux: slope(0) / length, uy: slope(1) / length };
  };
  const stops = spine.slice(1).flatMap((_, i) => [at(i, 0), at(i, 0.5)]);
  stops.push(at(last - 1, 1));
  /** A point beside a stop; `ahead` and `aside` are measured in half widths. */
  const beside = ({ x, y, half, ux, uy }: (typeof stops)[number], ahead: number, aside: number): Point => [x + (ux * ahead - uy * aside) * half, y + (uy * ahead + ux * aside) * half];
  const cap = (stop: (typeof stops)[number], ahead: number) => [beside(stop, 0.71 * ahead, -0.71 * ahead), beside(stop, ahead, 0), beside(stop, 0.71 * ahead, 0.71 * ahead)];
  return smooth([...cap(stops[0], -1), ...stops.map((stop) => beside(stop, 0, -1)), ...cap(stops[stops.length - 1], 1), ...stops.map((stop) => beside(stop, 0, 1)).reverse()]);
}

/**
 * A leaf-like form from one point to another: ears, feathers, wings, locks of hair.
 * `bend` bows it sideways, `tip` goes from 0 (pointed) to 1 (round), `root` is the width at the start as a share of `width`.
 */
export function blade([x0, y0]: Point, [x1, y1]: Point, width: number, { bend = 0, tip = 0.5, root = 0.5, belly = 0.55 } = {}): string {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  const b = belly;
  /** `near` is the place on the curve whose direction this handle follows. */
  const p = (along: number, aside: number, near = along) => {
    const bow = bend * 4 * (near * (1 - near) + (1 - 2 * near) * (along - near));
    const across = (aside * width) / 2 + bow;
    return `${round(x0 + ux * along * length - uy * across)} ${round(y0 + uy * along * length + ux * across)}`;
  };
  const [low, high] = [b * 0.6, b + (1 - b) * 0.52];
  return `M${p(0, -root)}C${p(b * 0.35, -0.5 - root * 0.5, 0)} ${p(low, -1, b)} ${p(b, -1)}C${p(high, -1, b)} ${p(1, -tip)} ${p(1, 0)}C${p(1, tip)} ${p(high, 1, b)} ${p(b, 1)}C${p(low, 1, b)} ${p(b * 0.35, 0.5 + root * 0.5, 0)} ${p(0, root)}Z`;
}

/** A woolly outline: round bumps along an oval. */
export function fluff(cx: number, cy: number, rx: number, ry: number, bumps: number, turn = 0, puff = 0.6): string {
  const at = (i: number) => {
    const t = ((i / bumps) * 360 + turn) * (Math.PI / 180);
    return [round(cx + rx * Math.cos(t)), round(cy + ry * Math.sin(t))];
  };
  let d = `M${at(0).join(' ')}`;
  for (let i = 1; i <= bumps; i++) {
    const [px, py] = at(i - 1);
    const [x, y] = at(i);
    const r = round(Math.hypot(x - px, y - py) * puff);
    d += `A${r} ${r} 0 0 1 ${x} ${y}`;
  }
  return `${d}Z`;
}

/** One eye of the family, for heads that are turned: `turn` makes the far eye narrower. */
export function eye(a: Art, x: number, y: number, r: number, turn = 1) {
  a.dot(x, y, r * turn, r * 1.25, INK);
  a.dot(x - r * 0.3 * turn, y - r * 0.48, r * 0.36 * turn, r * 0.42, '#FFFFFF');
  a.dot(x + r * 0.3 * turn, y + r * 0.5, r * 0.16 * turn, r * 0.18, '#FFFFFF', 0.7);
}

/** The small nose and the soft mouth of a cat, a rabbit or a sheep. */
export function snout(a: Art, x: number, y: number, s: number, color: string) {
  const p = (px: number, py: number) => `${round(x + px * s)} ${round(y + py * s)}`;
  a.line(`M${p(0, 18)}C${p(-2, 37)} ${p(-20, 39)} ${p(-28, 29)}M${p(0, 18)}C${p(2, 37)} ${p(20, 39)} ${p(28, 29)}`, INK, 6 * s);
  a.flat(`M${p(-17, 0)}Q${p(0, -8)} ${p(17, 0)}Q${p(15, 14)} ${p(0, 20)}Q${p(-15, 14)} ${p(-17, 0)}Z`, color);
  a.shine(x - 6 * s, y + 1.5 * s, 5 * s, 2.4 * s, -8, 0.55);
}

/** Moves a whole animal, so that head, body and tail together sit in the middle of the canvas. */
const settled = (dx: number, dy: number, draw: (a: Art) => void) => (a: Art) => a.group(`translate(${dx} ${dy})`, () => draw(a));

const HOOF: Ramp = { light: '#A79DC6', base: '#6F6796', deep: '#524A78', shade: '#37305A' };
const ROSE: Ramp = { light: '#FFE3EC', base: '#FFB8CF', deep: '#F08DB0', shade: '#C7658F' };
const EAR = '#F9A8B8';

/** A hoof or a sock: the end of a leg from `y` down to `bottom`. Use it inside the mass of that leg. */
function shoe(a: Art, x: number, y: number, w: number, bottom: number, paint: Paint, px: number) {
  mass(a, `M${x} ${y}Q${x + w / 2} ${y - 9} ${x + w} ${y}L${x + w} ${bottom - 18}Q${x + w} ${bottom} ${x + w - 18} ${bottom}L${x} ${bottom}Z`, paint, px);
}

/** The second tone of the core shade, as `solid` of the kit draws it. */
const dusk = (paint: Paint) => mix(rampFor(paint).deep, rampFor(paint).base, 0.55);

/** The shade under a belly runs on into the soft fold in front of a leg. (x, y) is the corner where the belly meets that leg, `px` the shade of the mass. */
function foldBefore(a: Art, paint: Paint, x: number, y: number, px: number) {
  const [left, top, right, low] = [x - px - 0.5, y - px * 1.15, x + 0.2, y + 5];
  a.flat(`M${left} ${low}L${left} ${top}C${left + 2} ${top - 18} ${x - 2} ${top - 34} ${x + px} ${top - 44}C${x + 4} ${top - 26} ${right} ${top - 8} ${right} ${low}Z`, dusk(paint));
  a.flat(`M${left} ${low}L${left} ${y - px * 0.45}L${right} ${y - px * 0.72}L${right} ${low}Z`, rampFor(paint).deep);
}

/** The fold behind a leg, where the shade already turns the corner. (x, y) lies on the upper edge of that shade. */
const foldBehind = (a: Art, paint: Paint, x: number, y: number) =>
  a.flat(`M${x} ${y + 6}C${x} ${y - 14} ${x + 5} ${y - 32} ${x + 15} ${y - 46}C${x + 11} ${y - 28} ${x + 11} ${y - 12} ${x + 13} ${y + 5}Z`, dusk(paint));

/** A straight leg with a hoof, drawn before the body so that it grows out from under it. */
function leg(a: Art, x: number, y: number, w: number, bottom: number, paint: Paint, hoof: Paint, sock?: Paint) {
  mass(a, roundRect(x, y, w, bottom - y, 20), paint, 7, () => {
    if (sock) shoe(a, x, bottom - 52, w, bottom, sock, 7);
    shoe(a, x, bottom - 27, w, bottom, hoof, 7);
  });
}

export default [
  object('cow', (a) => {
    const black: Ramp = { light: '#6775B8', base: '#36427F', deep: '#252F64', shade: '#171F48' };
    const white = RAMPS.snow;
    const at = 'translate(190 180)';
    const head = 'M-74 -72C-48 -96 48 -96 74 -72C96 -50 98 -10 90 24C82 60 52 86 0 86C-52 86 -82 60 -90 24C-98 -10 -96 -50 -74 -72Z';
    const muzzle = ellipse(0, 64, 90, 53);
    const body = 'M146 262C172 220 230 208 294 210C344 212 380 200 412 216C444 230 450 280 446 322C442 352 434 372 434 400L434 446C434 464 424 474 408 474L382 474C366 474 357 464 356 448L352 408C324 422 284 422 250 412L248 448C247 464 238 474 222 474L194 474C178 474 169 464 168 446L164 384C142 352 128 304 146 262Z';
    a.tube('M420 238C462 226 486 262 480 318', 15, far(white, 0.5), { gloss: false });
    mass(a, 'M473 308C452 336 450 372 464 404C484 390 494 350 489 310Z', black, 5);
    for (const x of [238, 306]) leg(a, x, 340, 58, 458, far(white), far(HOOF));
    mass(a, 'M290 432L290 446C290 456 304 456 304 446L304 432ZM322 432L322 446C322 456 336 456 336 446L336 432Z', ROSE, 4);
    mass(a, 'M268 396C266 440 296 448 314 442C334 448 362 440 358 396Z', ROSE, 6);
    mass(a, body, white, 13, () => {
      const patches = [
        smooth([[322, 200], [366, 176], [410, 196], [414, 240], [384, 284], [342, 280], [314, 246]]),
        smooth([[436, 304], [480, 292], [480, 400], [432, 392], [404, 350]]),
        smooth([[294, 336], [324, 334], [338, 356], [322, 380], [294, 380], [278, 358]]),
        smooth([[140, 384], [180, 374], [206, 394], [194, 422], [140, 428]]),
      ];
      coat(a, body, patches.join(''), black, 13);
      for (const [x, w] of [[166, 82], [354, 80]] as const) {
        shoe(a, x, 446, w, 474, HOOF, 13);
        a.line(`M${x + w * 0.46} 457L${x + w * 0.46} 480`, HOOF.shade, 5, 0.6);
      }
      foldBehind(a, white, 237, 397);
      foldBefore(a, white, 352, 408, 13);
      cast(a, at, [head, muzzle], white, 1, 16, 22);
      a.tube('M112 246C122 344 256 344 270 246', 21, 'coral');
    });
    a.ball(196, 340, 25, 25, 'yellow', { inside: () => a.line('M178 345L216 345M197 345L197 356', RAMPS.yellow.shade, 6) });
    a.group(at, () => {
      const horn = 'M-60 -56C-100 -64 -118 -100 -104 -136C-90 -112 -66 -102 -28 -92Z';
      const ear = 'M-72 -58C-104 -86 -144 -82 -160 -50C-142 -16 -102 -12 -70 -26Z';
      const inner = 'M-86 -48C-106 -66 -130 -64 -144 -48C-130 -30 -106 -28 -86 -36Z';
      for (const m of [(d: string) => d, mirror]) {
        mass(a, m(horn), 'sand', 6);
        mass(a, m(ear), black, 6, () => a.flat(m(inner), ROSE.base));
      }
      mass(a, head, white, 12, () => a.cheeks(0, 23, 146, 18, 0.42));
      mass(a, 'M-36 -76C-52 -98 -38 -122 -16 -114C-12 -134 20 -134 26 -114C46 -118 54 -92 38 -76C30 -62 14 -62 6 -44C2 -56 -8 -58 -16 -48C-18 -62 -30 -64 -36 -76Z', black, 6);
      a.eyes(0, -8, 114, 17);
      mass(a, muzzle, ROSE, 10);
      a.dot(-34, 52, 10, 8, '#C95C8A', 1, -18);
      a.dot(34, 52, 10, 8, '#C95C8A', 1, 18);
      a.smile(0, 78, 48);
      a.shine(-56, 38, 15, 6, -26, 0.65);
    });
  }),

  object('horse', settled(18, 0, (a) => {
    const fur: Ramp = { light: '#EDB07A', base: '#C0703E', deep: '#94492A', shade: '#632E22' };
    const mane: Ramp = { light: '#FFF6DE', base: '#FFE0A6', deep: '#EDB46A', shade: '#C98A4B' };
    const sock = RAMPS.cream;
    const at = 'translate(356 142) rotate(-15)';
    const head = 'M-64 -14C-64 -54 -34 -72 2 -72C40 -72 66 -50 66 -10C66 26 54 50 54 82C57 122 40 146 6 146C-32 146 -48 122 -45 88C-44 58 -64 30 -64 -14Z';
    const body = 'M300 150C272 190 254 214 218 224C184 232 154 226 126 236C96 248 86 284 92 322C96 346 104 362 102 390L98 446C98 464 108 474 124 474L146 474C162 474 170 466 171 450L176 396C180 380 194 372 210 374C240 380 262 378 286 370L286 448C286 464 296 474 312 474L332 474C348 474 357 465 357 448L359 350C380 322 388 288 384 250C382 226 386 206 394 190Z';
    mass(a, blade([134, 254], [34, 424], 58, { bend: 34, tip: 0.1, root: 0.5, belly: 0.44 }), mane, 8);
    mass(a, blade([130, 262], [66, 452], 54, { bend: 16, tip: 0.1, root: 0.5, belly: 0.5 }), mane, 8);
    leg(a, 162, 330, 54, 458, far(fur), far(HOOF), far(sock, 0.8));
    const raised = limb([[326, 316, 34], [388, 334, 27], [406, 374, 21], [384, 424, 21]]);
    mass(a, raised, far(fur), 8, () => {
      coat(a, raised, 'M350 384L440 408L440 470L340 470Z', far(sock, 0.6), 8);
      coat(a, raised, 'M350 408L440 432L440 470L340 470Z', far(HOOF), 8);
    });
    mass(a, body, fur, 13, () => {
      for (const [x, w] of [[96, 76], [286, 72]] as const) {
        shoe(a, x, 420, w, 474, sock, 13);
        shoe(a, x, 448, w, 474, HOOF, 13);
      }
      foldBehind(a, fur, 175, 361);
      foldBefore(a, fur, 286, 370, 13);
      cast(a, at, [head], fur, 0.7, 4, 22);
    });
    // The mane falls in locks, the highest one on top.
    for (const [from, to] of [
      [[322, 176], [186, 240]],
      [[326, 134], [196, 200]],
      [[334, 92], [204, 152]],
      [[344, 60], [220, 100]],
    ] as const) mass(a, blade([...from], [...to], 62, { bend: -13, tip: 0.05, root: 0.6, belly: 0.4 }), mane, 8);
    a.group(at, () => {
      mass(a, 'M14 -54C14 -84 24 -106 38 -114C54 -100 58 -72 52 -40Z', far(fur), 5);
      mass(a, head, fur, 11, () => {
        coat(a, head, 'M8 -60C20 -60 28 -34 28 0C28 34 42 62 70 76L80 170L-70 170L-62 90C-26 72 -8 42 -8 4C-8 -26 -4 -60 8 -60Z', sock, 11);
        a.dot(-38, 52, 20, 14, '#FF6B6B', 0.38);
      });
      mass(a, 'M-54 -40C-72 -80 -68 -114 -52 -128C-30 -116 -14 -86 -14 -54Z', fur, 6, () => a.flat('M-46 -52C-56 -80 -54 -102 -48 -110C-36 -100 -26 -78 -26 -56Z', EAR, 0.9));
      mass(a, 'M-8 -92C-2 -106 14 -104 24 -88C34 -72 40 -48 44 -22C28 -30 12 -42 2 -58C-6 -70 -12 -82 -8 -92Z', mane, 5);
      mass(a, 'M14 -98C20 -76 14 -50 -6 -32C-20 -20 -40 -12 -60 -8C-50 -24 -46 -40 -42 -58C-38 -80 -26 -100 -8 -106C2 -110 11 -106 14 -98Z', mane, 6);
      eye(a, -28, 14, 17);
      eye(a, 48, 10, 15, 0.76);
      a.dot(-10, 100, 8, 6.5, '#B07A5A');
      a.dot(33, 100, 7, 6.5, '#B07A5A');
      a.smile(10, 118, 38);
    });
  })),

  object('sheep', (a) => {
    const wool: Ramp = { light: '#FFF9EC', base: '#FAE8CB', deep: '#E6C598', shade: '#C0956A' };
    const skin: Ramp = { light: '#F3C9A8', base: '#CF9A7A', deep: '#A87058', shade: '#754A44' };
    const at = 'translate(160 232) rotate(-3)';
    const head = 'M0 -90C46 -90 74 -58 74 -14C74 40 46 94 0 94C-46 94 -74 40 -74 -14C-74 -58 -46 -90 0 -90Z';
    const fleece = fluff(290, 238, 160, 144, 14, 6);
    for (const x of [238, 302]) leg(a, x, 330, 44, 458, far(skin), far(HOOF));
    for (const x of [192, 350]) leg(a, x, 330, 52, 474, skin, HOOF);
    mass(a, fluff(460, 214, 27, 27, 7), wool, 7);
    mass(a, fleece, wool, 16, () => {
      cast(a, at, [head, 'M54 -18C74 -38 100 -28 106 -6C96 12 74 14 54 2Z'], wool, 0.9, 12, 20);
      for (const [x, y, s] of [[262, 140, 1], [338, 132, 1.1], [402, 190, 1.05], [324, 214, 1.15], [388, 268, 1.1], [306, 302, 1.1], [362, 338, 1], [234, 340, 1]] as const)
        a.line(`M${x - 18 * s} ${y}C${x - 18 * s} ${y - 24 * s} ${x + 18 * s} ${y - 24 * s} ${x + 18 * s} ${y}C${x + 18 * s} ${y + 14 * s} ${x - 4 * s} ${y + 16 * s} ${x - 4 * s} ${y + 2 * s}`, wool.deep, 7);
    });
    a.group(at, () => {
      const ear = 'M-54 -30C-84 -48 -120 -32 -128 0C-106 20 -74 16 -54 2Z';
      const inner = 'M-64 -19C-84 -30 -106 -20 -114 0C-98 9 -76 7 -64 -4Z';
      for (const m of [(d: string) => d, mirror]) mass(a, m(ear), skin, 6, () => a.flat(m(inner), EAR));
      mass(a, head, skin, 11, () => {
        a.dot(4, -52, 80, 30, skin.deep, 0.5);
        a.cheeks(0, 34, 100, 18, 0.42);
      });
      mass(a, fluff(0, -78, 70, 36, 9, 10), wool, 9);
      a.eyes(0, 2, 90, 16);
      snout(a, 0, 38, 0.9, '#8A3F52');
    });
  }),

  object('goat', (a) => {
    const fur: Ramp = { light: '#FFE7CC', base: '#E0AE7C', deep: '#B67D50', shade: '#7F4F38' };
    const pale = RAMPS.cream;
    const horn: Ramp = { light: '#E0D5E0', base: '#A393AC', deep: '#7B6A86', shade: '#544661' };
    const at = 'translate(346 214) rotate(5)';
    const head = 'M0 -86C44 -86 72 -58 72 -20C72 18 54 40 48 66C42 94 24 106 0 106C-24 106 -42 94 -48 66C-54 40 -72 18 -72 -20C-72 -58 -44 -86 0 -86Z';
    const beard = 'M-30 74C-36 108 -20 134 -8 152C-6 144 -2 144 0 162C8 148 12 144 14 146C28 128 36 106 30 74Z';
    const body = 'M318 240C292 254 258 260 222 258C176 254 128 250 100 272C78 292 80 330 88 356C94 376 98 390 96 410L94 452C93 466 102 474 114 474L138 474C150 474 157 466 158 454L164 408C168 394 182 386 202 388C234 392 266 390 294 380L296 452C296 466 304 474 316 474L340 474C352 474 360 466 360 452L362 358C388 332 398 302 394 262Z';
    mass(a, blade([126, 296], [62, 194], 50, { bend: -16, tip: 0.3, root: 0.8, belly: 0.4 }), fur, 7, () => a.flat(blade([112, 306], [62, 204], 34, { bend: -16, tip: 0.3, root: 0.8, belly: 0.4 }), pale.base));
    for (const x of [154, 252]) leg(a, x, 340, 48, 458, far(fur), far(HOOF));
    mass(a, body, fur, 12, () => {
      coat(a, body, 'M180 412C196 376 238 362 288 361L288 412Z', pale, 12);
      for (const [x, w] of [[94, 64], [296, 64]] as const) {
        shoe(a, x, 448, w, 474, HOOF, 12);
        a.line(`M${x + w * 0.46} 458L${x + w * 0.46} 480`, HOOF.shade, 5, 0.6);
      }
      foldBehind(a, fur, 165, 376);
      foldBefore(a, fur, 294, 380, 12);
      cast(a, at, [head, beard], fur, 0.75, 6, 18);
    });
    a.group(at, () => {
      const left: Joint[] = [[-26, -64, 20], [-38, -108, 19], [-68, -146, 14], [-112, -158, 5]];
      const ridges = 'M-56 -88L-16 -96M-60 -112L-24 -124M-76 -128L-46 -150M-96 -140L-76 -168';
      const ear = 'M-54 -42C-82 -62 -120 -50 -138 -24C-118 0 -82 -4 -54 -14Z';
      const inner = 'M-64 -34C-84 -47 -106 -40 -120 -24C-106 -12 -82 -14 -64 -21Z';
      for (const m of [(d: string) => d, mirror]) {
        mass(a, m(limb(left)), horn, 6, () => a.line(m(ridges), horn.deep, 5, 0.7));
        mass(a, m(ear), fur, 6, () => a.flat(m(inner), EAR));
      }
      mass(a, beard, pale, 6);
      mass(a, head, fur, 10, () => {
        coat(a, head, 'M-70 130L-70 62C-48 30 -24 26 0 26C24 26 48 30 70 62L70 130Z', pale, 10);
        a.cheeks(0, 14, 104, 17, 0.42);
      });
      a.eyes(0, -10, 94, 16);
      snout(a, 0, 50, 0.85, '#8A3F52');
    });
  }),

  object('donkey', settled(-11, 0, (a) => {
    const fur: Ramp = { light: '#DDE1F2', base: '#A5ABC8', deep: '#7C83AB', shade: '#535B84' };
    const pale = RAMPS.cream;
    const dark: Ramp = { light: '#8580B2', base: '#514C7E', deep: '#3B3664', shade: '#282448' };
    const at = 'translate(198 222) rotate(-4)';
    const head = 'M0 -104C50 -104 82 -72 80 -26C78 14 62 40 66 70C70 110 46 128 0 128C-46 128 -70 110 -66 70C-62 40 -78 14 -80 -26C-82 -72 -50 -104 0 -104Z';
    const muzzle = ellipse(0, 82, 79, 53);
    const body = 'M134 306C130 270 150 248 190 240L250 234C300 228 356 230 396 246C430 262 440 302 434 342C430 366 426 382 426 402L426 448C426 466 416 474 402 474L382 474C368 474 360 466 360 450L356 402C326 414 292 416 262 408L260 450C259 466 250 474 236 474L214 474C200 474 192 466 191 450L190 428C189 410 172 402 160 390C142 370 136 340 134 306Z';
    a.tube('M414 262C456 266 474 306 464 350', 15, far(fur, 0.5), { gloss: false });
    mass(a, 'M456 338C436 364 436 398 450 426C470 412 480 374 473 340Z', dark, 5);
    leg(a, 138, 330, 56, 460, far(fur), far(HOOF));
    leg(a, 304, 340, 52, 460, far(fur), far(HOOF));
    // The short mane stands up along the neck.
    mass(a, 'M232 116C248 108 264 108 276 114C272 124 272 132 276 138C290 134 302 138 312 146C304 156 302 164 304 172C318 170 330 176 338 186C328 194 324 202 324 210C336 212 346 220 350 232C338 236 332 244 330 254L250 262L200 200Z', dark, 6);
    mass(a, body, fur, 13, () => {
      coat(a, body, 'M262 424C276 392 308 382 350 381L350 424Z', pale, 13);
      for (const [x, w] of [[191, 70], [360, 66]] as const) shoe(a, x, 447, w, 474, HOOF, 13);
      foldBehind(a, fur, 249, 393);
      foldBefore(a, fur, 356, 402, 13);
      cast(a, at, [head, muzzle], fur, 0.8, 12, 20);
    });
    a.group(at, () => {
      for (const [from, to, bend] of [
        [[-38, -74], [-96, -186], -7],
        [[40, -74], [134, -156], 8],
      ] as const) {
        const inner = (t: number): Point => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
        mass(a, blade([...from], [...to], 66, { bend, tip: 0.5, root: 0.62, belly: 0.5 }), fur, 7, () => a.flat(blade(inner(0.06), inner(0.87), 37, { bend, tip: 0.5, root: 0.62, belly: 0.5 }), EAR));
      }
      mass(a, head, fur, 11, () => a.cheeks(0, 34, 116, 17, 0.5));
      for (const x of [-45, 45]) a.dot(x, -8, 26, 31, pale.base, 0.9);
      mass(a, 'M-30 -82C-46 -104 -40 -128 -22 -124C-18 -146 14 -146 18 -124C38 -130 46 -104 32 -82C24 -66 10 -64 4 -48C-2 -58 -10 -58 -16 -52C-18 -64 -26 -70 -30 -82Z', dark, 6);
      a.eyes(0, -8, 90, 17);
      mass(a, muzzle, pale, 10);
      a.dot(-28, 68, 9, 8, '#A2708A', 1, -16);
      a.dot(28, 68, 9, 8, '#A2708A', 1, 16);
      a.smile(0, 92, 46);
    });
  })),

  object('dog', settled(-14, -4, (a) => {
    const fur: Ramp = { light: '#FFE0B0', base: '#E3A057', deep: '#BC7236', shade: '#87492B' };
    const brown: Ramp = { light: '#C08A64', base: '#8C5638', deep: '#69392B', shade: '#472722' };
    const pale = RAMPS.cream;
    const at = 'translate(232 166) rotate(-6)';
    const head = 'M0 -106C66 -106 114 -68 116 -4C118 58 68 100 0 100C-68 100 -118 58 -116 -4C-114 -68 -66 -106 0 -106Z';
    const tail = limb([[366, 440, 22], [424, 420, 22], [456, 368, 20], [454, 314, 15], [438, 288, 9]]);
    mass(a, tail, fur, 8, () => coat(a, tail, 'M420 270L490 270L490 334L420 322Z', pale, 8));
    const body = 'M168 236C138 300 136 360 144 420C148 456 164 474 194 474L340 474C392 474 408 432 396 388C380 330 336 300 318 236Z';
    mass(a, body, fur, 13, () => {
      coat(a, body, 'M166 240C148 300 150 350 172 384L186 372L196 400L212 382L230 400L242 372C262 340 272 290 262 240Z', pale, 13);
      cast(a, at, [head], fur, 0.6, 8, 22);
      a.tube('M120 236C150 306 280 316 330 236', 24, 'blue');
    });
    a.ball(228, 306, 21, 21, 'yellow');
    mass(a, ellipse(334, 404, 68, 68), calm(fur, 0.5), 11);
    const paw = (x: number, y: number, w: number) => a.line(`M${x + w * 0.36} ${y}L${x + w * 0.36} ${y + 14}M${x + w * 0.66} ${y}L${x + w * 0.66} ${y + 14}`, pale.shade, 4.5, 0.9);
    mass(a, roundRect(272, 434, 118, 40, 20), pale, 7);
    a.line('M362 450L372 450M360 461L371 461', pale.shade, 4.5, 0.9);
    for (const x of [214, 154]) {
      const d = `M${x} 350C${x} 316 ${x + 62} 316 ${x + 62} 350L${x + 62} 446C${x + 62} 466 ${x + 50} 474 ${x + 32} 474C${x + 12} 474 ${x} 466 ${x} 446Z`;
      mass(a, d, calm(fur), 8, () => shoe(a, x, 432, 62, 474, pale, 8));
      paw(x, 456, 62);
    }
    a.group(at, () => {
      mass(a, head, fur, 12, () => {
        coat(a, head, 'M-16 -110C-10 -60 -30 -20 -64 20C-92 60 -60 120 0 120C60 120 92 60 64 20C30 -20 10 -60 16 -110Z', pale, 12);
        a.cheeks(0, 34, 172, 23, 0.4);
      });
      const ear = 'M-64 -92C-106 -102 -142 -64 -148 -8C-152 38 -134 64 -112 62C-88 58 -84 12 -74 -24C-66 -50 -50 -70 -64 -92Z';
      mass(a, ear, brown, 8);
      mass(a, mirror(ear), brown, 8);
      a.eyes(0, 0, 118, 18);
      a.clip('M-24 56L24 56L22 90C18 108 -18 108 -22 90Z', () => {
        mass(a, 'M-20 40L20 40L18 84C14 104 -14 104 -18 84Z', 'coral', 5);
        a.line('M0 54L0 78', RAMPS.coral.deep, 4, 0.8);
      });
      a.line('M0 38C-2 64 -28 66 -38 50M0 38C2 64 28 66 38 50', INK, 6.5);
      mass(a, 'M-26 16C-22 4 22 4 26 16C30 32 12 44 0 44C-12 44 -30 32 -26 16Z', 'ink', 4);
      a.shine(-9, 16, 8, 3.6, -10, 0.85);
    });
  })),

  object('cat', settled(-16, 0, (a) => {
    const fur = RAMPS.orange;
    const pale = RAMPS.cream;
    const at = 'translate(250 198)';
    const head = ellipse(0, 0, 158, 132);
    const tail = limb([[356, 446, 20], [418, 438, 21], [458, 394, 20], [458, 340, 18], [428, 308, 15]]);
    mass(a, tail, fur, 9, () => {
      a.line('M398 462C402 446 402 432 396 414M436 440C432 424 424 412 412 402M480 388C466 382 450 380 434 384M480 342C466 346 450 350 436 356', fur.deep, 13, 0.75);
      coat(a, tail, 'M400 280L470 280L450 330L424 336L400 330Z', pale, 9);
    });
    const body = 'M250 262C318 262 344 312 358 360C392 380 402 418 390 450C384 468 364 474 340 474L160 474C136 474 116 468 110 450C98 418 108 380 142 360C156 312 182 262 250 262Z';
    mass(a, body, fur, 14, () => {
      a.line('M100 392C118 392 130 396 140 404M100 422C114 420 126 422 134 428M400 392C382 392 370 396 360 404M400 422C386 420 374 422 366 428', fur.deep, 11, 0.6);
      coat(a, body, 'M184 270C182 330 196 370 214 396L226 384L238 410L250 390L262 410L274 384L286 396C304 370 318 330 316 270Z', pale, 14);
      cast(a, at, [head], fur, 0.6, 6, 18);
    });
    for (const x of [122, 300]) mass(a, roundRect(x, 440, 78, 34, 17), pale, 6);
    for (const x of [192, 252]) {
      const d = `M${x} 390C${x} 360 ${x + 58} 360 ${x + 58} 390L${x + 58} 448C${x + 58} 466 ${x + 46} 474 ${x + 29} 474C${x + 12} 474 ${x} 466 ${x} 448Z`;
      mass(a, d, calm(fur), 7, () => shoe(a, x, 432, 58, 474, pale, 7));
      a.line(`M${x + 21} 458L${x + 21} 471M${x + 38} 458L${x + 38} 471`, pale.shade, 4.5, 0.9);
    }
    a.group(at, () => {
      const ear = 'M-140 -14C-156 -92 -142 -150 -118 -158C-90 -164 -40 -114 -22 -76Z';
      const inner = 'M-118 -40C-126 -90 -120 -122 -108 -126C-94 -128 -66 -100 -54 -82Z';
      for (const m of [(d: string) => d, mirror]) mass(a, m(ear), fur, 8, () => a.flat(m(inner), '#FF8FBC', 0.95));
      mass(a, head, fur, 15, () => {
        coat(a, head, ellipse(0, 80, 86, 64), pale, 15);
        for (const [x, tilt] of [[-34, -8], [0, 0], [34, 8]] as const) a.dot(x, -114, 11, 36, fur.deep, 0.75, tilt);
        a.line('M-170 18C-154 16 -142 18 -132 24M-164 48C-150 44 -140 46 -130 50M170 18C154 16 142 18 132 24M164 48C150 44 140 46 130 50', fur.deep, 9, 0.6);
        a.cheeks(0, 50, 226, 25);
      });
      a.shine(-98, -66, 34, 16, -38, 0.6);
      a.eyes(0, 6, 146, 20);
      snout(a, 0, 38, 1.05, '#E0455A');
    });
  })),

  object('rabbit', settled(-14, 0, (a) => {
    const fur: Ramp = { light: '#FBF9FF', base: '#EBE5FA', deep: '#CABDE9', shade: '#9E8FCB' };
    const at = 'translate(190 264)';
    const head = 'M0 -94C64 -94 110 -58 112 0C114 56 68 92 0 92C-68 92 -114 56 -112 0C-110 -58 -64 -94 0 -94Z';
    mass(a, fluff(448, 372, 31, 31, 7, 10), fur, 8);
    mass(a, blade([156, 212], [118, 38], 66, { bend: -7, tip: 0.6, root: 0.6, belly: 0.52 }), far(fur, 0.35), 7, () => a.flat(blade([153, 206], [121, 58], 36, { bend: -7, tip: 0.6, root: 0.6 }), '#FF9FC0', 0.85));
    const body = 'M226 262C262 236 334 230 382 260C430 290 460 344 456 402C454 444 436 474 402 474L196 474C170 474 158 440 160 402C162 350 186 294 226 262Z';
    mass(a, body, fur, 14, () => cast(a, at, [head], fur, 0.75, 10, 24));
    mass(a, ellipse(362, 390, 84, 78), fur, 12);
    mass(a, roundRect(268, 432, 146, 42, 21), fur, 8);
    a.line('M287 446L297 446M285 458L296 458', fur.shade, 4.5, 0.8);
    for (const x of [214, 166]) {
      mass(a, roundRect(x, 396, 60, 78, 28), calm(fur), 8);
      a.line(`M${x + 21} 458L${x + 21} 470M${x + 38} 458L${x + 38} 470`, fur.shade, 4.5, 0.8);
    }
    mass(a, blade([230, 214], [300, 42], 68, { bend: 9, tip: 0.6, root: 0.6, belly: 0.52 }), fur, 7, () => a.flat(blade([236, 206], [294, 62], 38, { bend: 9, tip: 0.6, root: 0.6 }), '#FF9FC0', 0.95));
    a.group(at, () => {
      mass(a, head, fur, 12, () => a.cheeks(-4, 34, 164, 22));
      a.eyes(-4, 0, 116, 19);
      snout(a, -4, 26, 1, '#FF7FA8');
      a.shine(-68, -52, 23, 11, -36, 0.9);
    });
  })),

  object('hen', (a) => {
    const plume: Ramp = { light: '#FFC48A', base: '#E07B3C', deep: '#B4502C', shade: '#7C3026' };
    const gold: Ramp = { light: '#FFE7B8', base: '#F9BC66', deep: '#DE8636', shade: '#A65A2A' };
    const dark: Ramp = { light: '#B5614A', base: '#8A3B36', deep: '#67293A', shade: '#481D33' };
    const at = 'translate(142 138)';
    const head = ellipse(0, 0, 66, 64);
    for (const [x, y] of [[216, 404], [288, 404]] as const) {
      a.tube(`M${x} ${y}L${x} 456`, 15, 'yellow', { gloss: false });
      a.tube(`M${x} 454L${x - 32} 466M${x} 454L${x - 4} 468M${x} 454L${x + 24} 466`, 14, 'yellow', { gloss: false });
    }
    for (const [from, to, bend] of [
      [[384, 316], [472, 158], -20],
      [[372, 290], [440, 106], -20],
      [[352, 270], [382, 84], -18],
    ] as const) mass(a, blade([...from], [...to], 60, { bend, tip: 0.6, root: 0.8, belly: 0.5 }), dark, 7);
    const body = 'M186 134C210 200 252 234 314 226C354 220 382 208 406 194C440 236 446 316 406 366C366 412 300 430 238 422C158 414 98 366 92 292C86 236 92 190 98 150Z';
    mass(a, body, plume, 14, () => {
      coat(a, body, 'M70 100L230 100C222 180 236 220 222 274C206 258 194 266 182 288C168 270 152 272 140 294C126 274 106 270 84 284Z', gold, 14);
      cast(a, at, [head], gold, 0.6, 6, 16);
      a.line('M150 330q12 16 24 0M190 352q12 16 24 0M146 372q12 16 24 0', plume.deep, 6, 0.65);
    });
    const wing = 'M242 255C288 238 346 248 390 286C386 306 372 314 356 312C356 332 340 344 322 340C316 358 294 364 278 354C244 344 219 318 219 288C219 270 227 260 242 255Z';
    mass(a, wing, plume, 9, () => a.line('M356 312C340 312 326 306 316 298M322 340C306 338 292 332 282 322', plume.deep, 6, 0.8));
    a.group(at, () => {
      mass(a, 'M-38 -46C-54 -72 -40 -94 -20 -84C-18 -112 16 -114 20 -88C38 -104 62 -86 50 -60C46 -40 30 -36 0 -36C-20 -36 -32 -38 -38 -46Z', 'red', 7);
      mass(a, 'M-42 36C-58 62 -50 88 -34 88C-18 88 -16 62 -24 40Z', 'red', 5);
      mass(a, 'M-22 40C-28 66 -16 86 -2 82C12 78 10 54 -4 40Z', 'red', 5);
      mass(a, head, gold, 10, () => a.dot(36, 24, 18, 13, '#FF6B6B', 0.38));
      eye(a, -48, -10, 14, 0.62);
      mass(a, 'M-52 2C-80 6 -96 20 -94 30C-80 40 -42 44 -22 34C-12 22 -26 0 -52 2Z', 'orange', 6, () => a.line('M-94 28C-72 26 -50 26 -30 22', RAMPS.orange.shade, 4, 0.7));
      eye(a, 12, -8, 16);
      a.shine(-20, -42, 14, 6, -20, 0.5);
    });
  }),

  object('chick', (a) => {
    const down = RAMPS.yellow;
    for (const x of [206, 306]) {
      a.tube(`M${x} 420L${x} 452`, 16, 'orange', { gloss: false });
      a.tube(`M${x} 454L${x - 30} 466M${x} 454L${x} 470M${x} 454L${x + 30} 466`, 15, 'orange', { gloss: false });
    }
    mass(a, blade([250, 122], [200, 62], 30, { bend: 9, tip: 0.5, root: 0.7 }), down, 5);
    mass(a, blade([262, 122], [318, 64], 30, { bend: -9, tip: 0.5, root: 0.7 }), down, 5);
    mass(a, blade([256, 122], [260, 38], 34, { bend: 5, tip: 0.5, root: 0.7 }), down, 5);
    const wing = 'M156 250C128 212 98 180 68 162C50 152 36 166 41 184C43 192 46 199 50 206C34 202 24 216 31 232C36 244 44 252 53 259C43 264 43 280 56 288C88 306 128 314 164 310Z';
    for (const m of [(d: string) => d, (d: string) => mirror(d, 256)])
      mass(a, m(wing), calm(down, 0.7), 9, () => a.line(m('M50 206C62 212 72 214 84 214M53 259C66 263 78 263 92 260'), down.deep, 6, 0.7));
    const body = 'M256 100C346 100 390 160 402 236C416 326 360 432 256 432C152 432 96 326 110 236C122 160 166 100 256 100Z';
    mass(a, body, down, 16, () => {
      const belly = fluff(256, 392, 104, 84, 13, 6, 0.56);
      coat(a, body, belly, { light: '#FFFBE6', base: '#FFF0B8', deep: '#FFD572', shade: '#F0AE3C' }, 16);
      a.cheeks(256, 262, 224, 27);
    });
    a.shine(164, 162, 30, 15, -40, 0.65);
    a.eyes(256, 214, 146, 20);
    mass(a, 'M230 252Q256 262 282 252C280 280 270 292 256 292C242 292 232 280 230 252Z', RAMPS.coral, 4);
    mass(a, 'M220 242C234 222 278 222 292 242C288 256 272 264 256 264C240 264 224 256 220 242Z', 'orange', 5);
    a.shine(246, 236, 9, 3.4, -8, 0.6);
  }),

  object('duck', (a) => {
    const green: Ramp = { light: '#86E6B8', base: '#22A97F', deep: '#157D6C', shade: '#0E5358' };
    const breast: Ramp = { light: '#D99A78', base: '#A8634A', deep: '#7C4140', shade: '#552C38' };
    const grey: Ramp = { light: '#F4F1F9', base: '#E2DDEC', deep: '#B9B0CD', shade: '#9086AC' };
    const flank: Ramp = { light: '#EBDACE', base: '#C4AA9C', deep: '#997C7E', shade: '#6A5262' };
    const at = 'translate(346 134)';
    const head = ellipse(0, 0, 92, 88);
    for (const [x, dy] of [[288, -6], [206, 0]] as const) {
      a.tube(`M${x} 396L${x} ${444 + dy}`, 17, 'orange', { gloss: false });
      const y = 474 + dy;
      const foot = `M${x - 16} ${y - 18}C${x - 16} ${y - 38} ${x + 10} ${y - 42} ${x + 22} ${y - 32}L${x + 62} ${y - 16}C${x + 72} ${y - 10} ${x + 66} ${y} ${x + 56} ${y - 2}C${x + 48} ${y - 8} ${x + 42} ${y - 6} ${x + 38} ${y}C${x + 26} ${y + 2} ${x + 22} ${y - 6} ${x + 12} ${y - 2}C${x + 4} ${y + 2} ${x - 16} ${y + 2} ${x - 16} ${y - 18}Z`;
      mass(a, foot, 'orange', 6, () => a.line(`M${x + 14} ${y - 24}L${x + 42} ${y - 8}M${x + 4} ${y - 22}L${x + 14} ${y - 6}`, RAMPS.orange.deep, 4.5, 0.8));
    }
    // The tail feathers and the black curl of a drake.
    mass(a, 'M196 262C150 250 116 240 114 204C113 178 128 164 146 168C156 170 162 181 171 180C181 179 182 167 174 158C160 142 140 138 122 148C94 164 84 204 98 240C110 268 150 290 196 290Z', RAMPS.ink, 6);
    const body = 'M296 180C288 228 262 252 216 254C160 256 96 248 44 210C36 218 40 234 50 244C38 246 34 258 44 270C38 278 44 292 58 298C66 350 98 388 148 406C220 430 314 422 364 372C402 332 406 262 398 180Z';
    mass(a, body, grey, 14, () => {
      coat(a, body, 'M270 160L430 160L430 440L322 440C286 390 270 310 286 240Z', breast, 14);
      coat(a, body, 'M270 160L430 160L430 214C388 250 320 252 272 232Z', RAMPS.snow, 14);
      cast(a, at, [head], RAMPS.snow, 1, 2, 14);
      a.line('M50 244C66 254 80 260 96 264M44 270C58 278 72 282 88 284', grey.deep, 6, 0.9);
    });
    const wing = 'M120 284C158 254 218 246 266 262C300 274 318 300 308 328C296 358 246 372 204 366C182 362 166 354 158 344C142 344 128 334 126 324C108 324 92 312 88 300C100 300 112 294 120 284Z';
    mass(a, wing, flank, 9, () => {
      a.line('M158 344C172 347 186 344 200 336', flank.deep, 6, 0.85);
      // The blue patch of a mallard with its white hem, half covered by the feathers above it.
      a.clip('M330 280L330 331C302 351 250 358 212 350C192 346 178 338 170 326L240 296Z', () => mass(a, wing, 'snow', 9));
      a.clip('M330 280L330 322C302 342 252 349 216 342C198 338 187 332 180 324L240 296Z', () => {
        mass(a, wing, 'blue', 9);
        a.line('M234 310L212 350M268 310L250 354M300 302L288 350', RAMPS.blue.deep, 4.5, 0.8);
      });
      a.clip('M330 240L330 300C326 322 306 330 292 318C284 334 262 336 252 322C240 338 218 336 210 322C196 332 178 328 166 316C154 326 140 328 126 324L70 324L70 240Z', () => mass(a, wing, flank, 9));
      a.line('M330 300C326 322 306 330 292 318C284 334 262 336 252 322C240 338 218 336 210 322C196 332 178 328 166 316C154 326 140 328 126 324', flank.deep, 6, 0.85);
    });
    a.group(at, () => {
      mass(a, 'M18 26C50 20 84 26 106 38C116 46 108 58 94 60C66 62 34 58 14 48C4 40 6 28 18 26Z', far('yellow', 0.8), 6);
      mass(a, head, green, 12, () => a.dot(-38, 28, 20, 13.6, '#FF9A8F', 0.75));
      eye(a, -22, -8, 17);
      eye(a, 56, -10, 15, 0.76);
      mass(a, 'M10 14C24 0 48 0 66 10C90 18 116 22 126 34C132 46 120 52 104 52C70 54 34 52 12 44C-2 36 0 22 10 14Z', 'yellow', 7, () => {
        a.line('M4 40C40 48 90 46 126 38', RAMPS.yellow.shade, 4.5, 0.75);
        a.dot(44, 16, 5, 3, RAMPS.yellow.shade, 0.9, 20);
        a.dot(62, 20, 4, 3, RAMPS.yellow.shade, 0.9, 20);
      });
      a.shine(-44, -50, 22, 11, -36, 0.55);
    });
  }),
];
