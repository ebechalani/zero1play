/**
 * Small animals: insects, garden friends and birds.
 */
import { object } from '../define.ts';
import { blade, calm, cast, coat, eye, far, limb, mass, mirror, type Joint, type Point } from './animals-farm.ts';
import { ellipse, INK, RAMPS, type Art, type Ramp } from '../../../art/src/kit.ts';

const NIGHT: Ramp = { light: '#6775B8', base: '#36427F', deep: '#252F64', shade: '#171F48' };

/** Blush for green faces, where the thin coral of the family would turn grey. */
const BLUSH_ON_GREEN = '#FF9A8F';

/** A jointed insect leg from the body to a small round foot. */
function insectLeg(a: Art, d: string, foot: Point, width: number, color = NIGHT.deep) {
  a.line(d, color, width);
  a.dot(foot[0], foot[1], width * 0.85, width * 0.66, color);
}

/** Moves the points of a path towards one place: the inner field of a wing. */
const shrink = (d: string, [cx, cy]: Point, share: number) =>
  d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${Math.round((cx + (Number(x) - cx) * share) * 10) / 10} ${Math.round((cy + (Number(y) - cy) * share) * 10) / 10}`);

export default [
  object('bee', (a) => {
    const honey = RAMPS.yellow;
    const glass: Ramp = { light: '#F6FCFF', base: '#C2E6FF', deep: '#86C1F2', shade: '#5A9BD8' };
    const at = 'translate(150 262)';
    const head = ellipse(0, 0, 102, 96);
    const veins = (d: string) => a.line(d, '#FFFFFF', 5, 0.8);
    mass(a, blade([286, 224], [222, 60], 92, { bend: -10, tip: 0.8, root: 0.3, belly: 0.62 }), far(glass, 0.55), 7);
    mass(a, blade([330, 226], [452, 140], 74, { bend: -8, tip: 0.8, root: 0.3, belly: 0.62 }), glass, 7, () => veins('M344 216C376 192 402 174 426 160'));
    mass(a, blade([306, 226], [350, 40], 108, { bend: 6, tip: 0.8, root: 0.28, belly: 0.62 }), glass, 8, () => veins('M310 206C318 160 326 118 340 74M314 190C332 164 350 146 372 132'));
    for (const x of [212, 268, 324]) insectLeg(a, `M${x} 380L${x - 14} 416L${x - 4} 440`, [x - 6, 442], 10, '#5563A6');
    for (const x of [240, 298, 354]) insectLeg(a, `M${x} 380L${x - 13} 430L${x} 458`, [x - 2, 460], 12);
    a.group('rotate(9 300 304)', () => {
      mass(a, 'M416 276C446 282 474 296 482 306C472 318 444 330 412 332Z', NIGHT, 5);
      const body = ellipse(304, 306, 138, 104);
      mass(a, body, honey, 14, () => {
        coat(a, body, 'M262 180C298 250 298 360 262 440L312 440C348 360 348 250 312 180ZM358 180C390 250 390 360 358 440L404 440C436 360 436 250 404 180Z', NIGHT, 14);
        cast(a, 'rotate(-9 300 304) translate(150 262)', [head], honey, 0.8, 16, 18);
      });
    });
    for (const [d, x, y] of [
      ['M118 180C112 134 92 108 66 104', 62, 104],
      ['M176 176C182 128 168 94 144 80', 140, 78],
    ] as const) {
      a.line(d, NIGHT.base, 10);
      a.ball(x, y, 15, 15, NIGHT);
    }
    a.group(at, () => {
      mass(a, head, honey, 13, () => a.cheeks(-6, 30, 150, 20, 0.42));
      a.shine(-50, -50, 22, 11, -38, 0.7);
      a.eyes(-6, -2, 102, 18);
      a.smile(-6, 30, 44, { open: true });
    });
  }),

  object('butterfly', (a) => {
    const rim: Ramp = { light: '#8A6BE8', base: '#5A38C4', deep: '#432798', shade: '#2F1A78' };
    const upper = 'M250 262C238 190 184 72 98 54C46 44 24 92 32 152C42 228 116 290 246 280Z';
    const lower = 'M248 272C184 268 98 288 76 346C56 404 96 460 152 456C212 450 244 372 252 306Z';
    for (const m of [(d: string) => d, (d: string) => mirror(d, 256)]) {
      const field = m(shrink(lower, [238, 290], 0.77));
      mass(a, m(lower), rim, 10, () => {
        mass(a, field, 'pink', 9, () => a.line(m('M240 292C196 320 156 352 90 378M242 296C214 340 188 390 156 452'), rim.base, 7));
        for (const [x, y] of [[84, 368], [92, 410], [122, 438], [162, 440]] as const) a.flat(m(`M${x - 6} ${y}C${x - 6} ${y - 8} ${x + 6} ${y - 8} ${x + 6} ${y}C${x + 6} ${y + 8} ${x - 6} ${y + 8} ${x - 6} ${y}Z`), '#FFE08A');
      });
      const top = m(shrink(upper, [240, 270], 0.79));
      mass(a, m(upper), rim, 12, () => {
        mass(a, top, 'purple', 11, () => a.line(m('M242 268C196 214 140 150 60 80M242 272C186 244 120 216 30 186'), rim.base, 7));
        for (const [x, y] of [[52, 88], [44, 128], [50, 168], [68, 208], [96, 70], [136, 86]] as const) a.flat(m(`M${x - 7} ${y}C${x - 7} ${y - 9} ${x + 7} ${y - 9} ${x + 7} ${y}C${x + 7} ${y + 9} ${x - 7} ${y + 9} ${x - 7} ${y}Z`), '#FFE08A');
      });
    }
    for (const m of [(d: string) => d, (d: string) => mirror(d, 256)])
      a.line(m('M244 250L214 246L200 262M244 270L210 276L198 298M246 290L216 308L208 332'), NIGHT.deep, 8);
    for (const [d, x] of [['M238 140C232 96 212 70 188 62', 184], ['M274 140C280 96 300 70 324 62', 328]] as const) {
      a.line(d, NIGHT.base, 8);
      a.ball(x, 62, 13, 13, NIGHT);
    }
    const tail = 'M256 214C278 214 288 236 288 262C288 312 276 372 256 402C236 372 224 312 224 262C224 236 234 214 256 214Z';
    mass(a, tail, 'yellow', 8, () => a.line('M214 292Q256 306 298 292M214 322Q256 336 298 322M214 352Q256 366 298 352', RAMPS.yellow.shade, 9, 0.75));
    a.group('translate(256 180)', () => {
      const head = ellipse(0, 0, 66, 60);
      mass(a, head, 'yellow', 9, () => a.cheeks(0, 20, 92, 14, 0.42));
      a.shine(-32, -32, 13, 6, -36, 0.7);
      a.eyes(0, 0, 62, 13);
      a.smile(0, 20, 32);
    });
  }),

  object('ladybug', (a) => {
    for (const side of [-1, 1])
      for (const [y, reach, down] of [[250, 208, 44], [320, 218, 46], [386, 196, 50]] as const)
        insectLeg(a, `M${256 + side * 130} ${y}L${256 + side * reach} ${y + 4}L${256 + side * (reach + 8)} ${y + down}`, [256 + side * (reach + 6), y + down], 17);
    const shell = 'M256 62C380 62 456 158 456 264C456 372 378 434 256 434C134 434 56 372 56 264C56 158 132 62 256 62Z';
    const at = 'translate(256 372)';
    const hood = ellipse(0, 0, 122, 94);
    mass(a, shell, 'red', 16, () => {
      cast(a, at, [hood], 'red', 0.8, 8, -14);
      coat(a, shell, [ellipse(178, 130, 32, 36), ellipse(108, 240, 34, 40), ellipse(206, 212, 23, 26), ellipse(334, 130, 32, 36), ellipse(404, 240, 34, 40), ellipse(306, 212, 23, 26), ellipse(122, 346, 26, 28), ellipse(390, 346, 26, 28)].join(''), NIGHT, 16);
      a.line('M256 50L256 320', RAMPS.red.shade, 9);
    });
    a.shine(116, 160, 11, 28, 34, 0.65);
    for (const [d, x] of [['M212 294C204 268 186 256 164 258', 158], ['M300 294C308 268 326 256 348 258', 354]] as const) {
      a.line(d, NIGHT.base, 11);
      a.ball(x, 260, 15, 15, NIGHT);
    }
    a.group(at, () => {
      mass(a, hood, NIGHT, 12);
      mass(a, 'M0 -36C32 -74 94 -52 94 6C94 52 54 78 0 78C-54 78 -94 52 -94 6C-94 -52 -32 -74 0 -36Z', 'cream', 9, () => a.cheeks(0, 34, 134, 19, 0.42));
      a.eyes(0, 4, 94, 18);
      a.smile(0, 32, 40, { open: true });
    });
  }),

  object('snail', (a) => {
    const flesh: Ramp = { light: '#FFF3D4', base: '#F8D698', deep: '#E0A862', shade: '#A96F42' };
    const shellPaint = RAMPS.turquoise;
    mass(a, limb([[142, 250, 15], [160, 186, 11], [172, 118, 11]]), far(flesh, 0.45), 6);
    mass(a, limb([[94, 250, 15], [82, 186, 11], [72, 116, 11]]), flesh, 6);
    const foot = 'M62 300C46 262 52 214 96 202C140 192 172 218 180 258C188 298 196 330 220 356L400 400C430 408 462 426 478 448C488 462 480 474 462 474C440 474 436 468 420 468C404 468 398 474 380 474C362 474 356 468 338 468C320 468 314 474 296 474C278 474 272 468 254 468C236 468 230 474 212 474C194 474 188 468 170 468C152 468 146 474 124 474C78 474 58 440 66 400C72 368 74 334 62 300Z';
    const shell = ellipse(326, 268, 148, 146);
    mass(a, foot, flesh, 13, () => {
      cast(a, '', [shell], flesh, 0.8, -4, 18);
      a.cheeks(114, 288, 92, 17, 0.42);
    });
    // The coil gets narrower towards the middle.
    const coil: Joint[] = Array.from({ length: 23 }, (_, i) => {
      const reach = 158 * 0.5 ** (i / 9.5);
      const angle = ((92 + i * 43) * Math.PI) / 180;
      return [325 + Math.cos(angle) * reach, 264 + Math.sin(angle) * reach, 1.8 + reach * 0.03];
    });
    mass(a, shell, shellPaint, 16, () => {
      a.flat(limb(coil.map(([x, y, w]) => [x + 4, y + 6, w])), shellPaint.light, 0.75);
      a.flat(limb(coil), shellPaint.shade, 0.85);
    });
    a.shine(266, 202, 23, 9.5, -42, 0.6);
    for (const [x, y] of [[176, 104], [70, 98]] as const) {
      a.ball(x, y, 37, 38, flesh, { gloss: false, shade: 0.1 });
      eye(a, x - 3, y, 18);
    }
    a.smile(114, 278, 48, { open: true });
  }),

  object('frog', (a) => {
    const skin = RAMPS.leaf;
    const lime: Ramp = { light: '#F4FBC2', base: '#D3EC7E', deep: '#A6CF55', shade: '#6E9F3C' };
    const at = 'translate(256 196)';
    const head = 'M0 -100C104 -100 176 -52 176 14C176 80 104 116 0 116C-104 116 -176 80 -176 14C-176 -52 -104 -100 0 -100Z';
    const both = [(d: string) => d, (d: string) => mirror(d, 256)];
    const toes = (from: Point, list: Point[], width: number, m: (d: string) => string) => {
      for (const to of list) mass(a, m(blade(from, to, width, { tip: 0.56, root: 0.6, belly: 1 - width / 2 / Math.hypot(to[0] - from[0], to[1] - from[1]) })), calm(skin, 0.6), 5);
    };
    for (const m of both) toes([146, 438], [[34, 436], [52, 466], [98, 477]], 28, m);
    for (const m of both) {
      const thigh = 'M176 326C128 284 58 304 48 364C42 414 80 448 130 450L196 450Z';
      mass(a, m(thigh), skin, 12, () => cast(a, at, [head], skin, 0.7, 0, 22));
    }
    const body = 'M256 250C326 250 372 316 374 384C376 440 336 466 256 466C176 466 136 440 138 384C140 316 186 250 256 250Z';
    const belly = ellipse(256, 398, 76, 104);
    mass(a, body, skin, 14, () => {
      cast(a, at, [head], skin, 0.7, 6, 22);
      coat(a, body, belly, lime, 14);
      a.clip(belly, () => cast(a, at, [head], lime, 0.8, 6, 22));
    });
    for (const m of both) {
      toes([176, 430], [[136, 466], [210, 468], [172, 478]], 25, m);
      mass(a, m('M180 292C158 330 152 380 157 424C160 446 192 448 196 426C204 384 214 344 218 304Z'), calm(skin, 0.15), 8);
    }
    a.group(at, () => {
      for (const x of [-86, 86]) mass(a, ellipse(x, -88, 57, 57), skin, 9);
      mass(a, head, skin, 14, () => {
        for (const x of [-134, 134]) a.dot(x, 30, 26, 17.7, BLUSH_ON_GREEN, 0.75);
        for (const [x, y, r] of [[-6, -76, 13], [26, -62, 8], [-32, -58, 7]] as const) a.dot(x, y, r * 1.3, r, skin.deep, 0.55);
      });
      a.shine(-126, -34, 24, 11, -38, 0.55);
      a.eyes(0, -88, 170, 27);
      a.line('M-106 16C-84 84 84 84 106 16', INK, 9);
      a.dot(-15, -10, 5.5, 4.5, skin.shade);
      a.dot(15, -10, 5.5, 4.5, skin.shade);
    });
  }),

  object('owl', (a) => {
    const plume: Ramp = { light: '#D9A98A', base: '#9A6656', deep: '#74454C', shade: '#4F2C41' };
    const sandy: Ramp = { light: '#F2D2B0', base: '#CE9C78', deep: '#A8735C', shade: '#744A48' };
    const pale = RAMPS.cream;
    for (const x of [204, 308])
      for (const dx of [-26, 26, 0]) mass(a, blade([x + dx * 0.4, 430], [x + dx, 476], 27, { tip: 0.8, root: 0.8 }), 'yellow', 4);
    const body = 'M112 48C146 58 180 78 208 86C240 80 272 80 304 86C332 78 366 58 400 48C412 90 404 124 410 166C428 230 430 304 412 364C396 426 332 456 256 456C180 456 116 426 100 364C82 304 84 230 102 166C108 124 100 90 112 48Z';
    mass(a, body, plume, 15, () => {
      coat(a, body, ellipse(256, 374, 104, 118), pale, 15);
      for (const [x, y] of [[226, 318], [286, 318], [196, 350], [256, 350], [316, 350], [226, 382], [286, 382], [256, 414], [196, 410], [316, 410]] as const)
        a.flat(`M${x - 15} ${y}Q${x} ${y - 5} ${x + 15} ${y}Q${x + 11} ${y + 17} ${x} ${y + 20}Q${x - 11} ${y + 17} ${x - 15} ${y}Z`, sandy.base, 0.75);
      cast(a, '', [ellipse(186, 190, 88, 86), ellipse(326, 190, 88, 86)], plume, 0.8, 4, 14);
    });
    for (const m of [(d: string) => d, (d: string) => mirror(d, 256)]) {
      const wing = 'M106 222C64 262 48 336 66 406C70 424 90 424 98 408C106 424 126 420 130 400C142 412 156 398 158 378C164 318 154 258 106 222Z';
      mass(a, m(wing), calm(plume, 0.75), 9, () => a.line(m('M98 408C102 392 102 378 98 364M130 400C134 382 134 368 130 352'), plume.shade, 6, 0.55));
    }
    // The face: a warm rim, then the pale discs.
    mass(a, ellipse(186, 190, 90, 88) + ellipse(326, 190, 90, 88), sandy, 9);
    for (const x of [186, 326]) mass(a, ellipse(x, 192, 76, 75), pale, 9, () => a.dot(x + (x < 256 ? -40 : 40), 238, 19, 13, '#FF6B6B', 0.35));
    mass(a, 'M256 176C240 152 222 130 200 106C222 100 240 96 256 96C272 96 290 100 312 106C290 130 272 152 256 176Z', plume, 7);
    a.eyes(256, 194, 124, 32);
    mass(a, 'M232 216C244 206 268 206 280 216C282 240 270 262 256 270C242 262 230 240 232 216Z', 'orange', 6);
    a.shine(246, 222, 5, 9, 18, 0.55);
  }),

  object('parrot', (a) => {
    const red = RAMPS.red;
    const horn: Ramp = { light: '#FFFFFF', base: '#FFF0D2', deep: '#EBCB9A', shade: '#C69E72' };
    const at = 'translate(204 142)';
    const head = ellipse(0, 0, 96, 92);
    const plumes = (paint: Ramp | 'blue' | 'yellow' | 'red', list: [Point, Point, number, number?][], tip = 0.7) => {
      for (const [from, to, width, bend = 0] of list) mass(a, blade(from, to, width, { bend, tip, root: 0.7, belly: 0.6 }), paint, 6);
    };
    plumes('blue', [[[352, 336], [470, 424], 38, -6]]);
    plumes('blue', [[[296, 380], [408, 474], 38, 6]]);
    plumes('red', [[[318, 350], [464, 472], 46]]);
    for (const x of [270, 186]) {
      a.tube(`M${x + 6} 396L${x} 442`, 19, 'metal', { gloss: false });
      for (const to of [[x + 32, 462], [x - 40, 464], [x - 14, 476]] as Point[]) mass(a, blade([x + 1, 440], to, 21, { tip: 0.8, root: 0.7, belly: 0.55 }), 'metal', 4);
      a.dot(x, 440, 9.5, 9.5, RAMPS.metal.base);
    }
    const body = 'M124 176C88 246 94 326 146 378C192 420 266 432 334 408C376 390 386 348 366 298C346 244 314 200 284 160Z';
    mass(a, body, red, 14, () => {
      cast(a, at, [head], red, 0.7, 6, 20);
      a.line('M136 306q12 16 24 0M172 334q12 16 24 0M134 350q12 16 24 0', red.deep, 6, 0.6);
    });
    plumes('blue', [
      [[306, 270], [436, 350], 48, -8],
      [[290, 290], [420, 388], 48, -6],
      [[270, 306], [394, 414], 48, -4],
      [[250, 314], [356, 424], 46],
    ]);
    const yellow = 'M224 262C250 230 316 222 344 252C364 276 374 300 374 322C364 334 350 330 344 320C342 338 326 346 312 336C310 352 292 358 278 346C270 360 250 356 246 340C226 322 216 290 224 262Z';
    mass(a, yellow, 'yellow', 8);
    const shoulder = 'M218 250C218 210 258 192 296 206C326 218 344 246 348 272C340 284 326 282 318 272C314 290 298 294 286 284C280 298 262 300 252 288C244 298 230 296 226 284C219 274 217 262 218 250Z';
    mass(a, shoulder, red, 8);
    a.group(at, () => {
      mass(a, 'M-112 34C-122 54 -108 76 -86 74C-66 70 -54 52 -54 28Z', NIGHT, 5);
      mass(a, head, red, 12);
      mass(a, 'M-66 -40C-34 -64 22 -58 44 -22C58 10 40 46 4 54C-26 60 -56 46 -68 28Z', 'cream', 7, () => {
        a.dot(20, 28, 18, 12, '#FF6B6B', 0.4);
        a.line('M-36 32q12 6 26 1M-30 44q10 4 22 0', red.base, 4, 0.55);
      });
      const beak = 'M-58 -52C-108 -66 -156 -34 -154 18C-153 42 -146 62 -134 74C-126 56 -114 44 -96 40C-82 38 -68 36 -56 34C-44 10 -44 -26 -58 -52Z';
      mass(a, beak, horn, 9, () => coat(a, beak, 'M-170 34C-150 28 -130 28 -108 38L-110 90L-170 90Z', NIGHT, 9));
      a.dot(-74, -24, 5, 6.5, horn.shade, 0.9, 20);
      a.shine(-112, -26, 17, 8, -40, 0.85);
      eye(a, 0, -8, 19);
      a.shine(-34, -72, 20, 8, -20, 0.5);
    });
  }),
];
