import { ellipse, type Art, type Paint, type Ramp } from '../kit.ts';
import { flower, grass, mushroom } from '../scenery.ts';
import { islandBase, shoreRock } from './base.ts';
import { archDoor, glyph, NOON_DOT, shrub, zeroWindow, type GlyphName, type IslandDrawing } from './details.ts';
import { drum, extrude, floor, frame, ribbon, stroke } from './diorama.ts';

const SOIL: Ramp = { light: '#E8B684', base: '#C08453', deep: '#955B3B', shade: '#633A2E' };
const LAWN: Ramp = { light: '#C6EE88', base: '#79CF60', deep: '#3DAA5C', shade: '#1B7256' };
const TURF: Ramp = { light: '#8FDB74', base: '#47B458', deep: '#248E59', shade: '#17664F' };
const PLANK: Ramp = { light: '#FFE3B4', base: '#E9B06C', deep: '#BC7B45', shade: '#84502F' };

/** A lollipop tree: a One, a Zero with a swirl, and letters that grow on it. */
function letterTree(a: Art, x: number, y: number, s: number, crown: Paint, swirl: string, letters: [name: GlyphName, x: number, y: number, h: number, paint: Paint][]) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.pill(-11, -112, 22, 114, 'bark', { r: 9, gloss: false });
    a.ball(0, -158, 72, 70, crown, {
      gloss: false,
      shade: 0.08,
      inside: () => a.line('M0 -158C8 -168 22 -160 18 -146C12 -128 -18 -130 -24 -152C-30 -182 4 -198 28 -186C58 -170 56 -128 28 -112C-6 -94 -48 -112 -54 -148', swirl, 9, 0.36),
    });
    a.shine(-34, -198, 17, 8, -36, 0.55);
    for (const [name, lx, ly, h, paint] of letters) {
      const arabic = name === 'ain' || name === 'noon';
      a.group(`translate(${lx - (h / 138) * 50} ${ly})`, () => {
        extrude(a, glyph(name, 0, 0, h, arabic ? 0.2 : 0.25), [3.5, -4.5], paint, { shade: 0.05 });
        if (name === 'noon') extrude(a, ellipse(NOON_DOT.x * h, NOON_DOT.y * h, NOON_DOT.r * h, NOON_DOT.r * h), [2.5, -3.5], paint, { shade: 0.08 });
      });
    }
  });
}

/** A letter on a string, for the wind to play with. */
function hangingLetter(a: Art, name: GlyphName, x: number, top: number, bottom: number, paint: Paint) {
  a.line(`M${x} ${top}V${bottom - 40}`, '#FFE9C2', 3);
  a.ball(x, top, 5, 5, 'wood', { gloss: false });
  a.group(`translate(${x - 17} ${bottom})`, () => extrude(a, glyph(name, 0, 0, 46, 0.27), [4, -5], paint, { shade: 0.05, bevel: 2 }));
}

export const letterForest: IslandDrawing = {
  draw(a) {
    islandBase(a, {
      top: LAWN,
      side: SOIL,
      lip: TURF,
      seed: 3.4,
      drip: [16, 36],
      scallops: 13,
      shadowColor: '#0B4A3A',
      shadows: [[106, 410, 58, 0.28], [534, 402, 54, 0.28], [318, 412, 118, 0.36], [200, 450, 74, 0.3], [200, 474, 20, 0.34]],
      onTop: () => floor(a, ribbon([[330, 412], [352, 436], [336, 460], [352, 498]], [44, 52, 62, 82]), { light: '#FFF0C8', base: '#F5D392', deep: '#DDA95F', shade: '#8E5A34' }),
    });

    /* The great tree behind everything. */
    for (const [x, y, r] of [[198, 178, 74], [440, 172, 78], [250, 108, 82], [386, 104, 84], [318, 82, 72]] as const) a.ball(x, y, r, r * 0.96, 'forest', { gloss: false, shade: 0.07 });
    a.ball(318, 180, 128, 112, 'forest', { gloss: false, shade: 0 });
    for (const [x, y, r] of [[222, 126, 50], [330, 62, 46], [428, 126, 44]] as const) a.ball(x, y, r, r * 0.92, 'leaf', { gloss: false, shade: 0.06 });
    a.shine(204, 106, 15, 7, -36, 0.5);
    a.shine(314, 40, 13, 6, -36, 0.5);
    a.shine(412, 106, 11, 5, -36, 0.45);

    a.solid('M262 424C278 404 280 360 276 300H362C358 360 362 402 382 420C370 428 356 424 346 418C340 432 306 434 300 420C290 430 274 432 262 424Z', 'bark', {
      shade: 0.12,
      inside: () => {
        a.line('M298 316C300 350 298 380 292 404M334 320C334 350 336 376 344 400', '#7F4A33', 4, 0.55);
        a.dot(318, 366, 11, 15, '#57312B', 0.85);
        a.dot(319.5, 368, 8, 11.5, '#3A1F1E', 0.8);
      },
    });
    a.tube('M288 352C262 344 246 332 236 312', 17, 'bark', { gloss: false });
    a.tube('M352 352C378 344 394 332 402 314', 17, 'bark', { gloss: false });

    /* The house is the letter A. */
    drum(a, 318, 312, 122, 15, PLANK, { gloss: false });
    const fr = frame(224, 296, 10);
    a.group(fr.transform, () => {
      extrude(a, 'M14 0L88 -196Q96 -210 104 -196L178 0Z', fr.back(92), PLANK, { side: 'bark', shade: 0.03, inside: () => {
        for (let y = -20; y > -200; y -= 22) a.line(`M0 ${y}H200`, '#C98A4B', 2.4, 0.5);
      } });
      zeroWindow(a, 96, -112, 15, { frame: 'cream' });
      archDoor(a, 96, 0, 34, 48, 'coral', { frame: 'cream', peek: false });
      a.group('translate(-4 5)', () => extrude(a, stroke(['M8 0L96 -196L184 0', 'M38 -66L154 -66'], 36), fr.back(22), 'yellow', { bevel: 5, shade: 0.045 }));
    });
    for (const [x, y, r] of [[196, 300, 34], [220, 316, 25], [446, 306, 32], [422, 322, 23]] as const) a.ball(x, y, r, r * 0.92, 'leaf', { gloss: false, shade: 0.08 });
    a.shine(186, 284, 9, 4, -36, 0.5);
    a.shine(436, 291, 8, 4, -36, 0.5);

    /* A ladder for visitors. */
    a.group('translate(0 0)', () => {
      a.tube('M336 318L350 424', 6.5, PLANK, { gloss: false });
      a.tube('M364 316L382 420', 6.5, PLANK, { gloss: false });
      for (let i = 0; i < 6; i++) a.tube(`M${338 + i * 2.4} ${334 + i * 16}L${367 + i * 2.9} ${332 + i * 16}`, 6, 'wood', { gloss: false });
    });

    letterTree(a, 106, 410, 0.94, 'lime', '#7DB53A', [['B', -32, -136, 50, 'coral'], ['ain', 28, -128, 62, 'yellow']]);
    letterTree(a, 534, 402, 0.86, 'lime', '#7DB53A', [['noon', -26, -128, 62, 'yellow'], ['E', 36, -138, 50, 'coral']]);

    /* The mossy stone is the Arabic letter beh: a wide, shallow bowl with one dot below its middle. */
    a.group('translate(140 431)', () => {
      extrude(a, stroke('M0 -33C-3 -5 14 4 56 4C98 4 115 -5 112 -33', 26), [7, -10], 'metal', { shade: 0.09, bevel: 3 });
      /* Moss grows on top and hangs over the front. */
      for (const [x, y] of [[0, 0], [112, 0]] as const) {
        a.group(`translate(${x} ${y})`, () => a.solid('M-14 -36C-15 -49 -6 -57 7 -57.5C17 -57.5 21.5 -52 20.5 -45C18.5 -41 15 -42 13 -45C11 -36 5 -35 3 -41C0 -33 -6 -33 -7 -40C-9 -33 -13 -32 -14 -36Z', 'forest', { shade: 0.14 }));
      }
      a.solid('M32 -11C34 -19 46 -22 60 -20C74 -21 84 -17 82 -10C81 -4 76 -4 73 -8C71 2 62 2 60 -7C57 -1 51 -2 50 -8C47 0 38 0 37 -8C35 -6 32 -7 32 -11Z', 'forest', { shade: 0.14 });
    });
    a.ball(198, 466, 14, 12.5, 'metal', { shade: 0.13 });

    shrub(a, 458, 440, 0.5, 'leaf', 'coral');
    mushroom(a, 408, 470, 0.44);
    mushroom(a, 434, 474, 0.32);
    flower(a, 276, 470, 0.46, { paint: 'yellow', center: 'orange' });
    flower(a, 480, 462, 0.42, { paint: 'snow' });
    grass(a, 122, 448, 0.42);
    grass(a, 500, 436, 0.42);
    shoreRock(a, 104, 512, 0.84);
    shoreRock(a, 548, 512, 0.9);
    shoreRock(a, 520, 528, 0.5);
  },
  parts: [
    { box: [182, 170, 50, 92], motion: 'sway', pivot: [207, 178], draw: (a) => hangingLetter(a, 'S', 207, 178, 258, 'coral') },
    { box: [410, 174, 54, 92], motion: 'sway', pivot: [437, 182], draw: (a) => hangingLetter(a, 'C', 437, 182, 262, 'coral') },
  ],
};
