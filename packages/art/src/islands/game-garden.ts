import { ellipse, mix, roundRect, type Art, type Paint, type Ramp } from '../kit.ts';
import { flower, grass } from '../scenery.ts';
import { islandBase, shoreRock, type Ground } from './base.ts';
import { pennant, type IslandDrawing } from './details.ts';
import { drum, drumPath, extrude, frame, onGround, openCurve, poly, rampFor, slab, stroke, thickness, tile, TILT, type Pt } from './diorama.ts';

const LAWN: Ramp = { light: '#E4F8A2', base: '#A5E063', deep: '#66BE4F', shade: '#2E8F56' };
const TURF: Ramp = { light: '#C3F07C', base: '#74CC4C', deep: '#3DA653', shade: '#1B7256' };
const TIMBER: Ramp = { light: '#FFE7B8', base: '#F0B768', deep: '#CB8143', shade: '#8E5230' };
const LEAVES: Ramp = { light: '#8FE07E', base: '#3DB260', deep: '#1F875C', shade: '#125E50' };
const IVORY: Ramp = { light: '#FFFFFF', base: '#FFF6E2', deep: '#F1D3A2', shade: '#CE9C66' };

/** The body of the island is a wooden tub: staves, with a Zero or a One let into every second one. */
function staves(a: Art, { rim, h }: Ground) {
  for (let t = 4, i = 0; t < 180; t += 8, i++) {
    a.line(`M${rim(t, 1.01).join(' ')}L${rim(t, 0.94, h).join(' ')}`, TIMBER.shade, 2.6, 0.5);
    const [x, y] = rim(t + 4, 0.985, h * 0.72);
    const narrow = Math.max(0.3, Math.sin(((t + 4) * Math.PI) / 180));
    if (i % 4 === 1) a.line(ellipse(x, y, 6 * narrow, 7.5), IVORY.base, 4.4, 0.95);
    if (i % 4 === 3) a.line(`M${x} ${y - 7}V${y + 7}`, IVORY.base, 5, 0.95);
  }
}

/** Mown stripes, and the lines of the small pitch on the right. */
function mown(a: Art, { surface }: Ground) {
  a.clip(surface, () => {
    for (let i = -5; i < 6; i += 2) a.flat(poly(onGround([[i * 58, -300], [(i + 1) * 58, -300], [(i + 1) * 58, 300], [i * 58, 300]], 320, 398, 14)), '#5DB847', 0.24);
    const area = onGround([[-20, -88], [-112, -88], [-112, 84], [-20, 84]], 560, 388, 10);
    a.line(openStraight(area), '#FFFFFF', 5, 0.92);
    a.line(openCurve(onGround([[-112, -40], [-142, -26], [-152, 0], [-142, 26], [-112, 40]], 560, 388, 10)), '#FFFFFF', 5, 0.92);
  });
}
const fix = (value: number) => Math.round(value * 10) / 10;
const openStraight = (points: Pt[]) => `M${points.map((point) => point.join(' ')).join('L')}`;

/** A hedge that was cut into a digit. It grows out of a wooden pot at (x, y). */
export function topiary(a: Art, x: number, y: number, s: number, digit: 0 | 1) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    drum(a, 0, 0, 25, 24, TIMBER, { top: 31, lid: 'bark' });
    a.pill(-6, -46, 12, 26, 'bark', { gloss: false });
    if (digit) extrude(a, stroke('M-17 -127L6 -145V-56', 41), [10, -8], LEAVES, { shade: 0.06 });
    else {
      thickness(a, ellipse(0, -96, 47, 60), [10, -8], LEAVES);
      a.ring(0, -96, 47, 60, 30, LEAVES);
    }
    for (const [lx, ly] of (digit ? [[-10, -124], [10, -104], [-4, -82], [12, -66]] : [[-32, -108], [-20, -142], [26, -138], [35, -92], [-22, -58], [24, -56]])) a.line(`M${lx - 5} ${ly + 2}Q${lx} ${ly - 5} ${lx + 6} ${ly + 1}`, LEAVES.light, 3.4, 0.6);
  });
}

/** A round pavilion on Ones, with a striped roof and a Zero on top. */
export function pavilion(a: Art, cx: number, y: number) {
  const [r, h] = [98, 136];
  drum(a, cx, y + 10, r + 16, 12, TIMBER);
  drum(a, cx, y - 2, r, 12, TIMBER, { gloss: false });
  const post = (at: number, near: boolean) => {
    const t = (at * Math.PI) / 180;
    const [px, py] = [cx + Math.cos(t) * r * 0.84, y - 14 + Math.sin(t) * r * 0.84 * TILT];
    a.solid(drumPath(px, py, 8, h), near ? IVORY : TIMBER, { light: [-1, -0.1], shade: 0.16 });
    drum(a, px, py + 2, 12, 9, 'coral', { gloss: false });
  };
  for (const at of [200, 250, 290, 340]) post(at, false);
  fourInARow(a, cx - 41, y - 22);
  for (const at of [156, 24]) post(at, true);

  const eave = y - h - 8;
  const R = r + 22;
  /* The dark under the roof. */
  a.dot(cx, eave + 6, R - 8, (R - 8) * TILT, '#8E3A34');
  const roof = `M${cx - R} ${eave}C${cx - R + 6} ${eave - 52} ${cx - 62} ${eave - 92} ${cx} ${eave - 100}C${cx + 62} ${eave - 92} ${cx + R - 6} ${eave - 52} ${cx + R} ${eave}A${R} ${R * TILT} 0 0 1 ${cx - R} ${eave}Z`;
  a.solid(roof, IVORY, {
    light: [-1, -0.3],
    shade: 0.1,
    inside: () => {
      const top: Pt = [cx, eave - 102];
      const foot = (at: number): Pt => [cx - Math.cos((at * Math.PI) / 180) * (R + 2), eave + Math.sin((at * Math.PI) / 180) * (R * TILT + 6)];
      for (let i = 0; i < 9; i += 2) {
        const [from, to] = [foot(i * 20), foot((i + 1) * 20)];
        const side = (p: Pt) => `${cx + (p[0] - cx) * 0.98} ${eave - 56 + (p[1] - eave) * 0.6}`;
        a.flat(`M${top.join(' ')}Q${side(from)} ${from.join(' ')}L${to.join(' ')}Q${side(to)} ${top.join(' ')}Z`, a.linear([[0, '#FF9A8C'], [0.45, '#FF6B6B'], [1, '#E0455A']], 60));
      }
    },
  });
  /* A frill of half Zeros along the edge. */
  const at = (k: number): Pt => [cx - Math.cos((k * Math.PI) / 18) * R, eave + Math.sin((k * Math.PI) / 18) * R * TILT];
  const flap = (i: number) => {
    const [[x0, y0], [x1, y1]] = [at(i), at(i + 1)];
    const w = (x1 - x0) / 2;
    return `M${fix(x0)} ${fix(y0 - 3)}L${fix(x1)} ${fix(y1 - 3)}V${fix(y1 + 5)}A${fix(w)} ${fix(Math.min(w, 10))} 0 0 1 ${fix(x0)} ${fix(y0 + 5)}Z`;
  };
  for (const [first, paint] of [[0, rampFor('coral')], [2, IVORY]] as const) {
    const flaps = Array.from({ length: 18 }, (_, i) => (i % 4 === first || i % 4 === first + 1 ? flap(i) : '')).join('');
    a.flat(flaps, paint.deep);
    a.clip(flaps, () => a.group('translate(-2 -2.4)', () => a.flat(flaps, a.linear([[0, mix(paint.base, paint.light, 0.6)], [1, paint.base]]))));
  }
  a.shine(cx - 62, eave - 54, 26, 8, -42, 0.7);
  drum(a, cx, eave - 92, 17, 10, 'yellow', { gloss: false });
  a.ring(cx, eave - 126, 25, 29, 14, 'yellow');
}

/** Four in a row, on a stand. (x, y) is its lower left corner. */
function fourInARow(a: Art, x: number, y: number) {
  const fr = frame(x, y, 8);
  a.group(fr.transform, () => {
    a.pill(2, -30, 9, 32, 'bark', { gloss: false });
    a.pill(74, -30, 9, 32, 'bark', { gloss: false });
    extrude(a, roundRect(0, -78, 84, 66, 12), fr.back(16), 'yellow', { shade: 0.05, bevel: 3 });
    const discs = ['....', '.c..', 'ccic', 'icii'];
    discs.slice(1).forEach((row, j) => [...row].forEach((disc, i) => {
      const [cx, cy] = [13.5 + i * 19, -65 + j * 20];
      if (disc === '.') a.dot(cx, cy, 7.4, 7.4, '#B4581A');
      else {
        const paint = rampFor(disc === 'c' ? 'coral' : 'snow');
        a.dot(cx, cy, 7.4, 7.4, paint.deep).dot(cx - 0.7, cy - 0.9, 6.5, 6.4, paint.base).dot(cx - 2, cy - 2.6, 2.6, 2.2, paint.light, 0.9);
      }
    }));
  });
}

/** The great play mat: a wooden frame with light and dark squares. */
function board(a: Art, cx: number, cy: number, size: number, cells: number, turn: number) {
  slab(a, tile(cx, cy, size, size, turn, 0.09), 11, TIMBER, {
    inside: () => {
      const inner = size * 0.88;
      const cell = inner / cells;
      a.flat(poly(onGround([[-inner / 2, -inner / 2], [inner / 2, -inner / 2], [inner / 2, inner / 2], [-inner / 2, inner / 2]], cx, cy, turn)), IVORY.base);
      for (let i = 0; i < cells; i++)
        for (let j = i % 2; j < cells; j += 2) {
          const [x, y] = [-inner / 2 + i * cell, -inner / 2 + j * cell];
          a.flat(poly(onGround([[x, y], [x + cell, y], [x + cell, y + cell], [x, y + cell]], cx, cy, turn)), a.linear([[0, '#3FAF63'], [1, '#2A9159']], 40));
        }
    },
  });
}

/** The turned foot of a playing piece. Gives the height where the piece begins. */
function foot(a: Art, x: number, y: number, r: number, paint: Paint): number {
  a.shadow(x + r * 0.4, y + 3, r * 1.5, r * 0.56, 0.5, '#0B4A3A');
  drum(a, x, y, r, r * 0.34, paint);
  drum(a, x, y - r * 0.34, r * 0.74, r * 0.26, paint, { gloss: false });
  return y - r * 0.6;
}

/** ZERO as a playing piece. */
export function zeroPiece(a: Art, x: number, y: number) {
  const top = foot(a, x, y, 46, 'coral');
  const [cy, rx, ry] = [top - 58, 48, 60];
  thickness(a, ellipse(x, cy, rx, ry), [13, -6], 'coral');
  /* Through the hole one sees the inside of the ring. */
  a.ring(x, cy, rx, ry, 25, 'coral');
  a.line(`M${x + 21} ${cy - 22}C${x + 29} ${cy - 4} ${x + 27} ${cy + 20} ${x + 12} ${cy + 33}`, '#A92B55', 5, 0.35);
}

/** ONE as a playing piece, with the crown of a queen. */
export function onePiece(a: Art, x: number, y: number) {
  const top = foot(a, x, y, 44, 'yellow');
  a.solid(`M${x - 28} ${top + 6}C${x - 17} ${top - 22} ${x - 18} ${top - 60} ${x - 21} ${top - 88}H${x + 21}C${x + 18} ${top - 60} ${x + 17} ${top - 22} ${x + 28} ${top + 6}A30 10 0 0 1 ${x - 28} ${top + 6}Z`, 'yellow', { light: [-1, -0.15], shade: 0.16 });
  a.shine(x - 11, top - 46, 3.4, 22, 1, 0.65);
  drum(a, x, top - 82, 30, 9, 'orange', { gloss: false });
  const head = top + 16;
  a.solid(`M${x - 22} ${head - 106}L${x - 33} ${head - 138}L${x - 15} ${head - 124}L${x} ${head - 146}L${x + 15} ${head - 124}L${x + 33} ${head - 138}L${x + 22} ${head - 106}A22 8 0 0 1 ${x - 22} ${head - 106}Z`, 'yellow', { shade: 0.1 });
  for (const [bx, by] of [[-33, -140], [0, -149], [33, -140]] as const) a.ball(x + bx, head + by, 6.5, 6.5, 'coral');
}

/** A draughtsman lying on the mat, or a pile of them. */
export function draughts(a: Art, x: number, y: number, paints: Paint[]) {
  a.shadow(x + 7, y + 2, 30, 12, 0.5, '#0B4A3A');
  paints.forEach((paint, i) => {
    drum(a, x, y - i * 10, 20, 10, paint, { gloss: false });
    a.line(ellipse(x, y - i * 10 - 10, 12, 12 * TILT), rampFor(paint).deep, 2.4, 0.6);
  });
}

/** A goal with a net. (x, y) is the foot of its left post. */
export function goal(a: Art, x: number, y: number) {
  const fr = frame(x, y, 24);
  a.group(fr.transform, () => {
    const [bx, by] = fr.back(44);
    const net = `M0 -72L${bx} ${by - 44}L${bx} ${by}H${74 + bx}V${by - 44}L74 -72Z`;
    a.flat(net, '#FFFFFF', 0.34);
    a.clip(net, () => {
      a.line(Array.from({ length: 28 }, (_, i) => `M${i * 10 - 80} 10l70 -110M${i * 10 - 80} -100l70 110`).join(''), '#FFFFFF', 1.7, 0.85);
    });
    a.line(`M0 -72L${bx} ${by - 44}V${by}M74 -72L${74 + bx} ${by - 44}V${by}`, '#D5DEF7', 3);
    a.tube('M0 0V-74H74V0', 9, 'snow');
  });
}

/** A gutter on Ones where marbles run down. Points are in the middle of the gutter. */
const TRACK: Pt[] = [[62, 296], [80, 340], [142, 356], [148, 384], [94, 402], [100, 432], [166, 450]];
function track(a: Art) {
  for (const [x, top, y] of [[64, 302, 388], [104, 354, 410], [150, 372, 420]] as const) {
    a.shadow(x + 5, y, 17, 7, 0.4, '#0B4A3A');
    a.pill(x - 6, top, 12, y - top, 'bark', { gloss: false });
  }
  a.group('translate(3 9)', () => a.line(openCurve(TRACK), TIMBER.shade, 25));
  a.line(openCurve(TRACK), TIMBER.deep, 25);
  a.line(openCurve(TRACK), TIMBER.light, 22);
  a.line(openCurve(TRACK), mix(TIMBER.base, TIMBER.deep, 0.75), 13);
  a.line(openCurve(TRACK), TIMBER.base, 8, 0.8);
  for (const [x, y, paint] of [[108, 347, 'coral'], [120, 393, 'turquoise'], [140, 445, 'yellow']] as const) a.ball(x, y - 4, 10, 10, paint);
}

/** A football: white, with a few ink patches. */
export function football(a: Art, x: number, y: number, r: number) {
  a.ball(x, y, r, r, 'snow', {
    inside: () => {
      a.dot(x + r * 0.05, y + r * 0.02, r * 0.34, r * 0.32, '#2C3A74');
      for (let i = 0; i < 5; i++) {
        const t = ((i * 72 - 90) * Math.PI) / 180;
        const [c, s] = [Math.cos(t), Math.sin(t)];
        a.line(`M${x + c * r * 0.3} ${y + s * r * 0.3}L${x + c * r * 0.72} ${y + s * r * 0.72}`, '#8593C4', r * 0.09);
        a.dot(x + c * r * 0.98, y + s * r * 0.98, r * 0.27, r * 0.27, '#2C3A74');
      }
    },
  });
}

export const gameGarden: IslandDrawing = {
  draw(a) {
    islandBase(a, {
      top: LAWN,
      side: TIMBER,
      lip: TURF,
      seed: 4.6,
      drip: [12, 26],
      scallops: 15,
      strata: false,
      shadowColor: '#0B4A3A',
      shadows: [[318, 364, 144, 0.34], [142, 348, 46, 0.3], [496, 346, 46, 0.3], [330, 440, 158, 0.3], [532, 392, 60, 0.22]],
      onSide: staves,
      onTop: (_, ground) => mown(a, ground),
    });
    topiary(a, 142, 342, 0.98, 0);
    topiary(a, 496, 340, 0.98, 1);
    pavilion(a, 318, 346);
    goal(a, 500, 394);
    board(a, 324, 434, 212, 6, 45);
    draughts(a, 324, 412, ['coral', 'coral']);
    draughts(a, 366, 432, ['snow']);
    track(a);
    zeroPiece(a, 216, 440);
    onePiece(a, 432, 442);
    draughts(a, 322, 464, ['yellow', 'yellow']);
    flower(a, 468, 476, 0.42, { paint: 'coral', center: 'yellow' });
    flower(a, 246, 482, 0.4, { paint: 'yellow', center: 'orange' });
    grass(a, 492, 470, 0.4);
    shoreRock(a, 92, 514, 0.8, 'sand');
    shoreRock(a, 548, 514, 0.9, 'sand');
    shoreRock(a, 518, 530, 0.5, 'sand');
  },
  parts: [
    { box: [338, 40, 74, 44], motion: 'sway', pivot: [342, 62], draw: (a) => pennant(a, 342, 48, 58, 28, 'coral') },
    { box: [488, 406, 56, 56], motion: 'float', draw: (a) => football(a, 516, 434, 22) },
  ],
};
