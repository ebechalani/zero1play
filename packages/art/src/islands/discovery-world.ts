import { blob, ellipse, mix, type Art, type Ramp } from '../kit.ts';
import { flower, grass } from '../scenery.ts';
import { islandBase, shoreRock } from './base.ts';
import { glow, shrub, type IslandDrawing } from './details.ts';
import { cone, drum, drumPath, onGround, poly, TILT, type Pt } from './diorama.ts';

const DUNE: Ramp = { light: '#FFF4D8', base: '#FFDD9E', deep: '#F4B768', shade: '#C98A4B' };
const CLAY: Ramp = { light: '#FFD0A1', base: '#F89B52', deep: '#D96E2C', shade: '#9E4420' };
const EARTH: Ramp = { light: '#C6EE88', base: '#6CCB5F', deep: '#34A35C', shade: '#1B7256' };
const OCEAN: Ramp = { light: '#BFEAFF', base: '#4DB4F5', deep: '#1F7FDB', shade: '#1B4FA8' };
const BRASS: Ramp = { light: '#FFE9A8', base: '#FFC23D', deep: '#E8861C', shade: '#A9540F' };

/** A step pyramid made of big blocks, standing on the ground around (cx, y). */
function pyramid(a: Art, cx: number, y: number, size: number, height: number) {
  const base: Pt[] = onGround([[-size / 2, -size / 2], [size / 2, -size / 2], [size / 2, size / 2], [-size / 2, size / 2]], cx, y, 32);
  const [, right, front, left] = base;
  const top: Pt = [cx, y - height];
  a.flat(poly([left, front, right, [cx, y - 4]]), '#A9683F', 0.25);
  const face = (one: Pt, two: Pt, r: Ramp, dark: boolean) => {
    const d = poly([top, two, one]);
    a.flat(d, a.linear(dark ? [[0, mix(r.base, r.deep, 0.75)], [1, mix(r.deep, r.shade, 0.35)]] : [[0, r.light], [0.6, mix(r.light, r.base, 0.7)], [1, r.base]], 90));
    a.clip(d, () => {
      for (let i = 1; i < 5; i++) {
        const t = i / 5;
        const p = (q: Pt): Pt => [top[0] + (q[0] - top[0]) * t, top[1] + (q[1] - top[1]) * t];
        const [p1, p2] = [p(one), p(two)];
        a.line(`M${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}`, dark ? r.shade : r.deep, 2.4, dark ? 0.35 : 0.5);
      }
    });
  };
  face(left, front, { light: '#FFF3CC', base: '#FFD27A', deep: '#EDA544', shade: '#B9752F' }, false);
  face(front, right, { light: '#FFE0A0', base: '#F5B55B', deep: '#DB8A35', shade: '#A9601F' }, true);
  a.line(`M${top[0]} ${top[1]}L${front[0]} ${front[1]}`, '#FFF8E2', 2.6, 0.8);
}

/** A cedar: flat green clouds on a strong trunk. */
function cedar(a: Art, x: number, y: number, s: number) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.solid('M-17 4C-9 -10 -10 -60 -7 -150H7C10 -60 9 -10 17 4Q0 12 -17 4Z', 'bark', { shade: 0.2 });
    a.tube('M-4 -58Q-26 -66 -40 -82M4 -72Q26 -80 42 -96', 8, 'bark', { gloss: false });
    const tier = (cx: number, cy: number, w: number, h: number) => a.solid(blob([[cx - w, cy], [cx - w * 0.82, cy - h * 0.62], [cx - w * 0.36, cy - h * 0.82], [cx, cy - h], [cx + w * 0.4, cy - h * 0.84], [cx + w * 0.84, cy - h * 0.56], [cx + w, cy + 1], [cx + w * 0.5, cy + h * 0.2], [cx, cy + h * 0.1], [cx - w * 0.5, cy + h * 0.2]], 0.95), 'forest', { shade: 0.13 });
    tier(-26, -76, 54, 26);
    tier(30, -92, 56, 26);
    tier(-10, -118, 58, 27);
    tier(12, -146, 42, 24);
    tier(0, -170, 24, 20);
    a.shine(-40, -92, 9, 3.4, -14, 0.45);
    a.shine(-34, -135, 9, 3.4, -14, 0.45);
    a.shine(-8, -182, 6, 2.8, -14, 0.5);
  });
}

function lighthouse(a: Art, x: number, y: number, s: number) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.solid(drumPath(0, 0, 30, 132, 20), 'snow', {
      light: [-1, -0.12],
      shade: 0.14,
      inside: () => {
        for (const [from, to] of [[-22, -52], [-84, -112]] as const) a.solid(`M-40 ${from}Q0 ${from + 18} 40 ${from}V${to}Q0 ${to + 16} -40 ${to}Z`, 'coral', { shade: 0.16, light: [-1, 0] });
      },
    });
    a.solid(drumPath(0, -130, 27, 7), 'metal', { shade: 0.14 });
    a.flat(ellipse(0, -137, 27, 27 * TILT), '#E3EAFB');
    a.solid(drumPath(0, -137, 15, 26), { light: '#FFF6C4', base: '#FFDD72', deep: '#FFB648', shade: '#F08C1A' }, { shade: 0.1 });
    a.line('M-5 -134V-160M6 -134V-160', '#8593C4', 2.6, 0.8);
    cone(a, 0, -162, 21, 26, 'coral', { flare: 0.05 });
    a.ball(0, -190, 4, 4, 'yellow', { gloss: false });
    a.solid('M-8 8V-10A8 8 0 0 1 8 -10V8Q0 11 -8 8Z', 'bark', { shade: 0.1 });
  });
}

export const discoveryWorld: IslandDrawing = {
  draw(a) {
    islandBase(a, {
      top: DUNE,
      side: CLAY,
      seed: 8.3,
      drip: [12, 27],
      scallops: 11,
      shadowColor: '#8E5A34',
      shadows: [[540, 396, 44, 0.32], [318, 414, 118, 0.34], [142, 428, 74, 0.28], [456, 456, 56, 0.3]],
      onTop: () => {
        a.flat(blob([[372, 380], [450, 352], [560, 350], [620, 400], [560, 470], [470, 486], [400, 452]], 1), a.linear([[0, EARTH.light], [0.6, EARTH.base], [1, EARTH.deep]], 60));
      },
    });

    lighthouse(a, 540, 396, 1.08);

    /* The globe on its stand. */
    const [cx, cy, r] = [318, 196, 132];
    drum(a, cx, 412, 86, 20, 'bark', { lid: { light: '#E8B684', base: '#C98A55', deep: '#A8693F', shade: '#7F4A33' } });
    drum(a, cx, 394, 46, 14, BRASS);
    a.pill(cx - 10, 330, 20, 66, BRASS, { gloss: false });
    a.ball(cx, 352, 17, 14, BRASS);
    a.group(`rotate(22 ${cx} ${cy})`, () => {
      const m = r + 13;
      a.tube(`M${cx} ${cy - m}A${m} ${m} 0 0 1 ${cx} ${cy + m}`, 15, BRASS);
      a.pill(cx - 5, cy - m - 14, 10, 30, BRASS, { gloss: false });
      a.pill(cx - 5, cy + m - 14, 10, 26, BRASS, { gloss: false });
    });
    a.ball(cx, cy, r, r, OCEAN, {
      gloss: false,
      shade: 0.075,
      inside: () => {
        a.group(`rotate(22 ${cx} ${cy})`, () => {
          for (const at of [-0.62, 0, 0.62]) a.line(`M${cx - r} ${cy + r * at}Q${cx} ${cy + r * at + 34} ${cx + r} ${cy + r * at}`, '#FFFFFF', 2.6, 0.3);
          for (const w of [0.55, 0]) a.line(`M${cx} ${cy - r}A${r * w || 0.1} ${r} 0 0 0 ${cx} ${cy + r}M${cx} ${cy - r}A${r * w || 0.1} ${r} 0 0 1 ${cx} ${cy + r}`, '#FFFFFF', 2.6, 0.3);
        });
        const land = (d: string) => {
          a.group('translate(2.5 4)', () => a.flat(d, '#1B4FA8', 0.35));
          a.solid(d, EARTH, { shade: 0.06 });
        };
        /* Europe and Asia, Africa, a corner of South America. */
        land('M296 116C304 104 318 108 326 98C340 84 366 80 390 88C416 98 440 124 452 152C446 168 430 160 424 172C420 188 408 186 402 174C394 164 384 168 382 180C376 190 366 180 364 170C356 160 344 162 336 156C326 160 318 150 308 152C296 152 288 144 296 138C304 132 290 126 296 116Z');
        land('M284 172C296 160 318 164 334 170C350 172 360 182 366 196C374 206 390 204 388 214C380 232 366 238 364 256C364 276 348 298 334 300C322 298 318 280 316 264C314 248 302 240 288 238C270 236 262 222 266 206C268 190 274 182 284 172Z');
        land('M190 208C204 204 220 214 230 226C238 238 230 250 224 262C218 278 212 292 204 290C196 280 188 250 184 236Z');
        a.ball(398, 262, 9, 6, EARTH, { gloss: false });
      },
    });
    a.shine(cx - 62, cy - 78, 30, 14, -40, 0.72);
    a.shine(cx - 92, cy - 38, 8, 5, -52, 0.6);

    /* Small landmarks. */
    pyramid(a, 120, 390, 60, 62);
    pyramid(a, 168, 430, 96, 106);
    cedar(a, 456, 456, 0.84);
    shrub(a, 520, 440, 0.44, 'leaf', 'orange');
    flower(a, 400, 472, 0.44, { paint: 'orange' });
    flower(a, 494, 468, 0.4, { paint: 'snow' });
    grass(a, 424, 470, 0.4);
    shoreRock(a, 96, 512, 0.86, CLAY);
    shoreRock(a, 544, 516, 0.92, CLAY);
    shoreRock(a, 512, 532, 0.5, CLAY);
  },
  parts: [
    {
      box: [56, 74, 112, 154],
      motion: 'float',
      draw: (a) => {
        a.line('M88 162L100 196M136 162L124 196M112 168V196', '#8E5A34', 2.6);
        a.solid('M58 126C58 94 84 76 112 76C140 76 166 94 166 126C166 150 142 164 136 176H88C82 164 58 150 58 126Z', 'orange', {
          shade: 0.09,
          inside: () => {
            a.solid('M112 74C94 88 88 106 88 128C88 150 96 166 100 180H124C128 166 136 150 136 128C136 106 130 88 112 74Z', 'cream', { shade: 0.05 });
            a.solid('M112 74C104 88 102 106 102 128C102 150 106 166 108 180H116C118 166 122 150 122 128C122 106 120 88 112 74Z', 'turquoise', { shade: 0.05 });
          },
        });
        a.shine(78, 108, 6, 14, 26, 0.75);
        a.solid('M97 194H127L123 219Q112 225 101 219Z', 'wood', { shade: 0.12, inside: () => a.line('M96 204H128M97 212H127', '#C98A4B', 2.4, 0.7) });
        a.pill(94, 190, 36, 8, 'bark', { gloss: false });
      },
    },
    { box: [500, 194, 80, 80], motion: 'blink', draw: (a) => glow(a, 540, 234, 39, '#FFF0A0', 1) },
  ],
};
