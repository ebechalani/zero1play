import { blob, ellipse, type Art, type Paint, type Ramp } from '../kit.ts';
import { cloud, flower, grass, pine, roundTree } from '../scenery.ts';
import { cast, islandBase, shoreRock } from './base.ts';
import { shrub, type IslandDrawing } from './details.ts';
import { drum, floor, frame, openCurve, ribbon, thickness, TILT, type Pt } from './diorama.ts';

const LAWN: Ramp = { light: '#C9F08E', base: '#7BD068', deep: '#3FAE66', shade: '#1B7256' };
const TURF: Ramp = { light: '#96E07A', base: '#4DBB62', deep: '#23906A', shade: '#125E56' };
const STONE: Ramp = { light: '#FFEBC4', base: '#EBBE82', deep: '#C08950', shade: '#8E5A34' };
const PEAK: Ramp = { light: '#8FE3B4', base: '#37B48A', deep: '#1C8677', shade: '#115A5E' };
const HILL: Ramp = { light: '#BDEB84', base: '#62C567', deep: '#2E9E68', shade: '#1B7256' };
const BONE: Ramp = { light: '#FFFFFF', base: '#FFF6E3', deep: '#EBCFA0', shade: '#C2966A' };
const WATER: Ramp = { light: '#C9FFF6', base: '#4FD9DA', deep: '#1BA6BF', shade: '#0B6F92' };

/** A rounded mountain that stands on the ground. `points` is its skyline, left to right. */
function mountain(a: Art, points: Pt[], paint: Paint, inside?: (a: Art) => void) {
  const [x0, y0] = points[0];
  const [x1] = points[points.length - 1];
  const r = (x1 - x0) / 2;
  const d = `${openCurve(points)}A${r} ${r * TILT * 0.6} 0 0 1 ${x0} ${y0}Z`;
  a.solid(d, paint, { shade: 0.06, light: [-1, -0.4], inside });
}

/** A long-necked dinosaur, asleep in the rock. Faces left; about 200 wide, standing on (0, 0). */
function fossil(a: Art) {
  const dark = '#7F4A2C';
  const layer = (paint: Paint | null) => {
    const bone = (d: string, w: number) => (paint ? a.tube(d, w, paint, { gloss: false }) : a.line(d, dark, w));
    const bead = (x: number, y: number, rx: number, ry: number, turn = 0) => (paint ? a.ball(x, y, rx, ry, paint, { gloss: false, rotate: turn, shade: 0.12 }) : a.dot(x, y, rx, ry, dark, 1, turn));
    /* Tail, back and neck: a chain of small Zeros. */
    const spine: [number, number, number][] = [[98, -36, 2.3], [93, -30, 2.7], [87, -26, 3.1], [79.5, -25, 3.5], [71, -27, 4], [62, -31.5, 4.5], [52.5, -37.5, 5], [42.5, -44, 5.5], [31.5, -49.5, 5.9], [20, -53, 6.3], [7.5, -54.5, 6.5], [-5.5, -54.5, 6.5], [-18, -54.5, 6.3], [-29.5, -57.5, 6], [-39.5, -63.5, 5.6], [-48, -71, 5.2], [-56, -78.5, 4.9], [-64.5, -84.5, 4.6], [-73, -88.5, 4.4]];
    for (const [x, h, w] of [[-22, 24, 10], [-10, 31, 13], [3, 32, 13], [16, 26, 11]] as const) bone(`M${x} -52C${x + w} -44 ${x + w - 2} ${-52 + h} ${x} ${-52 + h + 3}`, 5);
    for (const [x, y, r] of spine) bead(x, y, r, r);
    bone('M-26 -50L-31 -27L-26 -5', 8.6);
    bone('M31 -47L39 -26L33 -5', 9.2);
    bead(-31, -27, 5.8, 5.8);
    bead(39, -26, 6.2, 6.2);
    bone('M-34 -4H-18M26 -4H43', 7.4);
    /* Skull. */
    bead(-88, -90, 15, 11, 8);
    bead(-99, -85, 9, 7, 8);
    if (paint) {
      a.dot(-85, -93, 4, 4.6, dark, 0.95);
      a.dot(-102, -88, 1.5, 1.5, dark, 0.8);
      a.line('M-106 -81.5Q-95 -77 -85 -80.5', dark, 2.1, 0.85);
    }
  };
  a.group('translate(2.5 3)', () => layer(null), 0.55);
  layer(BONE);
}

/**
 * A piece of cliff cut open like a cake: grass on top, layers of earth below and
 * the bones of a dinosaur in the middle layer. It stands on (x, y).
 */
function cliff(a: Art, x: number, y: number) {
  const [w, h] = [194, 146];
  const fr = frame(x, y, 10);
  const back = fr.back(62);
  const edge = `Q${w / 2} 9 -6 -1`;
  const lip = `M-6 -1C-9 10 -6 21 3 22C12 23 13 13 21 13C30 13 29 26 40 26C51 26 50 14 60 14C70 14 70 21 80 21C90 21 90 13 100 13C111 13 109 27 121 27C132 27 131 15 142 15C151 15 151 22 161 22C171 22 171 14 180 14C187 14 188 20 194 19C202 18 203 8 ${w + 5} -1${edge}Z`;
  a.group(fr.transform, () => {
    /* A strong rock: ledges left and right, no straight line anywhere. */
    const rock = `M10 6C-2 2 -5 -12 1 -26C-9 -38 -8 -60 3 -72C-5 -86 -1 -106 9 -114L8 ${-h + 14}H${w - 6}L${w - 9} -116C${w + 3} -106 ${w + 5} -88 ${w - 3} -74C${w + 9} -62 ${w + 10} -38 ${w} -26C${w + 7} -12 ${w + 3} 0 ${w - 10} 5C${w * 0.7} 11 ${w * 0.3} 11 10 6Z`;
    thickness(a, rock, back, STONE);
    a.solid(rock, STONE, {
      shade: 0.05,
      inside: () => {
        const layer = (top: string, color: string, opacity = 1) => a.flat(`${top}V20H-20Z`, color, opacity);
        layer(`M-20 -118C20 -126 50 -110 92 -118S170 -110 ${w + 20} -120`, '#D59C5E');
        layer(`M-20 -25C24 -17 60 -30 104 -22S170 -30 ${w + 20} -23`, '#B97C46');
        layer(`M-20 -7C30 -14 70 -2 112 -9S170 -2 ${w + 20} -9`, '#A2683A');
        a.line(`M-20 -118C20 -126 50 -110 92 -118S170 -110 ${w + 20} -120`, '#FFF0D0', 3.6, 0.55);
        a.line(`M-20 -25C24 -17 60 -30 104 -22S170 -30 ${w + 20} -23`, '#F0C48C', 3, 0.5);
        a.flat(`M${w - 22} ${-h}C${w - 30} -80 ${w - 14} -40 ${w - 24} 14H${w + 20}V${-h}Z`, '#8E5A34', 0.2);
        a.group(`translate(1 ${-h + 11})`, () => a.flat(lip, '#7A4A2C', 0.35));
        for (const [px, py, r] of [[34, -13, 4.4], [92, -13, 3.6], [120, -15, 4.6], [172, -16, 4.2], [60, 1, 3.4], [146, 0, 3.8]] as const) a.dot(px, py, r * 1.3, r, '#FFE9C2', 0.5);
      },
    });
    a.group('translate(104 -17) scale(.86)', () => fossil(a));

    /* The lawn on top hangs over the rock. */
    a.group(`translate(0 ${-h + 4})`, () => {
      thickness(a, lip, back, TURF);
      const [bx, by] = back;
      a.flat(`M-6 -1L${bx - 6} ${by - 1}Q${bx + w / 2} ${by - 9} ${bx + w + 5} ${by - 1}L${w + 5} -1${edge}Z`, a.linear([[0, LAWN.light], [0.55, LAWN.base], [1, LAWN.deep]], 60));
      a.solid(lip, TURF, { shade: 0.13, light: [-0.3, -1] });
      a.line(`M-3 0Q${w / 2} 9 ${w + 2} 0`, '#D8F7A6', 3.6, 0.85);
    });
  });
}

export const scienceValley: IslandDrawing = {
  draw(a) {
    islandBase(a, {
      top: LAWN,
      side: STONE,
      lip: TURF,
      seed: 6.2,
      drip: [14, 32],
      scallops: 12,
      shadowColor: '#0B4A3A',
      shadows: [[172, 428, 122, 0.34], [566, 392, 30, 0.3], [538, 446, 26, 0.3], [402, 408, 28, 0.3]],
      onSide: (_, g) => {
        for (const [at, r] of [[128, 13], [52, 10]] as const) {
          const [x, y] = g.rim(at, 0.985, 45);
          a.dot(x, y, r, r * 0.86, BONE.base, 0.9);
          a.line(`M${x} ${y}c3 -4 7 0 4 4c-4 5 -12 1 -9 -6c4 -8 17 -5 16 5`, '#B07A48', 1.9);
        }
      },
    });

    /* Mountains, far to near. */
    const snow = (d: string) => a.flat(d, a.linear([[0, '#FFFFFF'], [0.52, '#FFFFFF'], [0.62, '#DDE9FB'], [1, '#A9C6EE']], 14));
    mountain(a, [[352, 372], [392, 290], [440, 196], [474, 160], [508, 196], [548, 286], [584, 368]], PEAK, () => {
      a.flat('M474 150C482 210 500 280 496 380H620V150Z', '#1C8677', 0.36);
      snow(blob([[474, 130], [540, 190], [530, 236], [508, 212], [492, 240], [472, 214], [452, 238], [430, 206], [420, 190]], 0.8));
    });
    cast(a, 300, 398, 200, 0.3, '#0B4A3A');
    mountain(a, [[92, 392], [150, 290], [208, 168], [250, 78], [286, 44], [326, 70], [368, 156], [424, 280], [478, 388]], PEAK, () => {
      a.flat('M292 40C300 120 352 160 352 240C354 300 392 340 396 400H500V40Z', '#1C8677', 0.36);
      snow(blob([[286, 10], [356, 60], [372, 150], [350, 172], [330, 138], [312, 176], [288, 146], [262, 182], [240, 146], [214, 164], [200, 120], [230, 40]], 0.75));
    });

    /* The waterfall comes out of a hollow in the rock, fills the pond and runs on into the sea. */
    const cave = 'M264 232C260 204 276 187 298 187C320 187 336 204 332 232Z';
    a.group('translate(298 214) scale(1.16) translate(-298 -214)', () => a.solid(cave, { light: '#8FE3B4', base: '#4CC498', deep: '#1C8677', shade: '#115A5E' }, { shade: 0.08 }));
    a.flat(cave, a.linear([[0, '#0F2F45'], [0.55, '#1A4E66'], [1, '#2F8AA0']]));
    a.clip(cave, () => a.line(cave, '#0A2233', 9, 0.4));
    const fall = 'M270 224C282 216 314 216 326 224C330 270 334 330 344 408H252C262 330 266 270 270 224Z';
    a.flat(fall, a.linear([[0, '#E9FFFC'], [0.3, '#8CEBEA'], [0.75, '#4FD0DC'], [1, '#C9FFF6']]));
    a.clip(fall, () => {
      for (const [x, w, o] of [[272, 7, 0.75], [286, 4, 0.6], [300, 9, 0.7], [316, 4, 0.55], [327, 6, 0.6]] as const) a.line(`M${x} 218C${x} 280 ${x + (x - 298) * 0.35} 340 ${x + (x - 298) * 0.62} 416`, '#FFFFFF', w, o);
      a.flat('M320 218H360V420H336C334 350 328 280 320 218Z', '#1B8FB0', 0.28);
    });
    for (const [x, y, r] of [[254, 229, 12], [261, 246, 8], [342, 230, 13], [335, 248, 8]] as const) a.solid(blob([[x - r, y + r * 0.6], [x - r * 0.8, y - r * 0.5], [x, y - r], [x + r, y - r * 0.4], [x + r, y + r * 0.6]], 0.8), STONE, { shade: 0.16 });

    const pond = ellipse(304, 428, 104, 104 * TILT);
    a.flat(ellipse(304, 430, 112, 112 * TILT), STONE.base);
    a.flat(ellipse(304, 427, 109, 109 * TILT), STONE.light, 0.8);
    const stream: Pt[] = [[318, 452], [330, 468], [322, 482], [326, 496]];
    floor(a, ribbon(stream, [58, 46, 44, 50]), WATER);
    a.flat(pond, a.linear([[0, '#8FF0E8'], [0.5, '#4FD9DA'], [1, '#1BA6BF']], 60));
    a.line('M236 440Q250 446 266 443M356 424Q372 428 384 422M300 454Q316 459 332 455', '#FFFFFF', 3.4, 0.6);
    for (const [x, y, r] of [[256, 412, 11], [272, 418, 14], [292, 421, 15], [312, 421, 15], [330, 417, 13], [344, 411, 10]] as const) a.dot(x, y, r, r * 0.62, '#FFFFFF', 0.95);
    const over = 'M301 488C308 494 344 494 351 488C354 510 356 540 358 562C340 570 314 570 296 562C298 540 300 510 301 488Z';
    a.flat(over, a.linear([[0, '#8CEBEA'], [0.5, '#5AD8DF'], [1, '#D9FFFA']]));
    a.clip(over, () => { for (const [x, w] of [[308, 5], [322, 7], [338, 4], [347, 5]] as const) a.line(`M${x} 484V570`, '#FFFFFF', w, 0.6); });
    for (const [x, r] of [[296, 11], [312, 14], [330, 15], [348, 13], [362, 9]] as const) a.dot(x, 563, r, r * 0.55, '#FFFFFF', 0.96);

    /* A gentle giant sleeps in the cliff. */
    cliff(a, 68, 422);

    /* The observatory on its green hill. */
    cast(a, 478, 420, 96, 0.28, '#0B4A3A');
    a.solid('M384 424C392 384 432 362 478 362C526 362 562 386 566 420A92 26 0 0 1 384 424Z', HILL, { shade: 0.07 });
    drum(a, 478, 378, 46, 58, 'snow', { lid: null });
    a.solid(`M432 320A46 ${46 * TILT} 0 0 0 524 320V329A46 ${46 * TILT} 0 0 1 432 329Z`, 'orange', { shade: 0.1 });
    a.solid('M462 378V352A14 14 0 0 1 490 352V379Q476 383 462 378Z', 'orange', { shade: 0.08 });
    a.ball(484, 366, 2.4, 2.4, 'yellow', { gloss: false });
    const roof = `M430 322A48 50 0 0 1 526 322A48 ${48 * TILT} 0 0 1 430 322Z`;
    a.solid(roof, 'turquoise', {
      shade: 0.1,
      inside: () => a.group('translate(474 318) rotate(-46)', () => a.flat('M-6 -17H90V17H-6A17 17 0 0 1 -6 -17Z', '#1B2C5E')),
    });
    a.group('translate(474 318) rotate(-46)', () => {
      a.pill(-4, -11, 78, 22, 'orange', { r: 10 });
      a.pill(20, -13, 9, 26, 'yellow', { r: 4, gloss: false });
      a.pill(62, -16, 19, 32, 'yellow', { r: 7 });
    });
    a.shine(446, 298, 9, 4, -46, 0.8);

    pine(a, 566, 392, 0.52, { ground: false });
    pine(a, 402, 408, 0.5, { ground: false });
    roundTree(a, 538, 446, 0.42, { ground: false });
    shrub(a, 244, 462, 0.46, 'leaf');
    flower(a, 206, 466, 0.44, { paint: 'orange' });
    flower(a, 184, 460, 0.36, { paint: 'snow' });
    flower(a, 424, 462, 0.44, { paint: 'orange' });
    grass(a, 398, 470, 0.4);
    grass(a, 116, 452, 0.4);
    shoreRock(a, 92, 512, 0.86, STONE);
    shoreRock(a, 548, 516, 0.86, STONE);
    shoreRock(a, 520, 530, 0.5, STONE);
  },
  parts: [
    { box: [352, 74, 128, 76], motion: 'float', draw: (a) => cloud(a, 416, 142, 0.52) },
  ],
};
