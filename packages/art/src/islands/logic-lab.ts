import { ellipse, polygon, roundRect, type Art, type Paint, type Ramp } from '../kit.ts';
import { pine } from '../scenery.ts';
import { islandBase, shoreRock } from './base.ts';
import { arch, archDoor, glow, type IslandDrawing } from './details.ts';
import { domePath, drum, extrude, frame, lit, TILT } from './diorama.ts';

const SNOW: Ramp = { light: '#FFFFFF', base: '#EEF6FF', deep: '#CFE0FA', shade: '#8FB0E4' };
const ICE: Ramp = { light: '#8FEFE2', base: '#22BFB0', deep: '#0E8F8C', shade: '#0A5F72' };
const FROST: Ramp = { light: '#FFFFFF', base: '#F6FAFF', deep: '#C3D8F8', shade: '#8AA8E0' };

/** A jigsaw piece standing on (0, 0) to (size, 0). Knobs: 1 is out, -1 is in, 0 is a straight side. */
export function jigsaw(size: number, [top, right, bottom, left]: [number, number, number, number]): string {
  const r = size * 0.18;
  const neck = r * 0.7;
  const corner = size * 0.09;
  const straight = size / 2 - neck - corner;
  const side = (knob: number, dx: number, dy: number, turnX: number, turnY: number) => {
    /* Walk along one side; the knob is an arc of a circle just outside or inside of it. */
    const walk = (length: number) => `l${dx * length} ${dy * length}`;
    const line = knob ? `${walk(straight)}a${r} ${r} 0 1 ${knob > 0 ? 1 : 0} ${dx * neck * 2} ${dy * neck * 2}${walk(straight)}` : walk(size - corner * 2);
    return `${line}q${dx * corner} ${dy * corner} ${(dx + turnX) * corner} ${(dy + turnY) * corner}`;
  };
  return `M${corner} ${-size}${side(top, 1, 0, 0, 1)}${side(right, 0, 1, -1, 0)}${side(bottom, -1, 0, 0, -1)}${side(left, 0, -1, 1, 0)}Z`;
}

/** A glass flask with something colourful in it, standing on (x, y). */
function flask(a: Art, x: number, y: number, s: number, liquid: Ramp, level: number) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    const glass = 'M-16 -128V-84L-50 -22C-58 -6 -48 4 -34 4H34C48 4 58 -6 50 -22L16 -84V-128Z';
    a.flat(glass, a.linear([[0, '#FFFFFF', 0.92], [0.5, '#DDF6FA', 0.86], [1, '#A6DCEB', 0.92]], 20));
    a.clip(glass, () => {
      a.solid(`M-70 ${level}Q-34 ${level + 9} 0 ${level}T70 ${level}V20H-70Z`, liquid, { shade: 0.1 });
      a.dot(-6, level + 1, 40, 4, liquid.light, 0.65);
      for (const [bx, by, r] of [[-22, -16, 6], [4, -26, 4.5], [22, -12, 5], [-4, -8, 3.5]] as const) a.dot(bx, by, r, r, '#FFFFFF', 0.5);
      a.line(glass, '#5FA9CC', 3.4, 0.5);
    });
    a.pill(-22, -138, 44, 14, 'snow', { gloss: false });
    a.line('M-32 -34L-13 -70', '#FFFFFF', 7, 0.85);
    a.line('M-8 -116V-92', '#FFFFFF', 5, 0.85);
  });
}

const PURPLE: Ramp = { light: '#D9C6FF', base: '#9B6CF8', deep: '#6938D9', shade: '#47249E' };

/** A toy block with one shape on its front. */
function block(a: Art, x: number, y: number, size: number, paint: Paint, shape: 'circle' | 'square' | 'triangle', color: string) {
  const fr = frame(x, y, 15);
  a.group(fr.transform, () => {
    extrude(a, roundRect(0, -size, size, size, size * 0.17), fr.back(size * 0.95), paint, { bevel: 3, shade: 0.06 });
    const c = size / 2;
    const r = size * 0.26;
    const d = shape === 'circle' ? ellipse(c, -c, r, r) : shape === 'square' ? roundRect(c - r * 0.92, -c - r * 0.92, r * 1.84, r * 1.84, r * 0.3) : polygon([[c, -c - r * 1.12], [c + r * 1.14, -c + r * 0.86], [c - r * 1.14, -c + r * 0.86]], 0.16);
    a.flat(d, color);
    a.clip(d, () => a.group('translate(3 4)', () => a.flat(d, '#FFFFFF', 0.28)));
  });
}

export const logicLab: IslandDrawing = {
  draw(a) {
    islandBase(a, { top: SNOW, side: ICE, lip: FROST, seed: 1.3, drip: [18, 44], scallops: 11, shadowColor: '#2B5FA8', shadows: [[104, 370, 46], [152, 350, 34], [520, 352, 40], [308, 416, 172, 0.32], [500, 448, 80, 0.3], [122, 447, 52, 0.3], [193, 467, 36, 0.3]] });
    const [cx, y, r, h] = [308, 384, 156, 188];

    pine(a, 104, 370, 0.86, { snow: true, paint: 'turquoise', ground: false });
    pine(a, 152, 350, 0.62, { snow: true, paint: 'turquoise', ground: false });
    pine(a, 520, 352, 0.74, { snow: true, paint: 'turquoise', ground: false });

    /* The floor ring and everything behind the glass. */
    drum(a, cx, y + 30, r + 14, 32, 'turquoise', { lid: lit('turquoise', 0.7) });
    const glass = domePath(cx, y, r, h);
    a.flat(glass, a.radial([[0, '#F4FFFD'], [0.5, '#C5F5EE'], [0.84, '#86E0D8'], [1, '#4CC3BF']], 0.4, 0.34, 0.74));
    a.clip(glass, () => {
      a.dot(cx, y, r, r * TILT, '#5CCFC6', 0.55);
      a.line(`M${cx - 150} ${y - 76}H${cx + 150}`, '#FFFFFF', 11, 0.95);
      a.line(`M${cx - 150} ${y - 69}H${cx + 150}`, '#0E8F86', 3, 0.35);
      /* What comes next? A pattern runs along the wall. */
      for (const [x, kind] of [[-120, 0], [-88, 1], [-56, 2], [62, 0], [94, 1], [124, 2]] as const) {
        const d = kind === 0 ? ellipse(cx + x, y - 32, 12, 12) : kind === 1 ? polygon([[cx + x, y - 46], [cx + x + 14, y - 20], [cx + x - 14, y - 20]], 0.2) : roundRect(cx + x - 11, y - 43, 22, 22, 5);
        a.flat(d, kind === 1 ? '#8B5CF6' : '#FFFFFF', kind === 1 ? 0.75 : 0.9);
      }
      /* Bottles on the shelf. */
      a.group(`translate(${cx - 78} ${y - 81}) scale(1.25)`, () => {
        a.ball(0, -17, 18, 17, PURPLE);
        a.pill(-6, -46, 12, 20, 'snow', { r: 4, gloss: false });
      });
      a.group(`translate(${cx - 34} ${y - 81}) scale(1.25)`, () => {
        for (const [i, paint] of (['yellow', 'turquoise', 'pink'] as const).entries()) {
          a.pill(i * 15 - 6, -36, 11, 36, 'snow', { gloss: false });
          a.pill(i * 15 - 4, -22 - i * 4, 7, 20 + i * 4, paint, { gloss: false });
        }
      });
      a.group(`translate(${cx + 78} ${y - 81}) scale(1.25)`, () => {
        a.group('translate(-15 0)', () => a.solid(jigsaw(30, [1, 1, 0, -1]), 'yellow', { shade: 0.08 }));
      });
      /* A lamp hangs from the top. */
      a.line(`M${cx} ${y - h}V${y - h + 36}`, '#0E8F86', 4, 0.8);
      glow(a, cx, y - h + 58, 62, '#FFE08A', 1);
      a.ball(cx, y - h + 54, 9, 9, 'yellow', { gloss: false });
      a.solid(`M${cx - 27} ${y - h + 54}A27 24 0 0 1 ${cx + 27} ${y - h + 54}Q${cx} ${y - h + 62} ${cx - 27} ${y - h + 54}Z`, PURPLE, { shade: 0.1 });
    });

    /* Ribs and reflections of the dome. */
    for (const at of [-0.82, -0.3, 0.42, 0.9]) {
      const x0 = cx + r * at;
      const y0 = y + r * TILT * Math.sqrt(1 - at * at);
      a.line(`M${x0} ${y0}A${Math.abs(r * at)} ${y0 - y + h} 0 0 ${at < 0 ? 1 : 0} ${cx} ${y - h}`, '#FFFFFF', 5.5, 0.72);
    }
    a.clip(glass, () => {
      a.line(`M${cx - r + 21} ${y - 62}C${cx - r + 32} ${y - 112} ${cx - 98} ${y - h + 40} ${cx - 62} ${y - h + 25}`, '#FFFFFF', 15, 0.78);
      a.line(`M${cx - r + 16} ${y - 34}L${cx - r + 17} ${y - 39}`, '#FFFFFF', 13, 0.7);
      a.line(`M${cx + r - 8} ${y - 4}C${cx + r - 8} ${y - 84} ${cx + 88} ${y - h + 28} ${cx + 34} ${y - h + 12}`, '#FFFFFF', 7, 0.45);
    });

    /* The front door. */
    const door = frame(272, 420, 9);
    a.group(door.transform, () => {
      extrude(a, arch(40, 0, 82, 92), door.back(56), 'snow', { shade: 0.05, side: 'turquoise' });
      archDoor(a, 40, 0, 50, 66, PURPLE, { frame: 'turquoise' });
    });

    /* The missing piece is the roof. */
    drum(a, cx, y - h + 14, 40, 17, 'turquoise', { gloss: false });
    const top = frame(cx - 50, y - h + 3, 12);
    a.group(top.transform, () => extrude(a, jigsaw(94, [1, 1, 0, -1]), top.back(36), PURPLE, { bevel: 5, shade: 0.05 }));

    flask(a, 118, 446, 0.92, PURPLE, -56);
    flask(a, 190, 466, 0.62, { light: '#FFE9A8', base: '#FFC93C', deep: '#F08C1A', shade: '#C9620F' }, -48);

    block(a, 440, 440, 58, PURPLE, 'circle', '#FFFFFF');
    block(a, 508, 446, 58, 'turquoise', 'square', '#FFFFFF');
    block(a, 472, 380, 58, 'yellow', 'triangle', '#FFFFFF');

    shoreRock(a, 94, 516, 0.88, ICE);
    shoreRock(a, 128, 532, 0.52, SNOW);
    shoreRock(a, 552, 508, 0.8, ICE);
    a.shine(256, 474, 20, 3.4, 4, 0.9);
  },
  parts: [
    { box: [94, 246, 50, 72], motion: 'puff', draw: (a) => { for (const [x, y, r] of [[112, 302, 9], [128, 280, 12], [110, 260, 7]] as const) a.ball(x, y, r, r, PURPLE); } },
  ],
};
