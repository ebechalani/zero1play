import { ellipse, mix, polygon, roundRect, type Art, type Paint, type Ramp } from '../kit.ts';
import { islandBase, shoreRock } from './base.ts';
import { glyph, zeroWindow, type GlyphName, type IslandDrawing } from './details.ts';
import { drum, drumPath, extrude, frame, onGround, rampFor, slab, stroke, tile, TILT } from './diorama.ts';

const FLOOR: Ramp = { light: '#FFFFFF', base: '#D9E2F7', deep: '#AEBBE2', shade: '#7785BB' };
const HULL: Ramp = { light: '#B9C5EA', base: '#8291C6', deep: '#5B69A6', shade: '#39457F' };
const WALL: Ramp = { light: '#FFFFFF', base: '#E6EDFD', deep: '#B4C2EA', shade: '#7F8FC8' };
const STEEL: Ramp = { light: '#DCE5FB', base: '#A5B4DE', deep: '#7080B8', shade: '#465390' };

/** A toothed wheel. Shaded only from the middle outwards, so that it can turn. */
export function gear(a: Art, cx: number, cy: number, r: number, teeth: number, paint: Paint): void {
  const p = rampFor(paint);
  const corners: [number, number][] = [];
  for (let i = 0; i < teeth; i++) {
    for (const [at, k] of [[-0.3, 0.79], [-0.19, 1], [0.19, 1], [0.3, 0.79]] as const) {
      const t = ((i + at) / teeth) * Math.PI * 2;
      corners.push([cx + Math.cos(t) * r * k, cy + Math.sin(t) * r * k]);
    }
  }
  const d = polygon(corners, 0.32);
  a.flat(d, p.deep);
  a.group(`translate(${cx} ${cy}) scale(.93) translate(${-cx} ${-cy})`, () => a.flat(d, a.radial([[0, p.light], [0.55, p.base], [1, mix(p.base, p.deep, 0.35)]])));
  a.dot(cx, cy, r * 0.6, r * 0.6, p.deep, 0.75);
  a.dot(cx, cy, r * 0.54, r * 0.54, a.radial([[0, p.base], [1, mix(p.base, p.light, 0.45)]]));
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 2 + Math.PI / 4;
    a.dot(cx + Math.cos(t) * r * 0.36, cy + Math.sin(t) * r * 0.36, r * 0.1, r * 0.1, p.shade, 0.6);
  }
  a.dot(cx, cy, r * 0.2, r * 0.2, '#FFFFFF');
  a.dot(cx, cy, r * 0.1, r * 0.1, p.deep);
}

/** A parcel with a digit on it. */
function parcel(a: Art, x: number, y: number, size: number, paint: Paint, digit: GlyphName) {
  const fr = frame(x, y, 8);
  a.group(fr.transform, () => {
    extrude(a, roundRect(0, -size, size, size, size * 0.16), fr.back(size * 0.9), paint, { bevel: 2.6, shade: 0.06 });
    a.flat(glyph(digit, size * 0.5 - size * 0.24, -size * 0.18, size * 0.64, 0.24), '#FFFFFF');
  });
}

/** One segment of the robot arm between two joints. */
function limb(a: Art, x0: number, y0: number, x1: number, y1: number, w: number, paint: Paint) {
  a.tube(`M${x0} ${y0}L${x1} ${y1}`, w, paint, { gloss: false });
  const [dx, dy] = [(x1 - x0) * 0.24, (y1 - y0) * 0.24];
  a.line(`M${x0 + dx - w * 0.2} ${y0 + dy - w * 0.16}L${x1 - dx - w * 0.2} ${y1 - dy - w * 0.16}`, '#FFFFFF', w * 0.16, 0.6);
}

function joint(a: Art, x: number, y: number, r: number) {
  a.ball(x, y, r, r, STEEL, { shade: 0.12 });
  a.ball(x, y, r * 0.45, r * 0.45, 'orange', { gloss: false });
}

export const roboticsFactory: IslandDrawing = {
  draw(a) {
    const g = islandBase(a, {
      top: FLOOR,
      side: HULL,
      lip: 'orange',
      seed: 0.4,
      wobble: 0.004,
      drip: [17, 17],
      scallops: 6,
      strata: false,
      shadows: [[232, 410, 142, 0.34], [520, 400, 56, 0.32]],
      onSide: (_, ground) => {
        for (let t = 172; t > 6; t -= 18) {
          const [x, y] = ground.rim(t - 1, 0.985, 45);
          const k = Math.max(0.35, Math.sin((t * Math.PI) / 180));
          a.dot(x, y, 11 * k, 9, '#39457F', 0.75);
          a.dot(x, y, 7.6 * k, 6, a.radial([[0, '#EFFFFC'], [0.5, '#7DE8DA'], [1, '#14B8A6']]));
        }
      },
      onTop: () => {
        for (let x = -240; x <= 240; x += 80) a.line(`M${320 + x} 300L${320 + x * 1.0 - 20} 500`, '#8593C4', 2.2, 0.28);
        for (const y of [330, 362, 398, 438, 474]) a.line(`M40 ${y}H600`, '#8593C4', 2.2, 0.28);
      },
    });
    for (let t = 170; t >= 10; t -= 10) {
      const [x, y] = g.rim(t, 0.997, 9);
      a.dot(x, y, 3.2 * Math.max(0.5, Math.sin((t * Math.PI) / 180)), 3, '#FFE3C4');
    }

    /* Chimney behind the hall. */
    drum(a, 162, 356, 25, 226, 'snow', {
      top: 21,
      lid: null,
      inside: () => {
        for (const [from, to] of [[-226, -196], [-166, -136]] as const) a.solid(`M120 ${356 + from}Q162 ${356 + from + 18} 204 ${356 + from}V${356 + to}Q162 ${356 + to + 18} 120 ${356 + to}Z`, 'orange', { shade: 0.14, light: [-1, 0] });
      },
    });
    a.solid(drumPath(162, 134, 27, 13), STEEL, { shade: 0.16, light: [-1, -0.2] });
    a.flat(ellipse(162, 121, 27, 27 * TILT), '#DCE5FB');
    a.flat(ellipse(162, 121.5, 19, 19 * TILT), '#39457F');

    /* The friendly hall: two round windows, a wide door and a saw-tooth roof. */
    const hall = frame(104, 410, 11);
    a.group(hall.transform, () => {
      extrude(a, roundRect(0, -124, 222, 124, 12), hall.back(120), WALL, { shade: 0.035 });
      for (let i = 0; i < 3; i++) {
        extrude(a, polygon([[i * 74, -114], [i * 74, -176], [(i + 1) * 74 + 2, -120], [(i + 1) * 74 + 2, -114]], 0.12), hall.back(122), 'orange', { shade: 0.05, bevel: 3 });
        zeroWindow(a, i * 74 + 23, -136, 9, { light: false, frame: 'cream', rim: 3.4 });
      }
      a.flat(roundRect(0, -16, 222, 16, 6), '#8593C4', 0.35);
      /* The gate is a big laughing mouth. The rolled-up shutter makes its teeth. */
      const mouth = 'M25 -61Q77 -46 129 -61C136 -61 138 -55 136 -47C130 -16 109 -2 77 -2C45 -2 24 -16 18 -47C16 -55 18 -61 25 -61Z';
      a.group('translate(77 -31) scale(1.14 1.23) translate(-77 31)', () => a.solid(mouth, 'orange', { shade: 0.07 }));
      a.flat(mouth, a.linear([[0, '#1E2A5A'], [0.5, '#39457F'], [1, '#FFB648']]));
      a.clip(mouth, () => {
        a.group('translate(0 4)', () => a.flat('M0 -80H154V-48Q77 -33 0 -48Z', '#141C42', 0.4));
        a.flat('M0 -80H154V-49Q77 -34 0 -49Z', a.linear([[0, '#FFFFFF'], [1, '#DCE5FB']]));
      });
      a.cheeks(77, -80, 122, 9, 0.45);
      for (const x of [48, 106]) {
        a.solid(ellipse(x, -97, 18, 18), STEEL, { shade: 0.1 });
        a.dot(x, -97, 14.5, 14.5, a.radial([[0, '#FFFFFF'], [0.75, '#F3FFFD'], [1, '#CDF5EF']], 0.4, 0.35, 0.7));
      }
      a.eyes(79, -95, 58, 8.8);
      a.dot(187, -76, 28, 28, '#7080B8', 0.4);
    });

    /* The robot arm lifts a Zero off the belt. */
    drum(a, 520, 398, 41, 22, STEEL);
    drum(a, 520, 378, 27, 22, 'orange');
    limb(a, 520, 350, 546, 236, 29, 'orange');
    limb(a, 546, 236, 432, 196, 24, 'orange');
    joint(a, 520, 350, 21);
    joint(a, 546, 236, 19);
    a.tube('M432 196V236', 13, STEEL, { gloss: false });
    joint(a, 432, 196, 15);
    a.solid(stroke(['M432 240H410Q401 242 401 254V274', 'M432 240H454Q463 242 463 254V274'], 11), STEEL, { shade: 0.05 });
    extrude(a, stroke('M432 254C464 254 464 324 432 324C400 324 400 254 432 254Z', 16), [6, -4], 'yellow', { shade: 0.05, bevel: 3 });

    /* The conveyor belt rolls out of the door. */
    const [x0, y0, x1, y1] = [226, 420, 426, 466];
    const turn = (Math.atan2((y1 - y0) / TILT, x1 - x0) * 180) / Math.PI;
    const length = Math.hypot(x1 - x0, (y1 - y0) / TILT);
    const belt = tile((x0 + x1) / 2, (y0 + y1) / 2, length, 66, turn, 0.16);
    const high = 22;
    a.flat(tile((x0 + x1) / 2 + 8, (y0 + y1) / 2 + 5, length + 8, 74, turn, 0.2), '#1E2A5A', 0.22);
    slab(a, belt, high, STEEL, { top: { light: '#7183C6', base: '#4E5C9E', deep: '#39457F', shade: '#1E2A5A' } });
    const along = (t: number, side: number): [number, number] => {
      const [[x, y]] = onGround([[length * (t - 0.5), side]], (x0 + x1) / 2, (y0 + y1) / 2, turn);
      return [x, y];
    };
    for (let i = 0; i < 9; i++) {
      const [mx, my] = along(0.1 + i * 0.1, 0);
      const [lx, ly] = along(0.07 + i * 0.1, 24);
      const [rx, ry] = along(0.07 + i * 0.1, -24);
      a.line(`M${lx} ${ly - high}L${mx} ${my - high}L${rx} ${ry - high}`, '#8FA2DA', 3, 0.5);
    }
    for (let i = 0; i < 6; i++) {
      const [x, y] = along(0.2 + i * 0.145, 33);
      a.ball(x, y - high * 0.46, 8, 8.4, i % 2 ? 'turquoise' : 'orange', { shade: 0.12 });
    }
    const [p1x, p1y] = along(0.5, 6);
    const [p2x, p2y] = along(0.86, 6);
    parcel(a, p1x - 18, p1y - high + 3, 40, 'turquoise', '1');
    parcel(a, p2x - 18, p2y - high + 3, 40, 'orange', '0');

    shoreRock(a, 88, 508, 0.82, HULL);
    shoreRock(a, 552, 512, 0.86, HULL);
  },
  parts: [
    { box: [253, 310, 62, 62], motion: 'spin', draw: (a) => gear(a, 284, 341, 30, 9, 'turquoise') },
    { box: [122, 66, 78, 52], motion: 'puff', draw: (a) => a.ring(161, 92, 31, 20, 13, 'snow') },
    { box: [140, 12, 96, 60], motion: 'puff', draw: (a) => a.group('', () => a.ring(188, 42, 40, 25, 14, 'snow'), 0.75) },
  ],
};
