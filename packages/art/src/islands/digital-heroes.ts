import { ellipse, star, type Art, type Paint, type Ramp } from '../kit.ts';
import { cast, islandBase, shoreRock, type Ground } from './base.ts';
import { archWindow, flagPole, glow, pennant, zeroWindow, type IslandDrawing } from './details.ts';
import { battlements, drum, extrude, floor, frame, lit, ribbon, stroke, type Pt } from './diorama.ts';

const CLOUD: Ramp = { light: '#FFFFFF', base: '#F0F5FF', deep: '#C7D5FB', shade: '#8FA5EA' };
const PUFF: Ramp = { light: '#FFFFFF', base: '#F4F7FF', deep: '#B9C9FA', shade: '#7F96E6' };
const CORE: Ramp = { light: '#93B8FF', base: '#4B7BF5', deep: '#2F4FD0', shade: '#2A2C96' };
const TOWER: Ramp = { light: '#A9C6FF', base: '#3E78F2', deep: '#2350C6', shade: '#1E2F86' };

/** The classic shield, standing on its point at (0, 0). `k` makes it smaller around its middle. */
function shield(k = 1): string {
  const p = (x: number, y: number) => `${x * k} ${-150 + (y + 150) * k}`;
  return `M${p(0, -304)}C${p(34, -282)} ${p(74, -274)} ${p(108, -274)}Q${p(124, -274)} ${p(124, -256)}C${p(124, -150)} ${p(104, -58)} ${p(12, -4)}Q${p(0, 4)} ${p(-12, -4)}C${p(-104, -58)} ${p(-124, -150)} ${p(-124, -256)}Q${p(-124, -274)} ${p(-108, -274)}C${p(-74, -274)} ${p(-34, -282)} ${p(0, -304)}Z`;
}

function toothed(w: number, h: number, teeth: number, tooth: number): string {
  const step = w / (teeth * 2 - 1);
  let d = `M0 0V${-h}`;
  for (let i = 0; i < teeth; i++) d += `V${-h - tooth}H${(i * 2 + 1) * step}${i < teeth - 1 ? `V${-h}H${(i * 2 + 2) * step}` : ''}`;
  return `${d}V0Z`;
}

function tower(a: Art, x: number, y: number, r: number, h: number, paint: Paint) {
  cast(a, x, y, r * 1.25, 0.32, '#2A2C96');
  drum(a, x, y, r, h, paint, { lid: lit(paint, 0.5) });
  battlements(a, x, y - h, r - 5, 12, r * 0.42, 14, paint, 'back');
  battlements(a, x, y - h, r - 5, 12, r * 0.42, 14, paint, 'front');
}

/** A bank of cloud: many Zeros that share one soft body. Each entry is [degrees along the rim, radius]. */
function bank(a: Art, g: Ground, puffs: [number, number][], down: number, paint: Paint) {
  const at = puffs.map(([t, r]) => [...g.rim(t, 0.99, down), r] as const);
  const d = at.map(([x, y, r]) => ellipse(x, y, r, r * 0.8)).join('');
  a.group('translate(0 5)', () => a.flat(d, '#5F7BE0', 0.22));
  a.solid(d, paint, { shade: 0.045, light: [-0.7, -1.2] });
  for (const [x, y, r] of at) a.line(`M${x - r * 0.62} ${y - r * 0.2}A${r * 0.72} ${r * 0.56} 0 0 1 ${x + r * 0.1} ${y - r * 0.6}`, '#FFFFFF', r * 0.12, 0.95);
}

export const digitalHeroes: IslandDrawing = {
  draw(a) {
    const path: Pt[] = [[318, 432], [322, 456], [312, 476], [322, 498]];
    const g = islandBase(a, {
      top: CLOUD,
      side: CORE,
      lip: PUFF,
      seed: 4.6,
      drip: [10, 20],
      scallops: 9,
      strata: false,
      h: 72,
      onTop: () => floor(a, ribbon(path, [84, 78, 88, 112]), { light: '#CFE0FF', base: '#A9C6FF', deep: '#7DA2F7', shade: '#4B7BF5' }),
    });

    /* The whole edge is a ring of cloud. */
    const BACK: Ramp = { light: '#FFFFFF', base: '#E9F0FF', deep: '#BFCFFB', shade: '#7F96E6' };
    bank(a, g, [[-172, 34], [-154, 30], [-132, 34], [-106, 28], [-74, 30], [-48, 34], [-26, 30], [-8, 34]], 2, BACK);
    bank(a, g, [[176, 38], [160, 42], [142, 40], [126, 36], [110, 31], [70, 31], [54, 36], [38, 40], [20, 42], [4, 38]], 8, BACK);
    bank(a, g, [[180, 26], [167, 35], [150, 42], [131, 46], [112, 44], [95, 40], [78, 43], [60, 47], [42, 44], [25, 39], [10, 33], [0, 26]], 27, PUFF);

    /* The keep is a giant shield. */
    cast(a, 330, 396, 150, 0.32, '#2A2C96');
    const keep = frame(322, 404, 9);
    a.group(`${keep.transform} scale(.925)`, () => {
      extrude(a, shield(), keep.back(90), 'snow', { shade: 0.03, side: { light: '#FFFFFF', base: '#D9E3FC', deep: '#A5B7EE', shade: '#7489D6' } });
      const inner = shield(0.86);
      a.solid(inner, 'blue', {
        shade: 0.05,
        inside: () => {
          a.solid('M0 -320H140V20H0Z', 'purple', { shade: 0, light: [1, 0] });
          a.line('M0 -290V0', '#FFFFFF', 3, 0.35);
        },
      });
      a.solid(star(0, -196, 62, 30, 5, -90, 0.34), 'yellow', { shade: 0.08 });
      a.shine(-17, -218, 10, 5, -42, 0.8);
      zeroWindow(a, -76, -150, 10);
      zeroWindow(a, 76, -150, 10);
      a.shine(-92, -186, 5, 24, 4, 0.4);
    });

    /* The beacon on its tip. */
    glow(a, 332, 82, 50, '#FFE08A', 0.85);
    drum(a, 332, 120, 25, 9, 'purple', { gloss: false });
    drum(a, 332, 112, 15, 8, 'yellow', { gloss: false });
    a.pill(327, 88, 10, 22, 'metal', { gloss: false });
    a.ball(332, 82, 17.5, 17.5, 'yellow');

    /* Walls, towers and the padlock gate. */
    for (const [x, y, w] of [[150, 414, 122], [372, 420, 122]] as const) {
      const fr = frame(x, y, 4);
      a.group(fr.transform, () => extrude(a, toothed(w, 56, 5, 14), fr.back(24), TOWER, { shade: 0.03 }));
    }
    tower(a, 142, 420, 40, 128, 'purple');
    archWindow(a, 138, 382, 18, 32, { rim: 4 });
    tower(a, 506, 424, 40, 128, 'purple');
    archWindow(a, 502, 386, 18, 32, { rim: 4 });

    cast(a, 322, 438, 76, 0.36, '#2A2C96');
    const gate = frame(262, 434, 8);
    a.group(gate.transform, () => {
      extrude(a, stroke('M30 -84V-118C30 -166 90 -166 90 -118V-84', 19), gate.back(18), 'metal', { shade: 0.05, bevel: 4 });
      extrude(a, 'M22 -96H98Q120 -96 120 -74V-12Q120 0 108 0H12Q0 0 0 -12V-74Q0 -96 22 -96Z', gate.back(46), 'yellow', { shade: 0.055, bevel: 5 });
      const hole = 'M60 -76A19 19 0 0 1 70.5 -41L79 0H41L49.5 -41A19 19 0 0 1 60 -76Z';
      a.group('translate(1.5 2)', () => a.line(hole, '#C9620F', 5, 0.6));
      a.flat(hole, a.linear([[0, '#1E2A5A'], [0.55, '#2C3A74'], [1, '#5B7BE8']]));
      a.dot(15, -82, 3.6, 3.6, '#E8861C', 0.8);
      a.dot(105, -82, 3.6, 3.6, '#E8861C', 0.8);
    });
    flagPole(a, 142, 292, 58);
    flagPole(a, 506, 296, 58);
    pennant(a, 507, 239, 44, 22, 'yellow');

    shoreRock(a, 94, 514, 0.86, CORE);
    shoreRock(a, 548, 516, 0.9, 'purple');
  },
  parts: [
    { box: [288, 38, 88, 30], motion: 'puff', draw: (a) => { a.line(ellipse(332, 53, 37, 9), '#FFFFFF', 7.5, 0.95); a.line(ellipse(332, 53, 37, 9), '#FFC93C', 3.4); } },
    { box: [270, 0, 124, 38], motion: 'puff', draw: (a) => { a.line(ellipse(332, 20, 54, 12.5), '#FFFFFF', 7.5, 0.72); a.line(ellipse(332, 20, 54, 12.5), '#FFD25E', 3.4, 0.9); } },
    { box: [138, 230, 56, 34], motion: 'sway', pivot: [142, 246], draw: (a) => pennant(a, 143, 235, 44, 22, 'yellow') },
  ],
};
