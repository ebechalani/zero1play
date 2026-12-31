// Pictures with five to nine dots.
import { blob, ellipse, INK, polygon, RAMPS, star } from '@zero1/art/kit.ts';
import type { DotPicture } from './define.ts';

export const EASY = {
  // Drawn in one go from tip to tip, so its line crosses itself.
  star: {
    width: 400, height: 392, scene: 'space', dots: '200,34! 306,358! 28,158! 372,158! 94,358!',
    inside: 'M172 200v16M228 200v16M178 236q22 22 44 0',
    draw(a) {
      a.solid(star(200, 214, 196, 98, 5, -90, 0.3), 'yellow', { shade: 0.08 });
      a.shine(152, 126, 11, 26, 24, 0.7);
      a.shine(94, 172, 22, 9, -14, 0.6);
      a.eyes(200, 208, 78, 13);
      a.cheeks(200, 238, 126, 17);
      a.smile(200, 232, 38, { open: true });
    },
  },
  house: {
    width: 400, height: 400, scene: 'meadow', foot: 372, dots: '200,36! 338,186! 332,374! 68,374! 62,186!',
    inside: 'M62 186H338M168 374V280q0-32 32-32t32 32V374M92 250h48v48h-48ZM260 250h48v48h-48ZM116 250v48M284 250v48M200 112a24 24 0 1 0 .1 0Z',
    draw(a) {
      a.pill(268, 62, 42, 110, 'coral', { r: 10, gloss: false });
      a.pill(260, 54, 58, 22, 'red', { r: 10 });
      a.solid('M68 170H332V360Q332 376 316 376H84Q68 376 68 360Z', 'cream', { inside: (b) => b.flat('M60 160H340V206Q200 236 60 206Z', RAMPS.cream.deep, 0.7) });
      a.solid(polygon([[200, 22], [376, 198], [24, 198]], 0.12), 'red', { shade: 0.06 });
      a.shine(140, 108, 34, 8, -45, 0.5);
      a.ring(200, 138, 27, 27, 10, 'yellow');
      a.dot(200, 138, 18, 18, '#7CC7F5');
      a.pill(168, 248, 64, 128, 'blue', { r: 30 });
      a.ball(216, 320, 6, 6, 'yellow', { gloss: false });
      for (const x of [88, 252]) {
        a.pill(x, 246, 60, 60, 'yellow', { r: 14, gloss: false });
        a.flat(`M${x + 9} 255h42v42h-42Z`, '#8FD3FF');
        a.line(`M${x + 30} 256v40M${x + 10} 276h40`, RAMPS.yellow.light, 6);
        a.shine(x + 18, 264, 7, 4, -35, 0.9);
      }
    },
  },
  heart: {
    width: 400, height: 380, scene: 'party', dots: '200,104! 292,42 368,144 200,350! 32,144 108,42',
    inside: 'M148 168v18M252 168v18M176 204q24 28 48 0',
    draw(a, line) {
      a.solid(line, 'coral', { shade: 0.08 });
      a.shine(94, 98, 34, 18, -38, 0.75);
      a.shine(62, 150, 9, 15, 10, 0.55);
      a.eyes(200, 176, 104, 15);
      a.cheeks(200, 210, 168, 20, 0.5);
      a.smile(200, 200, 46, { open: true });
    },
  },
  kite: {
    width: 360, height: 420, scene: 'sky', dots: '180,28! 318,152! 250,250 180,346! 110,250 42,152!',
    inside: 'M180 28V346M42 152H318M180 346q18 26-6 44t2 28',
    draw(a, line) {
      a.line('M180 340C196 372 150 376 170 412', RAMPS.wood.deep, 6);
      for (const [x, y, tilt, paint] of [[182, 366, 12, 'pink'], [160, 392, -14, 'turquoise']] as const) {
        a.group(`translate(${x} ${y}) rotate(${tilt})`, () => {
          a.solid(polygon([[0, 0], [-28, -14], [-28, 14]], 0.2), paint);
          a.solid(polygon([[0, 0], [28, -14], [28, 14]], 0.2), paint);
        });
      }
      a.solid(line, 'yellow', {
        inside: (b) => {
          b.flat('M180 0H400V152H180Z', b.volume('coral'));
          b.flat('M180 152H400V400H180Z', b.volume('turquoise'));
          b.flat('M0 152H180V400H0Z', b.volume('purple'));
          b.flat('M0 0H180V152H0Z', b.volume('yellow'));
          b.flat('M180 360L330 150L360 360Z', INK, 0.12);
          b.line('M180 20V350M40 152H320', '#FFFFFF', 8, 0.9);
        },
      });
      a.shine(118, 108, 22, 8, -42, 0.75);
      a.ball(180, 152, 13, 13, 'cream');
    },
  },
  'ice-cream': {
    width: 320, height: 420, scene: 'party', dots: '160,34 272,132 238,226! 160,392! 82,226! 48,132',
    inside: 'M82 226q20 30 40-4q18 38 40 6q20 28 38-4q20 28 38 2M124 130v14M196 130v14M142 160q18 20 36 0M112 280L200 320M208 280L120 320',
    draw(a) {
      a.solid(polygon([[72, 206], [248, 206], [160, 404]], 0.1), 'wood', {
        inside: (b) => {
          for (let i = -4; i < 8; i++) b.line(`M${i * 38} 200l130 220M${i * 38 + 120} 200l-130 220`, RAMPS.wood.deep, 6, 0.55);
        },
      });
      a.solid(blob([[160, 30], [250, 66], [274, 142], [262, 204], [232, 232], [204, 206], [176, 246], [146, 210], [112, 236], [58, 204], [46, 142], [70, 66]], 0.9), 'pink', { shade: 0.08 });
      a.shine(98, 88, 26, 14, -40, 0.75);
      a.ball(178, 34, 25, 25, 'red');
      for (const [x, y, tilt, color] of [[126, 60, 30, '#FBBF24'], [206, 92, -30, '#14B8A6'], [84, 146, 70, '#8B5CF6'], [236, 142, 20, '#FBBF24'], [160, 82, 80, '#FFFFFF'], [104, 190, -20, '#14B8A6'], [216, 190, 60, '#FFFFFF']] as const) a.dot(x, y, 4, 10, color, 1, tilt);
      a.eyes(160, 136, 76, 12);
      a.cheeks(160, 162, 122, 15);
      a.smile(160, 156, 34);
    },
  },
  moon: {
    width: 380, height: 400, scene: 'space', dots: '262,30! 112,62 40,200 112,338 262,370! 172,274 172,126',
    inside: 'M86 192q14 14 28 0M112 240q14 14 30 2M96 104a14 14 0 1 0 .1 0ZM140 306a16 16 0 1 0 .1 0Z',
    draw(a, line) {
      a.solid(line, 'yellow', {
        shade: 0.09,
        inside: (b) => {
          for (const [x, y, r] of [[96, 118, 17], [168, 336, 14], [110, 300, 20]] as const) b.dot(x, y, r, r * 0.92, RAMPS.yellow.deep, 0.45);
        },
      });
      a.shine(76, 150, 9, 26, 18, 0.7);
      a.line('M88 192q15 15 30 0', INK, 7);
      a.dot(82, 222, 14, 10, '#FF6B6B', 0.5);
      a.line('M116 236q14 12 30 2', INK, 7);
      for (const [x, y, r] of [[268, 196, 27], [324, 116, 15], [318, 280, 17]] as const) a.solid(star(x, y, r, r * 0.5), 'cream');
    },
  },
  apple: {
    width: 400, height: 410, scene: 'party', dots: '200,108! 292,82 366,182 316,328 200,372 84,328 34,182 108,82',
    inside: 'M204 74q2-20 16-32M212 62q16-36 66-34q-16 42-66 34M152 206v18M248 206v18M178 240q22 26 44 0',
    draw(a) {
      a.tube('M200 120C196 88 204 62 224 40', 17, 'bark');
      a.solid('M216 72C236 28 294 18 336 42C318 88 262 102 216 72Z', 'leaf', { inside: (b) => b.line('M228 70C260 66 288 56 318 46', RAMPS.leaf.deep, 5, 0.6) });
      a.solid('M200 108C236 74 308 66 344 126C384 200 344 330 272 372C240 390 220 374 200 374C180 374 160 390 128 372C56 330 16 200 56 126C92 66 164 74 200 108Z', 'red', { shade: 0.08, inside: (b) => b.dot(200, 100, 58, 24, RAMPS.red.deep, 0.55) });
      a.shine(96, 148, 19, 34, 30, 0.75);
      a.shine(72, 206, 7, 13, 12, 0.55);
      a.eyes(200, 214, 96, 14);
      a.cheeks(200, 246, 156, 19, 0.6);
      a.smile(200, 238, 42, { open: true });
    },
  },
  mushroom: {
    width: 400, height: 400, scene: 'meadow', foot: 366, dots: '200,30 318,82 372,206! 262,226! 276,364! 124,364! 138,226! 28,206! 82,82',
    inside: 'M138 226H262M200 60a28 22 0 1 0 .1 0ZM104 110a22 20 0 1 0 .1 0ZM298 112a22 20 0 1 0 .1 0ZM202 152a24 18 0 1 0 .1 0ZM172 274v14M228 274v14M186 304q14 16 28 0',
    draw(a) {
      a.solid('M142 200H258Q258 290 282 344Q286 370 256 372H144Q114 370 118 344Q142 290 142 200Z', 'cream', { inside: (b) => b.flat('M100 180H300V238Q200 262 100 238Z', RAMPS.cream.deep, 0.75) });
      a.solid('M200 28C312 28 380 124 380 194C380 226 352 232 326 230C246 222 154 222 74 230C48 232 20 226 20 194C20 124 88 28 200 28Z', 'red', {
        shade: 0.08,
        inside: (b) => {
          for (const [x, y, rx, ry] of [[204, 74, 34, 24], [104, 126, 27, 24], [300, 130, 28, 25], [202, 166, 30, 24], [52, 190, 17, 19], [350, 192, 17, 19]] as const) b.dot(x, y, rx, ry, '#FFFFFF', 0.95);
        },
      });
      a.shine(116, 70, 30, 12, -34, 0.7);
      a.eyes(200, 280, 58, 11);
      a.cheeks(200, 304, 96, 13);
      a.smile(200, 300, 28);
    },
  },
  boat: {
    width: 420, height: 400, scene: 'water', foot: 332, dots: '206,30! 330,232! 392,262! 322,362! 98,362! 28,262! 88,232!',
    inside: 'M206 30V262M28 262H392M140 296a16 16 0 1 0 .1 0ZM210 296a16 16 0 1 0 .1 0ZM280 296a16 16 0 1 0 .1 0Z',
    draw(a) {
      a.pill(200, 26, 13, 246, 'wood', { gloss: false });
      a.solid(polygon([[222, 48], [222, 240], [344, 240]], 0.1), 'coral');
      a.solid(polygon([[190, 84], [190, 240], [76, 240]], 0.1), 'cream');
      a.shine(160, 168, 7, 26, 32, 0.7);
      a.solid('M206 12L258 26L206 42Z', 'yellow');
      a.solid('M26 254H394Q402 256 396 270L338 354Q328 368 310 368H110Q92 368 82 354L24 270Q18 256 26 254Z', 'blue', { shade: 0.1, inside: (b) => b.flat('M0 254H420V280H0Z', '#FFFFFF', 0.92) });
      for (const x of [140, 210, 280]) {
        a.ring(x, 318, 20, 20, 8, 'yellow');
        a.dot(x, 318, 12, 12, '#BDE6FF');
      }
      a.shine(76, 306, 17, 7, 40, 0.5);
    },
  },
  fish: {
    width: 420, height: 320, scene: 'deep', dots: '30,166 122,60 244,72 306,138! 392,60! 392,264! 306,190! 244,252 122,268',
    inside: 'M92 136v18M44 196q18 14 36 4M150 64q36 100 0 204M190 54q40 108 0 220M208 176q40-14 52 14q-26 22-52-14Z',
    draw(a) {
      a.solid('M286 164C322 130 344 84 388 50C410 44 412 62 406 82Q388 162 406 244C412 266 408 282 388 274C344 240 322 200 286 164Z', 'coral', { inside: (b) => b.line('M336 132L384 92M330 164H378M336 196L384 236', RAMPS.coral.deep, 7, 0.5) });
      a.solid('M150 66C168 28 214 14 254 26C252 54 246 72 226 84Z', 'coral');
      a.solid(blob([[26, 166], [70, 90], [164, 48], [256, 78], [318, 164], [256, 246], [164, 278], [70, 242]], 0.95), 'orange', {
        shade: 0.08,
        inside: (b) => {
          b.flat('M150 30Q200 164 150 300H188Q238 164 188 30Z', '#FFFFFF', 0.92);
          b.flat('M240 40Q284 164 240 290H266Q312 164 266 40Z', '#FFFFFF', 0.92);
        },
      });
      a.solid('M150 184C190 172 220 184 226 206C204 230 166 226 150 184Z', 'coral');
      a.shine(92, 98, 28, 11, -32, 0.7);
      a.dot(92, 146, 17, 21, INK);
      a.dot(86, 138, 6, 7, '#FFFFFF');
      a.dot(114, 190, 16, 11, '#FF6B6B', 0.5);
      a.line('M46 194Q60 210 80 204', INK, 7);
    },
  },
  umbrella: {
    width: 400, height: 410, scene: 'sky', dots: '200,42 326,94 378,220! 292,190 200,220! 108,190 22,220! 74,94',
    inside: 'M200 42Q128 110 108 190M200 42Q272 110 292 190M200 220V350q0 40 32 40t32-36',
    draw(a) {
      a.tube('M200 200V346C200 396 262 396 262 350', 17, 'wood');
      a.pill(191, 20, 18, 40, 'yellow');
      const cover = 'M200 40C316 40 384 142 384 214C384 228 372 230 364 220C344 190 280 190 262 220Q254 228 246 218C230 198 170 198 154 218Q146 228 138 220C120 190 56 190 36 220C28 230 16 228 16 214C16 142 84 40 200 40Z';
      a.solid(cover, 'purple', {
        shade: 0.06,
        inside: (b) => {
          b.flat('M200 34C150 80 134 150 142 240H258C266 150 250 80 200 34Z', b.volume('yellow'));
          b.flat('M200 34C110 60 60 130 20 240H60C80 150 130 80 200 34Z', b.volume('pink'));
          b.flat('M200 34C290 60 340 130 380 240H340C320 150 270 80 200 34Z', b.volume('pink'));
        },
      });
      a.shine(112, 100, 34, 11, -38, 0.65);
    },
  },
  zero: {
    width: 380, height: 410, scene: 'space', dots: '190,36 298,84 342,206 298,328 190,376 82,328 38,206 82,84',
    inside: 'M190 92a88 112 0 1 0 .1 0ZM156 186v24M224 186v24M160 246q30 30 60 0',
    draw(a) {
      a.tube('M190 44V22', 11, 'blue');
      a.ball(190, 18, 15, 15, 'yellow');
      a.ball(140, 380, 36, 19, 'blue', { gloss: false });
      a.ball(240, 380, 36, 19, 'blue', { gloss: false });
      a.ring(190, 206, 156, 172, 62, { light: '#7DE8DA', base: '#2F7BEF', deep: '#1B46B8', shade: '#1E2F86' });
      a.solid(ellipse(190, 206, 98, 114), 'ink', { shade: 0.05 });
      a.shine(144, 134, 26, 10, -40, 0.35);
      for (const x of [152, 228]) a.dot(x, 196, 14, 19, '#8FF5E6');
      a.line('M160 246Q190 276 220 246', '#8FF5E6', 11);
    },
  },
} satisfies Record<string, DotPicture>;
