import { ellipse, polygon, roundRect, type Art, type Paint, type Ramp } from '../kit.ts';
import { flower, roundTree } from '../scenery.ts';
import { islandBase, shoreRock } from './base.ts';
import { archDoor, glow, shrub, zeroWindow, type IslandDrawing } from './details.ts';
import { extrude, frame, ribbon, tile, type Pt } from './diorama.ts';

const PAVING: Ramp = { light: '#FFFFFF', base: '#E4F1FD', deep: '#BBD8F4', shade: '#7FA9DB' };
const QUAY: Ramp = { light: '#FFF3DC', base: '#F6D3A2', deep: '#DDA370', shade: '#A8693F' };
const SKY: Ramp = { light: '#D2EDFF', base: '#74BFF8', deep: '#3F8FE0', shade: '#2563B5' };
const WHITE: Ramp = { light: '#FFFFFF', base: '#F7FAFF', deep: '#CFDDF6', shade: '#9FB4E6' };
const ROAD: Ramp = { light: '#8C9BD2', base: '#6B7ABB', deep: '#4E5C9E', shade: '#37427A' };

const HEART = 'M0 13C-20 0 -21 -17 -9 -18C-4 -18 -1 -15 0 -11C1 -15 4 -18 9 -18C21 -17 20 0 0 13Z';

/** A rounded house: a box with half a cylinder on top. `rows` are its windows, as Zeros (0) and Ones (1). */
function roundHouse(a: Art, x: number, y: number, w: number, wall: number, depth: number, paint: Paint, roof: Paint, o: { rows?: number[][]; gable?: (a: Art, cx: number, y: number) => void; door?: Paint } = {}) {
  const fr = frame(x, y, 12);
  a.group(fr.transform, () => {
    extrude(a, roundRect(0, -wall, w, wall, 5), fr.back(depth), paint, { shade: 0.04 });
    const r = w / 2 + 6;
    extrude(a, `M-6 ${-wall + 1}A${r} ${r} 0 0 1 ${w + 6} ${-wall + 1}Q${w + 4} ${-wall + 7} ${w - 2} ${-wall + 7}H2Q-4 ${-wall + 7} -6 ${-wall + 1}Z`, fr.back(depth + 6), roof, { bevel: 4, shade: 0.05 });
    a.solid(`M4 ${-wall + 8}V${-wall}A${w / 2 - 4} ${w / 2 - 4} 0 0 1 ${w - 4} ${-wall}V${-wall + 8}Z`, paint, { shade: 0 });
    o.gable?.(a, w / 2, -wall - w * 0.16);
    o.rows?.forEach((row, i) => row.forEach((kind, k) => {
      const cx = (w * (k + 0.5)) / row.length + (k - (row.length - 1) / 2) * -4;
      const cy = -wall + 26 + i * 36;
      if (kind === 0) zeroWindow(a, cx, cy, 9, { rim: 3.4 });
      else if (kind === 1) {
        a.solid(roundRect(cx - 9.4, cy - 14, 18.8, 28, 9.4), 'cream', { shade: 0.08 });
        a.flat(roundRect(cx - 6, cy - 10.6, 12, 21.2, 6), a.linear([[0, '#FFF6C4'], [0.55, '#FFDD72'], [1, '#FFB648']]));
        a.shine(cx - 2.4, cy - 5, 1.8, 3.4, 0, 0.85);
      }
    }));
    if (o.door) archDoor(a, w / 2, 0, 30, 42, o.door, { peek: false });
  });
}

function trafficLight(a: Art, x: number, y: number) {
  a.shadow(x + 6, y, 24, 7, 0.32);
  a.pill(x - 9, y - 7, 18, 10, 'ink', { r: 5, gloss: false });
  a.pill(x - 4, y - 66, 8, 64, 'ink', { gloss: false });
  a.solid(roundRect(x - 19, y - 148, 38, 88, 17), 'ink', { shade: 0.09 });
  for (const [cy, color, deep] of [[-128, '#FF6B6B', '#A92B55'], [-104, '#FFD54A', '#C9620F'], [-80, '#5CE07A', '#1B7256']] as const) {
    a.dot(x, y + cy, 11.4, 11.4, '#141C42');
    a.dot(x, y + cy, 9.6, 9.6, a.radial([[0, '#FFFFFF'], [0.32, color], [1, deep]], 0.36, 0.3, 0.95));
    a.line(`M${x - 12} ${y + cy - 1}A12 12 0 0 1 ${x + 12} ${y + cy - 1}`, '#5A6BB0', 3.6);
  }
  a.shine(x - 13, y - 122, 2.2, 13, 0, 0.45);
}

/** A little bus that drives to the right. Its wheels stand on (x, y). */
function bus(a: Art, x: number, y: number, s: number) {
  a.shadow(x + 52 * s, y + 1, 64 * s, 14 * s, 0.34);
  const fr = frame(x, y, 8);
  a.group(`${fr.transform} scale(${s})`, () => {
    for (const wx of [24, 72]) a.dot(wx + 8, -7, 10, 10, '#1E2A5A');
    extrude(a, roundRect(0, -54, 98, 46, 14), fr.back(44), 'yellow', { shade: 0.07, bevel: 3 });
    for (const [wx, w] of [[8, 20], [32, 20], [56, 16]] as const) a.solid(roundRect(wx, -47, w, 17, 6), { light: '#F2FCFF', base: '#A9E0FF', deep: '#5DB6F2', shade: '#2563B5' }, { shade: 0.06 });
    a.solid('M77 -47H84Q93 -47 94 -36V-30H80Q77 -30 77 -33Z', { light: '#F2FCFF', base: '#A9E0FF', deep: '#5DB6F2', shade: '#2563B5' }, { shade: 0.06 });
    a.flat('M0 -24H98V-19H0Z', '#FF6B6B');
    a.ball(94, -15, 3.4, 3.4, 'cream', { gloss: false });
    for (const wx of [24, 72]) {
      a.ball(wx, -7, 11.5, 11.5, 'ink', { gloss: false });
      a.ball(wx, -7, 5, 5, 'snow', { gloss: false });
    }
  });
}

export const lifeCity: IslandDrawing = {
  draw(a) {
    const road: Pt[] = [[20, 404], [140, 452], [320, 468], [500, 452], [620, 404]];
    islandBase(a, {
      top: PAVING,
      side: QUAY,
      lip: PAVING,
      seed: 9.4,
      drip: [12, 14],
      scallops: 9,
      strata: false,
      shadows: [[82, 386, 42], [560, 392, 42], [180, 372, 74], [330, 380, 92], [198, 424, 66, 0.3], [452, 430, 86, 0.32]],
      onSide: (_, g) => {
        /* A quay of rounded stones. */
        for (const [row, down] of [[0, 27], [1, 46]] as const) {
          for (let t = 184 + row * 6; t > -6; t -= 12.5) {
            const [x0, y0] = g.rim(t - 1, 0.99 - row * 0.012, down);
            const [x1, y1] = g.rim(t - 11.4, 0.99 - row * 0.012, down);
            const w = x1 - x0;
            if (w < 5) continue;
            a.flat(polygon([[x0, y0 - 7], [x1, y1 - 7], [x1, y1 + 8], [x0, y0 + 8]], 0.4), row ? QUAY.deep : QUAY.shade, 0.2);
            a.flat(polygon([[x0, y0 - 8], [x1, y1 - 8], [x1, y1 + 5.5], [x0, y0 + 5.5]], 0.4), QUAY.light, 0.42);
          }
        }
      },
      onTop: () => {
        a.flat(ellipse(320, 372, 236, 62), a.linear([[0, '#C6EE88'], [0.6, '#7BD068'], [1, '#4DB868']], 60));
        a.flat(ribbon([[322, 380], [326, 420], [320, 450]], [54, 58, 66]), '#EAF4FD');
        a.flat(ribbon(road, 98), '#FFFFFF', 0.95);
        a.flat(ribbon(road, 88), a.linear([[0, ROAD.light], [0.5, ROAD.base], [1, ROAD.deep]], 20));
        for (const t of [[92, 435], [140, 452], [250, 466], [420, 464], [470, 458], [516, 448], [560, 431]] as const) a.flat(tile(t[0], t[1], 26, 7, (320 - t[0]) * 0.12, 0.4), '#FFE08A', 0.95);
        for (let i = 0; i < 5; i++) a.flat(tile(320, 455.6 + i * 6.3, 58, 9, 0, 0.3), '#FFFFFF');
      },
    });

    /* The skyline. */
    roundTree(a, 82, 386, 0.62, { ground: false });
    roundHouse(a, 122, 380, 82, 172, 62, SKY, 'coral', { rows: [[1, 1], [0, 0], [1, 1]], gable: (b, cx, y) => zeroWindow(b, cx, y, 10, { rim: 3.6 }) });
    roundHouse(a, 428, 372, 78, 150, 60, 'coral', 'cream', { rows: [[0, 0], [1, 1], [0, 0]], gable: (b, cx, y) => zeroWindow(b, cx, y, 9, { rim: 3.4 }) });
    roundHouse(a, 266, 384, 108, 226, 66, SKY, 'yellow', {
      rows: [[], [1, 0, 1], [0, 1, 0], [1, 0, 1]],
      door: 'coral',
      gable: (b, cx, y) => {
        /* The town clock. */
        b.solid(ellipse(cx, y + 14, 31, 31), 'yellow', { shade: 0.07 });
        b.dot(cx, y + 14, 24, 24, b.radial([[0, '#FFFFFF'], [1, '#E9F2FF']]));
        for (let i = 0; i < 4; i++) b.dot(cx + Math.cos((i * Math.PI) / 2) * 18.5, y + 14 + Math.sin((i * Math.PI) / 2) * 18.5, 2.2, 2.2, '#8593C4');
        b.line(`M${cx} ${y + 14}V${y + 1}M${cx} ${y + 14}L${cx + 9} ${y + 19}`, '#1E2A5A', 3.8);
      },
    });

    /* A small home and the clinic. */
    const home = frame(152, 420, 13);
    a.group(home.transform, () => {
      extrude(a, polygon([[0, 0], [0, -46], [41, -82], [82, -46], [82, 0]], 0.08), home.back(70), 'cream', { shade: 0.04 });
      extrude(a, polygon([[-11, -40], [41, -94], [93, -40], [86, -31], [41, -76], [-4, -31]], 0.2), home.back(78), 'coral', { shade: 0.05, bevel: 3 });
      archDoor(a, 56, 0, 24, 36, 'turquoise', { peek: false });
      zeroWindow(a, 24, -24, 9, { frame: 'yellow', rim: 3.4 });
      zeroWindow(a, 41, -56, 6, { frame: 'yellow', rim: 2.8 });
    });

    const clinic = frame(388, 426, 12);
    a.group(clinic.transform, () => {
      extrude(a, roundRect(0, -78, 124, 78, 14), clinic.back(78), WHITE, { shade: 0.05, bevel: 4 });
      a.flat('M0 -62H124V-53H0Z', '#FF6B6B');
      a.solid(roundRect(43, -42, 38, 42, 8), 'coral', { shade: 0.06 });
      a.flat(roundRect(47, -38, 30, 38, 5), a.linear([[0, '#EAFBFF'], [0.5, '#A9E3FF'], [1, '#5DB6F2']]));
      a.line('M62 -38V0', '#FFFFFF', 3);
      zeroWindow(a, 22, -26, 10, { frame: SKY, rim: 3.6 });
      zeroWindow(a, 102, -26, 10, { frame: SKY, rim: 3.6 });
      a.pill(58, -98, 8, 24, 'metal', { gloss: false });
      extrude(a, ellipse(62, -118, 31, 31), clinic.back(18), WHITE, { shade: 0.06 });
      a.group('translate(62 -115) scale(1.12)', () => a.solid(HEART, 'coral', { shade: 0.1 }));
      a.shine(51, -128, 5, 3, -36, 0.75);
    });

    shrub(a, 262, 426, 0.42, 'leaf');
    roundTree(a, 560, 392, 0.62, { ground: false });
    /* The bus waits: somebody may want to cross. */
    bus(a, 156, 458, 0.78);
    trafficLight(a, 372, 482);
    flower(a, 118, 420, 0.42, { paint: 'yellow', center: 'orange' });
    flower(a, 134, 426, 0.36, { paint: 'coral' });
    flower(a, 524, 430, 0.4, { paint: 'yellow', center: 'orange' });
    shoreRock(a, 98, 512, 0.8, QUAY);
    shoreRock(a, 548, 514, 0.8, QUAY);
  },
  parts: [
    { box: [350, 380, 44, 44], motion: 'blink', draw: (a) => glow(a, 372, 402, 22, '#7CF29A', 1) },
  ],
};
