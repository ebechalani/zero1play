/**
 * Feelings: six children, one face each. The heads have the same size and the same place, because
 * they are compared side by side. Brows, eyes and mouth tell the feeling together; nobody is ugly.
 */
import { object } from '../define.ts';
import { bead, cast, limb, move, outline, oval, trace, twin, type Joint, type Point } from './animals-wild.ts';
import { glow, rad } from './fruits.ts';
import { cluster, mass } from './nature.ts';
import { taper } from './shapes.ts';
import { BLUSH, ellipse, INK, mix, RAMPS, roundRect, type Art, type Ramp } from '../../../art/src/kit.ts';

const X = 256;
const EYE_Y = 276;
const GAP = 73;
const HEAD = twin(X, [[X, 88], [346, 112], [406, 196], [412, 286], [364, 376], [X, 410]]);
const MOUTH = '#7A1D3F';
const TEAR: Ramp = { light: '#D9F3FF', base: '#5CBBFB', deep: '#2583DF', shade: '#1D55AE' };

const SKIN = {
  fair: { light: '#FFECDF', base: '#FFD3B6', deep: '#F0A684', shade: '#CB7A63' },
  light: RAMPS.skinLight,
  gold: { light: '#FFE0BC', base: '#F6C08E', deep: '#DB935E', shade: '#A9653F' },
  tan: { light: '#F8CDA4', base: '#E3A574', deep: '#C07C4E', shade: '#8A5038' },
  brown: { light: '#DDA67A', base: '#BC8054', deep: '#945B3A', shade: '#653A2A' },
  deep: { light: '#C48A66', base: '#96603F', deep: '#70422E', shade: '#472722' },
} satisfies Record<string, Ramp>;

const HAIR = {
  black: { light: '#66709F', base: '#343A60', deep: '#232847', shade: '#171A33' },
  cocoa: { light: '#84605F', base: '#4B3338', deep: '#33212A', shade: '#20141D' },
  brown: { light: '#9C6648', base: '#673D2C', deep: '#47281F', shade: '#2C1713' },
  sand: { light: '#E9B781', base: '#B97A48', deep: '#8E5637', shade: '#57312B' },
  blond: { light: '#FFEDB0', base: '#F8C75C', deep: '#DE9A3C', shade: '#B4701F' },
} satisfies Record<string, Ramp>;

/** The same joints on both sides of the face. `x` counts from the middle. */
const both = (joints: Joint[]) => [-1, 1].map((side) => joints.map(([x, y, half]): Joint => [X + side * x, y, half]));

/** Neck and shoulders. `lift` pulls the shoulders up towards the ears. */
function bust(a: Art, skin: Ramp, shirt: Ramp, trim: Ramp, lift = 0) {
  mass(a, outline([[212, 384], [300, 384], [302, 436], [X, 462], [210, 436]]), skin, 8, () => cast(a, HEAD, skin.deep, { dx: 4, dy: 20, opacity: 0.9 }));
  mass(a, `M106 468C106 ${430 - lift} 146 ${420 - lift} 196 414C212 446 300 446 316 414C366 ${420 - lift} 406 ${430 - lift} 406 468C406 482 398 488 386 488L126 488C114 488 106 482 106 468Z`, shirt, 10, () => a.line('M152 456C146 468 146 480 148 492M360 456C366 468 366 480 364 492', shirt.deep, 6, 0.55));
  a.tube('M194 416C212 450 300 450 318 416', 17, trim);
  a.shine(150, 440 - lift * 0.8, 17, 5, -18, 0.55);
}

/** Ears and head with rosy cheeks. `hair` is the outline that throws its shade on the forehead. */
function head(a: Art, skin: Ramp, options: { hair?: string; ears?: boolean; rosy?: number; size?: number; inside?: () => void } = {}) {
  const { hair, ears = true, rosy = 0.35, size = 30, inside } = options;
  if (ears)
    for (const side of [-1, 1])
      mass(a, oval(X + side * 155, 288, 28, 36, side * 8), skin, 7, () => a.flat(oval(X + side * 157, 290, 14, 21, side * 8), skin.deep, 0.65));
  mass(a, HEAD, skin, 14, () => {
    a.dot(X, 290, 150, 96, glow(a, skin.light, 0.55));
    if (hair) cast(a, hair, skin.deep, { dx: 4, dy: 13, opacity: 0.55 });
    for (const side of [-1, 1]) a.dot(X + side * 108, 328, size, size * 0.7, BLUSH, rosy);
    inside?.();
  });
  a.dot(X + 2, 313, 14, 9.5, skin.deep, 0.75);
  a.dot(X - 1, 310, 12, 8, mix(skin.base, skin.light, 0.35));
}

/** The family eyes. `cut` takes away the top: how much of the eye is hidden at its inner and at its outer end. `wet` fills them with tears. */
function eyes(a: Art, r: number, { cut, look = [0, 0], wet = false, y = EYE_Y }: { cut?: [inner: number, outer: number]; look?: [number, number]; wet?: boolean; y?: number } = {}) {
  for (const side of [-1, 1]) {
    const x = X + side * GAP;
    const draw = () => {
      a.dot(x, y, r, r * 1.25, INK);
      if (wet) a.clip(oval(x, y, r, r * 1.25), () => a.dot(x, y + r * 1.42, r * 1.1, r * 0.85, '#7CC8FF', 0.9));
      a.dot(x - r * 0.3 + look[0], y - r * 0.44 + look[1], r * 0.37, r * 0.43, '#FFFFFF');
      a.dot(x + r * 0.32, y + r * 0.56, r * 0.17, r * 0.19, '#FFFFFF', 0.75);
    };
    if (!cut) draw();
    else {
      const top = (hidden: number) => y - r * 1.25 + r * 2.5 * hidden;
      a.clip(`M${x - side * r * 1.4} ${top(cut[0])}L${x + side * r * 1.4} ${top(cut[1])}L${x + side * r * 1.4} ${y + r * 2}L${x - side * r * 1.4} ${y + r * 2}Z`, draw);
    }
  }
}

/** Without decimals. Nobody sees them in hair, and the file is a quarter smaller. */
const whole = (d: string) => d.replace(/-?[\d.]+/g, (value) => String(Math.round(Number(value))));

/** Spiky hair in one outline. Every lock runs from the last foot over a bend to its soft tip, and over a second bend to the next foot. */
function spikes(foot: [number, number], locks: [bend: [number, number], tip: [number, number], bend: [number, number], foot: [number, number]][]): string {
  const p = (at: number[]) => at.map((v) => Math.round(v)).join(' ');
  const mix2 = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let from = foot;
  return `M${p(foot)}${locks.map(([up, tip, down, to]) => {
    // Both sides stop shortly before they meet, and a round end joins them.
    const [side, back] = [[from, up], [to, down]].map(([start, bend]) => {
      const [near, far] = [mix2(start, bend, 0.86), mix2(bend, tip, 0.86)];
      const end = mix2(near, far, 0.86);
      return { near, end, on: mix2(end, far, 1.25) };
    });
    from = to;
    return `Q${p(side.near)} ${p(side.end)}C${p(side.on)} ${p(back.on)} ${p(back.end)}Q${p(back.near)} ${p(to)}`;
  }).join('')}Z`;
}

/** Two brows that mirror each other. The joints count from the middle of the face. */
const brows = (a: Art, color: string, joints: Joint[]) => a.flat(both(joints).map(taper).join(''), color);

/** The upper edges of single curls: [x, y, half of the width]. */
const curls = (list: [number, number, number][]) => list.map(([x, y, r]) => `M${x - r} ${y + 3}C${x - r} ${y - r} ${x + r} ${y - r} ${x + r} ${y + 1}`).join('');

/** Fine lines that follow the way the hair falls. */
function strands(a: Art, paint: Ramp, dark: string, light = '') {
  a.line(dark, paint.deep, 6, 0.6);
  if (light) a.line(light, paint.light, 7, 0.4);
}

export default [
  object('face-happy', (a) => {
    const skin = SKIN.deep;
    const hair = HAIR.cocoa;
    // Two puffs of curls, tied to the head.
    for (const side of [-1, 1]) {
      const [x, y] = [X + side * 160, 98];
      mass(a, cluster(Array.from({ length: 9 }, (_, i) => [x + 47 * Math.cos(rad(i * 40)), y + 47 * Math.sin(rad(i * 40)), 27]), [x, y], 5), hair, 9, () => {
        a.line(curls([[x - 30, y - 34, 12], [x + 12, y - 44, 12], [x - 42, y + 6, 11], [x - 2, y - 6, 13], [x + 40, y - 12, 11], [x + 24, y + 30, 11]]), hair.light, 6, 0.5);
      });
    }
    bust(a, skin, RAMPS.yellow, RAMPS.cream);
    const cap = outline([[X, 62], [350, 84], [414, 160], [424, 252], [410, 276, 0.4], [394, 224], [346, 170], [X, 146], [166, 170], [118, 224], [102, 276, 0.4], [88, 252], [98, 160], [162, 84]]);
    head(a, skin, { hair: cap, rosy: 0.5 });
    mass(a, cap, hair, 10, () => {
      const row = (d: string) => d + d.replace(/(\d+) (\d+)/g, (_, x, y) => `${512 - Number(x)} ${y}`);
      strands(a, hair, `M${X} 60L${X} 150${row('M246 104C214 104 184 114 158 134')}${row('M232 138C204 134 176 140 152 156')}`, 'M236 80C206 82 180 92 158 108');
    });
    a.shine(178, 106, 23, 9, -30, 0.4);
    for (const [x, y] of [[62, 66], [382, 66]]) a.shine(x, y, 12, 6, -38, 0.4);
    for (const side of [-1, 1]) a.tube(`M${X + side * 105} 89L${X + side * 142} 136`, 25, 'coral');
    brows(a, hair.deep, [[46, 226, 5], [74, 208, 7.5], [106, 222, 4]]);
    eyes(a, 23);
    const mouth = `M186 330Q${X} 348 326 330C334 384 298 398 ${X} 398C214 398 178 384 186 330Z`;
    a.flat(mouth, MOUTH);
    a.clip(mouth, () => {
      a.flat(`M170 320L342 320L328 353Q${X} 365 184 353Z`, '#FFFFFF');
      a.dot(X, 404, 46, 28, '#FF8FA3');
    });
  }),

  object('face-sad', (a) => {
    const skin = SKIN.light;
    const hair = HAIR.sand;
    mass(a, outline([[X, 44], [364, 72], [430, 164], [430, 268], [404, 312, 0.5], [108, 312, 0.5], [82, 268], [82, 164], [148, 72]]), hair, 10);
    bust(a, skin, RAMPS.blue, RAMPS.sky);
    const fringe = outline([[300, 40], [392, 92], [430, 186], [424, 262, 0.2], [386, 214], [340, 156], [322, 118, 0.2], [270, 178], [176, 212], [92, 262, 0.2], [82, 186], [126, 92], [212, 44]]);
    head(a, skin, { hair: fringe, rosy: 0.3 });
    mass(a, fringe, hair, 10, () => strands(a, hair, 'M320 118C314 92 306 76 292 62M250 104C214 144 158 152 112 182M346 118C378 146 396 178 404 214'));
    a.shine(166, 98, 32, 12, -34, 0.6);
    brows(a, hair.deep, [[38, 212, 7], [68, 224, 7.5], [102, 242, 4]]);
    eyes(a, 23, { cut: [0.04, 0.3], look: [0, 6], wet: true });
    a.line(`M216 366Q${X} 336 296 366`, INK, 10);
    a.line(`M238 388Q${X} 381 274 388`, skin.deep, 7, 0.8);
    mass(a, 'M334 312C350 334 358 346 356 360C352 380 316 380 312 360C310 346 318 334 334 312Z', TEAR, 5);
    a.shine(326, 352, 5, 9, 20, 0.95);
  }),

  object('face-angry', (a) => {
    const skin = SKIN.gold;
    const hair = HAIR.brown;
    for (const tail of both([[134, 150, 18], [180, 176, 35], [196, 248, 38], [186, 318, 24], [204, 364, 4]])) {
      mass(a, taper(tail), hair, 9);
      const side = Math.sign(tail[0][0] - X);
      strands(a, hair, `M${X + side * 160} 176C${X + side * 194} 204 ${X + side * 202} 260 ${X + side * 190} 328`);
    }
    bust(a, skin, RAMPS.coral, RAMPS.cream);
    const cap = outline([[X, 56], [350, 78], [416, 158], [424, 258], [408, 282, 0.3], [388, 218], [328, 164], [X, 128, 0.2], [184, 164], [124, 218], [104, 282, 0.3], [88, 258], [96, 158], [162, 78]]);
    head(a, skin, { hair: cap, rosy: 0.62, size: 35 });
    mass(a, cap, hair, 10, () => strands(a, hair, `M${X} 50L${X} 130M242 92C196 96 146 120 116 166M270 92C316 96 366 120 396 166`));
    a.shine(188, 88, 28, 10, -24, 0.45);
    a.shine(62, 196, 9, 21, 12, 0.4);
    for (const side of [-1, 1]) a.ball(X + side * 152, 160, 22, 22, 'yellow');
    eyes(a, 23, { cut: [0.4, 0.08], look: [1, 10] });
    brows(a, hair.deep, [[27, 255, 9.5], [62, 239, 11], [103, 226, 7]]);
    a.line(`M204 372Q${X} 338 308 372`, INK, 11);
  }),

  object('face-surprised', (a) => {
    const skin = SKIN.brown;
    const hair = HAIR.black;
    bust(a, skin, RAMPS.orange, RAMPS.cream);
    // Hair that stands on end: six spikes, a temple, five locks on the forehead and the other temple.
    const mop = spikes([104, 146], [
      [[81, 129], [70, 100], [103, 111], [140, 106]],
      [[126, 70], [126, 30], [154, 56], [192, 66]],
      [[198, 32], [222, 6], [227, 32], [246, 54]],
      [[268, 26], [306, 20], [298, 38], [302, 56]],
      [[336, 43], [374, 50], [357, 62], [352, 82]],
      [[398, 82], [432, 106], [410, 112], [394, 126]],
      [[440, 190], [412, 278], [392, 204], [366, 158]],
      [[354, 172], [336, 176], [331, 158], [324, 142]],
      [[314, 170], [288, 186], [284, 162], [280, 140]],
      [[270, 174], [242, 192], [238, 164], [234, 140]],
      [[224, 170], [196, 184], [193, 162], [190, 144]],
      [[180, 166], [152, 174], [149, 166], [146, 158]],
      [[120, 206], [100, 278], [72, 196], [104, 146]],
    ]);
    head(a, skin, { hair: mop, rosy: 0.42 });
    mass(a, mop, hair, 10, () => a.line('M146 112C154 122 164 130 176 134M194 74C198 94 206 108 218 118M247 62C249 84 255 102 264 114M301 64C300 84 296 100 288 112M349 90C343 104 334 114 322 120', hair.deep, 6, 0.6));
    a.shine(221, 80, 8, 24, -8, 0.36);
    brows(a, hair.deep, [[42, 222, 5], [75, 205, 7.5], [108, 221, 4]]);
    eyes(a, 27);
    a.dot(X, 361, 28, 34, MOUTH);
    a.clip(ellipse(X, 361, 28, 34), () => a.dot(X, 394, 22, 18, '#FF8FA3'));
  }),

  object('face-scared', (a) => {
    const skin = SKIN.fair;
    const hair = HAIR.blond;
    bust(a, skin, RAMPS.purple, RAMPS.snow, 26);
    // Curls all around, one Zero next to the other.
    const discs = [
      [102, 214, 27], [106, 160, 36], [144, 104, 42], [200, 74, 44], [264, 64, 46], [326, 82, 44], [372, 118, 40], [404, 168, 33], [410, 218, 26],
      [142, 172, 32], [190, 152, 33], [240, 148, 34], [292, 150, 33], [340, 162, 32], [378, 186, 30],
    ];
    const mop = discs.map(([x, y, r]) => ellipse(x, y, r, r)).join('') + ellipse(X, 130, 146, 62);
    head(a, skin, { hair: mop, rosy: 0.36, inside: () => {
      for (const side of [-1, 1]) for (const [x, y] of [[92, 322], [108, 332], [124, 322]]) a.dot(X + side * x, y, 5, 4.5, skin.shade, 0.55);
    } });
    mass(a, mop, hair, 10, () =>
      a.line(curls([[146, 104, 17], [202, 78, 18], [264, 70, 18], [324, 88, 17], [370, 126, 15], [112, 158, 14], [186, 138, 14], [240, 130, 15], [294, 134, 14], [342, 152, 13], [402, 176, 12], [104, 208, 11]]), hair.deep, 6, 0.55));
    a.shine(122, 82, 13, 7, -46, 0.8);
    a.shine(194, 47, 15, 7, -24, 0.75);
    brows(a, hair.shade, [[34, 214, 7], [66, 219, 7.5], [104, 240, 4]]);
    eyes(a, 26, { look: [2, 0], y: 284 });
    // The teeth chatter.
    const teeth = 'M196 356C202 341 217 339 227 345C237 350 246 350 256 345C266 350 275 350 285 345C295 339 310 341 316 356C322 373 315 386 303 384C292 379 282 379 272 384C262 388 250 388 240 384C230 379 220 379 209 384C197 386 190 373 196 356Z';
    a.line(teeth, MOUTH, 11);
    a.flat(teeth, '#FFFFFF');
    a.line('M200 366C210 360 220 360 230 366C240 372 246 372 256 366C266 360 272 360 282 366C292 372 302 372 312 366', MOUTH, 6);
    // Both hands at the chin.
    a.clip(roundRect(106, 380, 300, 108, 20), () => {
      for (const sleeve of both([[108, 516, 30], [84, 486, 29], [62, 460, 27]]).map((joints) => whole(limb(joints)))) {
        a.flat(move(sleeve, 3, 9), RAMPS.purple.shade, 0.3);
        mass(a, sleeve, RAMPS.purple, 7);
      }
    });
    for (const side of [-1, 1]) {
      const fingers = [[82, 424, 20], [27, 413, -13], [64, 413, 9], [45, 409, -2]] as const;
      a.clip(HEAD, () => fingers.forEach(([x, y, turn]) => a.dot(X + side * x + 3, y - 6, 12, 20, skin.shade, 0.3, side * turn)));
      mass(a, oval(X + side * 54, 438, 36, 26, side * -16), skin, 7);
      for (const [x, y, turn] of fingers) bead(a, X + side * x, y, 11.5, 20, skin, side * turn);
    }
    // Sweat on the temple.
    mass(a, 'M388 240C401 259 407 270 405 281C401 297 373 297 370 281C368 270 375 259 388 240Z', TEAR, 5);
    a.shine(381, 274, 4.5, 8, 20, 0.95);
  }),

  object('face-calm', (a) => {
    const skin = SKIN.tan;
    const scarf = RAMPS.turquoise;
    const wrap = outline([[X, 34], [366, 66], [434, 166], [440, 286], [414, 380], [440, 462, 0.6], [406, 488, 0.4], [106, 488, 0.4], [72, 462, 0.6], [98, 380], [72, 286], [78, 166], [146, 66]]);
    mass(a, wrap, scarf, 14, () => {
      a.line('M118 122C96 180 94 256 112 322M392 116C420 178 422 256 404 322', scarf.deep, 8, 0.45);
      a.line('M108 398C100 424 96 446 98 476M130 424C124 444 122 462 124 486', scarf.deep, 8, 0.5);
    });
    // The loose end is laid across the chest and over one shoulder.
    const loose = outline([[404, 250, 0.4], [426, 330], [416, 392], [440, 452, 0.7], [410, 482, 0.6], [316, 484], [220, 462], [140, 420], [96, 348], [120, 330, 0.4], [180, 396], [X, 420], [340, 392], [388, 320]]);
    a.clip(wrap, () => {
      a.flat(move(loose, -2, 10), scarf.shade, 0.45);
      mass(a, loose, { ...scarf, light: '#6FE0D1', base: '#2BC4B2' }, 10, () => a.line('M134 372C186 430 290 456 420 402M190 440C260 470 340 472 424 446', scarf.deep, 8, 0.5));
    });
    a.shine(158, 92, 32, 12, -38, 0.65);
    const band = twin(X, [[X, 106], [338, 128], [392, 206], [400, 292], [354, 382], [X, 420]]);
    const opening = twin(X, [[X, 126], [328, 146], [378, 214], [386, 292], [346, 370], [X, 408]]);
    a.flat(move(band, 4, 8), scarf.shade, 0.35);
    mass(a, band, { light: '#E4FCF7', base: '#A8EEE2', deep: '#5FD3C3', shade: '#0E8F86' }, 8);
    a.clip(opening, () => {
      head(a, skin, { ears: false, rosy: 0.42 });
      a.raw(`<path fill="${skin.deep}" fill-rule="evenodd" opacity=".5" transform="translate(4 9)" d="M-99 -99H700V700H-99Z${opening}"/>`);
    });
    brows(a, HAIR.brown.deep, [[44, 234, 4], [74, 223, 6.5], [104, 236, 3.5]]);
    for (const side of [-1, 1]) a.line(trace([[X + side * GAP - 26, 274], [X + side * GAP, 288], [X + side * GAP + 26, 274]] as Point[]), INK, 10);
    a.line(`M220 350Q${X} 378 292 350`, INK, 10);
  }),
];
