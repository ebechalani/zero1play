/** Sea animals. They share their drawing helpers with the wild animals. */
import { object } from '../define.ts';
import { INK, polygon, type Ramp } from '../../../art/src/kit.ts';
import { blush, cast, coat, eye, far, flip, follow, form, limb, move, outline, oval, trace, twin, type Joint } from './animals-wild.ts';

export default [
  object('fish', (a) => {
    const skin: Ramp = { light: '#FFEBA8', base: '#FFBC38', deep: '#F0862A', shade: '#C05A24' };
    const fin: Ramp = { light: '#FFB5A0', base: '#FF6F59', deep: '#DE4753', shade: '#A92B55' };
    const pale: Ramp = { light: '#FFFFF4', base: '#FFF2CB', deep: '#FBCB78', shade: '#D99A52' };
    const rays = (...paths: string[]) => a.line(paths.join(''), fin.deep, 6, 0.65);
    // Tail, back and belly fins.
    form(a, outline([[366, 258], [412, 206], [458, 142], [484, 140], [488, 196], [462, 258, 0.4], [490, 320], [488, 378], [460, 378], [412, 312]]), fin, 9, () => rays('M404 246Q440 212 464 166', 'M410 260L446 258', 'M404 272Q440 306 466 352'));
    form(a, outline([[140, 160], [156, 100], [208, 62], [276, 62], [334, 96], [352, 146, 0.4], [330, 190], [240, 180]]), fin, 9, () => rays('M200 150Q202 112 222 86', 'M246 150Q254 112 276 88', 'M292 164Q302 134 322 114'));
    form(a, outline([[206, 366], [216, 412], [252, 446], [286, 446], [296, 412], [284, 366]]), fin, 8, () => rays('M240 380Q246 408 262 428'));
    const body = outline([[26, 262], [66, 178], [156, 130], [258, 134], [336, 184], [394, 232], [404, 260], [392, 288], [336, 332], [256, 382], [156, 388], [66, 346]]);
    const side = outline([[204, 268], [246, 252], [288, 268], [304, 300], [284, 326], [240, 324], [208, 300]]);
    form(a, body, skin, 15, () => {
      coat(a, body, outline([[10, 300], [90, 326], [180, 330], [270, 336], [360, 322], [330, 410], [120, 410], [20, 380]]), pale, 15);
      const scales = [[230, 186], [276, 188], [320, 208], [253, 224], [299, 226], [342, 240], [276, 262], [321, 264], [364, 262]].map(([x, y]) => `M${x - 6} ${y - 16}C${x + 18} ${y - 14} ${x + 18} ${y + 14} ${x - 6} ${y + 16}`);
      a.line(scales.join(''), skin.deep, 6, 0.75);
      cast(a, side, skin.deep, { dx: 7, dy: 12, opacity: 0.6 });
    });
    a.line(trace([[190, 176], [214, 236], [196, 318]]), skin.deep, 7, 0.8);
    form(a, side, fin, 7, () => rays('M234 282Q258 286 278 302'));
    a.shine(108, 176, 28, 12, -34, 0.75);
    eye(a, 142, 236, 20);
    eye(a, 56, 236, 16, 0.62);
    a.dot(164, 282, 22, 15, '#FF6B6B', 0.4);
    a.smile(90, 288, 48);
  }),

  object('whale', (a) => {
    const skin: Ramp = { light: '#A9CCFF', base: '#4A86F0', deep: '#2F5FC9', shade: '#25409A' };
    const pale: Ramp = { light: '#FFFFFF', base: '#E8F2FF', deep: '#BFD3F7', shade: '#8FA8DE' };
    const water: Ramp = { light: '#FFFFFF', base: '#9ADFFF', deep: '#4FB2EC', shade: '#2F7DCB' };
    // Water spout.
    form(a, limb([[194, 156, 12], [192, 104, 12], [160, 70, 13], [122, 84, 14], [114, 112, 9]]), water, 5);
    form(a, limb([[194, 156, 12], [196, 104, 12], [228, 70, 13], [266, 84, 14], [274, 112, 9]]), water, 5);
    form(a, oval(194, 44, 14, 19), water, 4);
    const body = outline([
      [28, 306], [50, 216], [122, 156], [212, 146], [296, 178], [354, 228], [396, 240], [420, 216, 0.5], [398, 182], [384, 146], [395, 127, 0.7], [422, 140], [444, 166, 0.15],
      [462, 128], [494, 112, 0.7], [502, 138], [496, 184], [468, 222, 0.5], [470, 290], [434, 368], [352, 426], [230, 448], [108, 430], [44, 376],
    ]);
    const flipper = outline([[250, 358], [298, 352], [342, 390], [362, 446], [344, 472], [300, 462], [262, 414]]);
    form(a, body, skin, 16, () => {
      const belly = outline([[0, 330], [90, 348], [190, 340], [276, 352], [350, 378], [440, 372], [420, 470, 0], [10, 480, 0]]);
      coat(a, body, belly, pale, 16);
      a.clip(belly, () => {
        for (const dy of [0, 26, 52]) a.line(`M${44 + dy * 0.8} ${370 + dy}Q${170} ${376 + dy} ${310} ${412 + dy}`, pale.shade, 6, 0.55);
        cast(a, flipper, pale.shade, { dx: 12, dy: 14, opacity: 0.45 });
      });
    });
    form(a, flipper, skin, 9);
    a.shine(106, 196, 30, 13, -34, 0.65);
    eye(a, 206, 288, 19);
    eye(a, 68, 288, 16, 0.7);
    blush(a, 233, 323, 24);
    a.smile(132, 314, 60);
  }),

  object('octopus', (a) => {
    const skin: Ramp = { light: '#DCC9FF', base: '#9B6BF2', deep: '#7443D6', shade: '#4F2AA0' };
    const cup = '#FFC2DC';
    const x = 256;
    /** One arm on each side, with suckers along its lower edge. */
    const arms = (spine: Joint[], paint: Ramp, [from, to, count]: [number, number, number]) => {
      for (const side of [1, -1]) {
        const path = spine.map(([dx, y, half]): Joint => [x - side * dx, y, half]);
        form(a, limb(path), paint, 7, () => {
          for (let i = 0; i < count; i++) {
            const { x: px, y: py, dx, dy, half } = follow(path, from + ((to - from) * i) / (count - 1));
            a.dot(px + dy * half * 0.52 * side, py - dx * half * 0.52 * side, half * 0.34, half * 0.34, cup, 0.95);
          }
          if (paint === skin) cast(a, head, skin.shade, { dx: 6, dy: 20, opacity: 0.4 });
        });
      }
    };
    const head = twin(x, [[x, 32], [x + 88, 60], [x + 134, 146], [x + 116, 236], [x + 88, 296], [x + 70, 342], [x, 358]]);
    arms([[56, 296, 34], [128, 326, 30], [194, 296, 25], [214, 232, 19], [180, 200, 14], [156, 226, 9]], far(skin, 0.5), [1.3, 4.5, 6]);
    arms([[52, 330, 32], [92, 400, 27], [134, 446, 21], [176, 448, 14], [186, 420, 9]], far(skin, 0.5), [1, 3.4, 5]);
    arms([[60, 312, 36], [124, 370, 31], [186, 382, 25], [218, 346, 17], [198, 322, 9]], skin, [1.1, 3.6, 5]);
    arms([[26, 336, 28], [30, 404, 25], [46, 456, 19], [72, 474, 11]], skin, [0.9, 2.6, 4]);
    form(a, head, skin, 15, () => {
      for (const [px, py, r] of [[318, 84, 15], [350, 118, 10], [310, 120, 7]] as const) a.dot(px, py, r, r * 0.85, skin.light, 0.7);
      for (const side of [-1, 1]) blush(a, x + side * 80, 260, 20);
    });
    a.shine(176, 104, 28, 13, -42, 0.65);
    a.eyes(x, 220, 122, 20);
    a.smile(x, 254, 48);
  }),

  object('turtle', (a) =>
    a.group('translate(0 -34)', () => {
      const skin: Ramp = { light: '#D9F29E', base: '#8ACB5C', deep: '#4FA24F', shade: '#2F7748' };
      const shell: Ramp = { light: '#D99A68', base: '#A8643C', deep: '#7F4634', shade: '#57312B' };
      const plate: Ramp = { light: '#FFD79A', base: '#E39A4E', deep: '#BC6E38', shade: '#874A35' };
      const spots = (...list: [number, number, number, number, number][]) => {
        for (const [x, y, rx, ry, turn] of list) a.dot(x, y, rx, ry, skin.deep, 0.55, turn);
      };
      const at = 'translate(118 196)';
      const head = outline([[6, -86], [66, -62], [88, -6], [66, 50], [4, 72], [-60, 60], [-88, 14], [-76, -46], [-42, -78]]);
      // Tail and far flippers.
      form(a, outline([[430, 316], [468, 326], [496, 352, 0.3], [462, 356], [420, 348]]), skin, 5);
      form(a, outline([[352, 340], [400, 346], [428, 390], [430, 424], [404, 428], [366, 390]]), far(skin), 7);
      form(a, outline([[226, 344], [272, 350], [296, 396], [292, 432], [262, 432], [222, 390]]), far(skin), 7);
      form(a, limb([[232, 306, 48], [176, 288, 44], [138, 236, 44]]), skin, 9, () => cast(a, head, skin.shade, { at, opacity: 0.45 }));
      form(a, outline([[176, 326], [300, 316], [446, 322], [456, 350], [404, 376], [304, 384], [206, 374], [172, 350]]), 'sand', 9);
      const dome = outline([[158, 328, 0.4], [172, 226], [230, 146], [310, 120], [390, 150], [444, 230], [460, 328, 0.4], [308, 344]]);
      form(a, dome, shell, 14, () => {
        const plates = ([
          [[264, 176], [310, 152], [356, 176], [358, 226], [310, 250], [262, 226]],
          [[202, 206], [252, 180], [250, 232], [230, 266], [182, 256]],
          [[418, 206], [368, 180], [370, 232], [390, 266], [438, 256]],
          [[240, 274], [260, 240], [304, 262], [304, 314], [250, 312]],
          [[380, 274], [360, 240], [316, 262], [316, 314], [370, 312]],
          [[174, 270], [228, 280], [238, 310], [166, 304]],
          [[446, 270], [392, 280], [382, 310], [454, 304]],
          [[214, 190], [250, 166], [300, 142], [260, 100], [180, 150]],
          [[406, 190], [370, 166], [320, 142], [360, 100], [440, 150]],
        ] as [number, number][][]).map((corners) => polygon(corners, 0.24));
        coat(a, dome, plates.join(''), plate, 14);
        cast(a, head, shell.shade, { at, dx: 12, opacity: 0.4 });
      });
      form(a, outline([[196, 320], [248, 330], [268, 380], [240, 438], [184, 474], [152, 456], [168, 392]]), skin, 9, () =>
        spots([222, 372, 11, 8, -20], [200, 402, 10, 7, -30], [226, 414, 8, 6, -30], [188, 436, 9, 7, -30]));
      form(a, outline([[376, 332], [424, 326], [456, 374], [474, 420], [448, 440], [400, 408]]), skin, 8, () => spots([420, 362, 9, 7, 30], [440, 394, 9, 7, 40]));
      a.shine(250, 168, 25, 10, -36, 0.6);
      a.group(at, () => {
        form(a, head, skin, 12, () => spots([30, -66, 11, 7, 18], [58, -40, 9, 7, 40], [2, -52, 8, 6, 0]));
        a.shine(-44, -46, 18, 8, -40, 0.75);
        eye(a, 24, -4, 18);
        eye(a, -52, -4, 16, 0.82);
        blush(a, 52, 30, 19);
        blush(a, -71, 28, 11, 12);
        a.smile(-14, 26, 52);
      });
    }),
  ),

  object('crab', (a) => {
    const skin: Ramp = { light: '#FFB79E', base: '#FA5F4C', deep: '#D13B47', shade: '#962850' };
    const pale: Ramp = { light: '#FFF4E2', base: '#FFDDBE', deep: '#F5AE8F', shade: '#C9765C' };
    const x = 256;
    for (const side of [1, -1]) {
      const part = (spine: Joint[]) => limb(spine.map(([dx, y, half]): Joint => [x - side * dx, y, half]));
      const legs: Joint[][] = [
        [[100, 306, 16], [170, 296, 15], [212, 330, 9], [226, 366, 2]],
        [[106, 334, 16], [174, 336, 15], [208, 378, 9], [216, 416, 2]],
        [[98, 362, 16], [158, 376, 15], [184, 420, 9], [186, 456, 2]],
        [[70, 386, 16], [122, 410, 14], [138, 450, 8], [134, 480, 2]],
      ];
      for (const leg of legs) form(a, part(leg), far(skin, 0.4), 5);
      form(a, part([[92, 288, 22], [150, 272, 21], [172, 216, 20], [170, 190, 18]]), skin, 7);
      const claw = outline([[-166, 206], [-206, 186], [-230, 134], [-214, 74], [-160, 38, 0.15], [-172, 84], [-164, 122, 0.4], [-148, 92], [-126, 58, 0.15], [-104, 104], [-112, 164], [-140, 200]]);
      form(a, move(side === 1 ? claw : flip(claw), x, 0), skin, 10);
      form(a, part([[52, 244, 12], [58, 196, 12], [62, 156, 12]]), skin, 4);
    }
    const body = twin(x, [[x, 214], [x + 84, 222], [x + 144, 270], [x + 146, 336], [x + 96, 398], [x, 416]]);
    form(a, body, skin, 15, () => {
      coat(a, body, outline([[90, 376], [170, 362], [256, 368], [342, 362], [422, 376], [400, 440], [110, 440]]), pale, 15);
      for (const side of [-1, 1]) a.dot(x + side * 94, 304, 24, 16, '#FFA9A0', 0.75);
    });
    for (const side of [-1, 1]) {
      form(a, oval(x + side * 63, 140, 35, 38), skin, 6);
      eye(a, x + side * 63, 142, 19);
    }
    a.shine(152, 260, 26, 11, -34, 0.65);
    a.smile(x, 288, 64, { open: true });
  }),

  object('dolphin', (a) => {
    const skin: Ramp = { light: '#CDEBFF', base: '#62AEEF', deep: '#3A7FCF', shade: '#2C5299' };
    const pale: Ramp = { light: '#FFFFFF', base: '#F0F7FF', deep: '#C6DBF7', shade: '#94AEDE' };
    // Far flipper.
    form(a, outline([[322, 268], [358, 272], [384, 312], [396, 352, 0.6], [364, 346], [330, 318]]), far(skin), 6);
    const body = outline([
      [492, 270], [480, 288, 0.8], [446, 294], [406, 304], [350, 316], [288, 316], [228, 334], [178, 374], [150, 410, 0.7],
      [168, 440], [172, 486, 0.5], [128, 474], [94, 446, 0.15], [58, 442], [22, 412, 0.5], [62, 392], [104, 384, 0.7],
      [112, 330], [138, 254], [188, 184], [236, 144, 0.3], [238, 102], [212, 56, 0.35], [262, 72], [306, 114, 0.5], [360, 122], [412, 150], [438, 190], [455, 223, 0.9], [482, 246],
    ]);
    const flipper = outline([[254, 270], [282, 254], [308, 274], [304, 316], [274, 356], [226, 382, 0.25], [236, 348], [244, 306]]);
    form(a, body, skin, 12, () => {
      coat(a, body, outline([[520, 270], [462, 268], [418, 260], [366, 266], [300, 268], [230, 288], [176, 334], [138, 392], [170, 430], [300, 400], [520, 330]]), pale, 12);
      cast(a, flipper, skin.shade, { dx: 9, dy: 12, opacity: 0.28 });
    });
    // Near flipper.
    form(a, flipper, skin, 8);
    a.shine(236, 176, 32, 12, -38, 0.7);
    eye(a, 396, 210, 18.5);
    blush(a, 368, 246, 21);
    a.line(trace([[478, 274], [448, 276], [420, 260], [412, 244]]), INK, 6);
  }),
];
