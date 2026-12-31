// Pictures with eighteen to thirty dots.
import { INK, polygon, RAMPS, roundRect } from '@zero1/art/kit.ts';
import type { DotPicture } from './define.ts';

const ELEPHANT = { light: '#DCE6FF', base: '#9DB2EA', deep: '#6E82C8', shade: '#4C5CA0' };

export const HARD = {
  snowman: {
    width: 340, height: 430, scene: 'snow', foot: 398, dots: '126,24! 214,24! 218,86! 264,102! 244,158 224,198! 280,240 256,292! 314,344 270,406! 170,414 70,406! 26,344 84,292! 60,240 116,198! 96,158 76,102! 122,86!',
    inside: 'M96 98H244M116 198Q170 220 224 198M84 292Q170 316 256 292M142 128v14M196 128v14M170 146l44 12l-44 6ZM150 176q18 14 36 0M170 242a9 9 0 1 0 .1 0ZM170 330a9 9 0 1 0 .1 0Z',
    draw(a) {
      a.tube('M262 236Q300 226 322 192M308 208L330 214', 10, 'bark', { gloss: false });
      a.tube('M78 236Q40 226 18 192M32 208L10 214', 10, 'bark', { gloss: false });
      a.ball(170, 338, 146, 80, 'snow', { gloss: false, shade: 0.09 });
      a.ball(170, 238, 110, 72, 'snow', { gloss: false, shade: 0.09 });
      a.ball(170, 146, 80, 68, 'snow', { gloss: false, shade: 0.09 });
      a.shine(66, 306, 22, 10, -40, 0.95);
      for (const y of [252, 304, 352]) a.ball(170, y, 11, 11, 'ink');
      a.pill(92, 184, 156, 30, 'red', { gloss: false });
      a.pill(196, 196, 34, 74, 'red', { gloss: false, rotate: -10 });
      a.solid('M124 30Q124 18 136 18H204Q216 18 216 30L220 96H120Z', 'purple', { shade: 0.09, inside: (b) => b.flat('M100 66H240V88H100Z', RAMPS.yellow.base) });
      a.pill(72, 84, 196, 26, 'purple');
      a.eyes(170, 134, 62, 9);
      a.cheeks(170, 158, 98, 12);
      a.solid('M164 140Q172 136 178 142L226 156Q200 164 172 158Q160 152 164 140Z', 'orange');
      a.smile(168, 170, 30);
    },
  },
  butterfly: {
    width: 430, height: 390, scene: 'sky', dots: '215,112! 284,44 372,30 412,106 376,184 316,206! 384,262 350,342 268,336 215,268! 162,336 80,342 46,262 114,206! 54,184 18,106 58,30 146,44',
    inside: 'M215 112a22 30 0 0 1 22 30V240a22 30 0 0 1-44 0V142a22 30 0 0 1 22-30ZM210 112q-10-50-44-74M220 112q10-50 44-74M340 70a34 34 0 1 0 .1 0ZM90 70a34 34 0 1 0 .1 0ZM318 262a26 26 0 1 0 .1 0ZM112 262a26 26 0 1 0 .1 0Z',
    draw(a) {
      a.tube('M208 92C200 60 184 44 164 34M222 92C230 60 246 44 266 34', 7, 'ink', { gloss: false });
      for (const flip of [1, -1]) {
        a.group(`translate(215 0) scale(${flip} 1)`, () => {
          a.solid('M6 196C52 182 128 196 164 246C186 294 152 356 104 352C52 346 18 284 6 226Z', 'pink', { inside: (b) => { b.dot(108, 292, 34, 32, RAMPS.yellow.base); b.dot(108, 292, 16, 15, '#FFFFFF', 0.9); } });
          a.solid('M6 122C36 62 110 16 162 24C210 36 212 118 176 168C138 214 48 220 6 190Z', 'purple', { inside: (b) => { b.dot(132, 96, 40, 38, RAMPS.turquoise.base); b.dot(132, 96, 20, 19, '#FFFFFF', 0.9); b.dot(62, 156, 17, 16, RAMPS.pink.base); } });
          a.shine(flip * 66, 74, 18, 7, flip * -40, 0.55);
        });
      }
      a.pill(194, 120, 42, 180, 'yellow', { gloss: false, inside: (b) => { for (const y of [186, 220, 254]) b.line(`M184 ${y}q30 12 62 0`, RAMPS.yellow.deep, 9, 0.75); } });
      a.ball(215, 112, 36, 34, 'yellow', { gloss: false });
      a.shine(200, 92, 9, 5, -36, 0.7);
      a.eyes(215, 110, 34, 7);
      a.smile(215, 122, 18);
      for (const x of [164, 266]) a.ball(x, 33, 10, 10, 'coral');
    },
  },
  lighthouse: {
    width: 330, height: 430, scene: 'water', foot: 384, dots: '165,22! 218,78! 204,132! 246,152! 218,196! 232,264 246,330! 308,354 312,406! 228,410 102,410 18,406! 22,354 84,330! 98,264 112,196! 84,152! 126,132! 112,78!',
    inside: 'M112 78H218M126 132H204M112 196H218M104 236H226M90 300H240M84 330Q165 312 246 330M165 90v36M146 330V296a19 19 0 0 1 38 0V330',
    draw(a) {
      a.solid('M118 156H212L250 372H80Z', 'snow', {
        inside: (b) => {
          for (const y of [186, 266, 346]) b.flat(`M40 ${y}Q165 ${y + 22} 290 ${y}V${y + 38}Q165 ${y + 60} 40 ${y + 38}Z`, b.volume('red'));
        },
      });
      a.pill(126, 74, 78, 78, 'yellow', { r: 12, gloss: false });
      a.shine(146, 92, 6, 14, 10, 0.9);
      a.line('M165 78V150', RAMPS.yellow.deep, 6, 0.7);
      a.solid(polygon([[165, 14], [226, 84], [104, 84]], 0.14), 'red');
      a.ball(165, 18, 11, 11, 'yellow');
      a.pill(78, 140, 174, 26, 'blue', { r: 12 });
      a.pill(144, 236, 42, 56, 'blue', { r: 20 });
      a.solid('M12 412C4 368 34 336 74 350C92 322 142 322 160 346C188 322 240 324 254 348C294 338 326 370 318 412Q316 420 306 420H24Q14 420 12 412Z', 'metal', { shade: 0.1 });
      a.shine(52, 366, 16, 7, -28, 0.7);
      a.shine(214, 350, 15, 6, -24, 0.7);
    },
  },
  rabbit: {
    width: 340, height: 430, scene: 'meadow', foot: 402, dots: '106,26 142,82 148,150! 192,150! 198,82 234,26 258,92 250,164 284,216 252,276! 294,340 286,406! 170,412 54,406! 46,340 88,276! 56,216 90,164 82,92',
    inside: 'M116 192v18M224 192v18M158 224h24l-12 12ZM170 236q-2 16-24 10M170 236q2 16 24 10M108 70q-14 40 4 76M232 70q14 40-4 76M170 310q-22 40 0 76q22-36 0-76M150 296h40',
    draw(a) {
      for (const [x, tilt] of [[116, -8], [224, 8]] as const) {
        a.pill(x - 34, 18, 68, 176, 'snow', { gloss: false, rotate: tilt, inside: (b) => b.dot(x, 104, 17, 62, '#FFB6D2') });
      }
      a.ball(272, 372, 34, 32, 'snow', { gloss: false });
      a.solid('M170 254C246 254 296 312 296 372Q296 412 256 412H84Q44 412 44 372C44 312 94 254 170 254Z', 'snow', { shade: 0.09, inside: (b) => b.dot(170, 366, 64, 62, '#FFFFFF') });
      a.ball(112, 398, 46, 22, 'snow', { gloss: false });
      a.ball(228, 398, 46, 22, 'snow', { gloss: false });
      a.ball(170, 212, 114, 80, 'snow', { gloss: false, shade: 0.09 });
      a.eyes(170, 200, 104, 14);
      a.cheeks(170, 232, 160, 18, 0.45);
      a.flat('M157 220Q170 213 183 220Q181 232 170 235Q159 232 157 220Z', '#FF6B9A');
      a.pill(159, 246, 22, 20, 'cream', { r: 5, gloss: false });
      a.line('M170 236C168 250 154 251 148 243M170 236C172 250 186 251 192 243', INK, 5.5);
      a.solid('M170 292C158 302 150 338 170 386C190 338 182 302 170 292Z', 'orange');
      a.solid('M170 300C154 294 148 280 152 268C164 270 168 276 170 284C172 276 176 270 188 268C192 280 186 294 170 300Z', 'leaf');
      a.ball(134, 334, 25, 18, 'snow', { gloss: false });
      a.ball(206, 334, 25, 18, 'snow', { gloss: false });
    },
  },
  airplane: {
    width: 420, height: 420, scene: 'sky', dots: '210,22 246,82 250,152! 326,200! 400,252! 394,300! 322,276! 250,256! 240,328! 308,386! 210,376! 112,386! 180,328! 170,256! 98,276! 26,300! 20,252! 94,200! 170,152! 174,82',
    inside: 'M180 88q30 14 60 0M210 300V376M200 130v12M220 130v12M200 164v12M220 164v12M200 198v12M220 198v12M80 214h30v56h-30ZM310 214h30v56h-30Z',
    draw(a) {
      a.solid('M240 146L396 246Q408 256 404 272L400 296Q396 308 382 304L236 262Z', 'red');
      a.solid('M180 146L24 246Q12 256 16 272L20 296Q24 308 38 304L184 262Z', 'red');
      a.solid('M232 320L308 372Q316 380 310 390Q306 396 296 394L210 374L124 394Q114 396 110 390Q104 380 112 372L188 320Z', 'red');
      for (const x of [98, 322]) a.pill(x - 17, 196, 34, 72, 'metal');
      a.solid('M210 16C246 34 256 84 254 146C252 230 242 312 226 372Q210 392 194 372C178 312 168 230 166 146C164 84 174 34 210 16Z', 'snow', { shade: 0.09 });
      a.solid('M210 46C232 52 240 72 240 92Q210 104 180 92C180 72 188 52 210 46Z', 'sky');
      a.shine(194, 68, 10, 5, -30, 0.9);
      for (const y of [132, 164, 196, 228]) for (const x of [190, 230]) a.dot(x, y, 7, 9, '#56AEEF');
      a.pill(202, 300, 16, 92, 'red', { gloss: false });
      a.shine(178, 142, 4, 26, 2, 0.9);
    },
  },
  train: {
    width: 440, height: 330, scene: 'meadow', foot: 302, dots: '86,54! 154,54! 142,128! 194,98 244,128! 236,40! 416,40! 400,110! 402,180 404,252! 352,306 298,264! 252,300 204,264! 156,300 110,264! 22,292! 58,220! 44,166 98,128!',
    inside: 'M98 128H244M244 128V244M58 220H404M264 88h110v80h-110ZM156 236a34 34 0 1 0 .1 0ZM250 236a34 34 0 1 0 .1 0ZM352 216a44 44 0 1 0 .1 0ZM150 128V220',
    draw(a) {
      a.solid('M94 134L80 62Q76 46 92 46H148Q164 46 160 62L146 134Z', 'ink', { inside: (b) => b.flat('M60 46H180V68H60Z', RAMPS.yellow.base) });
      a.solid('M160 136C160 104 176 92 194 92C212 92 228 104 228 136Z', 'yellow');
      a.solid('M66 210L112 210V276H26Q14 276 20 264Z', 'yellow', { inside: (b) => b.line('M60 214L46 280M84 210L78 280', RAMPS.yellow.deep, 7, 0.7) });
      a.pill(38, 122, 236, 116, 'red', { r: 50, gloss: false });
      a.shine(90, 142, 34, 7, 0, 0.6);
      a.line('M150 124V236M210 124V236', RAMPS.yellow.base, 10);
      a.ball(62, 176, 26, 42, 'cream', { gloss: false });
      a.pill(244, 64, 156, 196, 'blue', { r: 18, gloss: false });
      a.pill(266, 92, 112, 78, 'yellow', { r: 16, gloss: false });
      a.flat(roundRect(276, 102, 92, 58, 9), '#8FD3FF');
      a.line('M290 146L318 112M310 152L340 114', '#FFFFFF', 7, 0.7);
      a.pill(224, 30, 200, 38, 'coral', { r: 18 });
      a.pill(96, 226, 306, 34, 'ink', { r: 12, gloss: false });
      for (const [x, r] of [[156, 38], [250, 38], [350, 52]] as const) {
        a.ball(x, 306 - r, r, r, 'ink', { gloss: false });
        a.ring(x, 306 - r, r * 0.76, r * 0.76, r * 0.24, 'red');
        a.ball(x, 306 - r, r * 0.24, r * 0.24, 'yellow', { gloss: false });
      }
      a.line('M156 268H352', RAMPS.metal.base, 9);
    },
  },
  turtle: {
    width: 440, height: 310, scene: 'deep', dots: '60,98 106,112 136,154! 172,92 242,50 320,76 370,142 388,198! 428,226! 370,238! 368,286! 306,286! 292,242! 224,244! 206,286! 144,286! 138,232! 82,212 32,186 18,138',
    inside: 'M136 154Q120 200 138 232H388M48 132v16M30 170q14 14 32 10M250 74l32 18v36l-32 18l-32-18v-36ZM176 130l24 14v28l-24 14l-24-14v-28ZM326 130l24 14v28l-24 14l-24-14v-28Z',
    draw(a) {
      a.solid('M368 186C396 190 422 208 434 226Q430 238 410 238H350Z', 'leaf');
      a.pill(140, 208, 70, 86, 'leaf', { r: 26, gloss: false });
      a.pill(302, 208, 70, 86, 'leaf', { r: 26, gloss: false });
      a.pill(96, 138, 90, 82, 'leaf', { gloss: false });
      a.ball(74, 154, 60, 60, 'leaf', { gloss: false });
      a.solid('M130 236C120 140 170 44 250 44C332 44 386 140 390 226Q388 252 362 252H154Q132 254 130 236Z', 'orange', {
        shade: 0.08,
        inside: (b) => {
          for (const [x, y, r] of [[250, 108, 36], [174, 152, 29], [330, 158, 30], [250, 192, 32]] as const) b.flat(polygon(Array.from({ length: 6 }, (_, i): [number, number] => [x + Math.cos((i * Math.PI) / 3) * r, y + Math.sin((i * Math.PI) / 3) * r]), 0.2), RAMPS.orange.deep, 0.75);
          b.flat('M100 226Q260 250 410 220V270H100Z', RAMPS.yellow.base);
        },
      });
      a.shine(190, 88, 25, 10, -42, 0.7);
      a.dot(56, 146, 11, 14, INK);
      a.dot(52, 140, 4.5, 5, '#FFFFFF');
      a.dot(84, 172, 13, 9, '#FF6B6B', 0.45);
      a.line('M30 172Q44 188 62 184', INK, 6);
      a.shine(56, 112, 13, 6, -36, 0.6);
    },
  },
  octopus: {
    width: 430, height: 410, scene: 'deep', dots: '215,28 302,60 346,140 316,228! 392,244 408,318! 334,302! 336,376 282,388 262,322! 240,392 190,392 168,322! 148,388 94,376 96,302! 22,318! 38,244 114,228! 84,140 128,60',
    inside: 'M154 144v24M276 144v24M186 190q29 34 58 0M114 228Q215 288 316 228',
    draw(a) {
      const arm = (d: string) => a.tube(d, 42, 'purple', { gloss: false });
      arm('M290 230C336 246 376 244 388 300');
      arm('M140 230C94 246 54 244 42 300');
      arm('M264 250C294 288 306 318 308 366');
      arm('M166 250C136 288 124 318 122 366');
      a.tube('M215 250V372', 50, 'purple', { gloss: false });
      for (const [x, y] of [[388, 276], [42, 276], [302, 326], [128, 326], [215, 322], [215, 354], [308, 354], [122, 354]] as const) a.dot(x, y, 8, 6, RAMPS.purple.light, 0.9);
      a.solid('M215 24C300 24 350 84 346 158C344 214 316 262 215 262C114 262 86 214 84 158C80 84 130 24 215 24Z', 'purple', {
        shade: 0.08,
        inside: (b) => { b.dot(284, 72, 20, 15, RAMPS.purple.deep, 0.4, 30); b.dot(312, 116, 12, 11, RAMPS.purple.deep, 0.4); },
      });
      a.shine(138, 84, 30, 14, -42, 0.65);
      a.eyes(215, 158, 122, 19);
      a.cheeks(215, 198, 190, 21, 0.55);
      a.smile(215, 192, 50, { open: true });
    },
  },
  elephant: {
    width: 440, height: 370, scene: 'meadow', foot: 338, dots: '128,38 200,54 276,46 356,80 404,158 412,250 402,346! 318,346! 304,270! 240,270! 230,346! 152,346! 146,262 112,222! 106,298 62,348 16,324! 50,286 46,214 28,138 62,68',
    inside: 'M92 118v18M148 70c60-34 118 0 116 64c0 60-40 98-80 86c-40-14-50-50-48-86c0-28 4-48 12-64M112 222q-20 24-50 18M44 244h34M50 272h32M168 338v8M192 338v8M340 338v8M364 338v8',
    draw(a, line) {
      a.tube('M402 150C426 168 430 204 422 232', 11, ELEPHANT, { gloss: false });
      a.solid(line, ELEPHANT, {
        shade: 0.07,
        inside: (b) => {
          for (const y of [240, 266, 292]) b.line(`M42 ${y}q18 10 40 4`, ELEPHANT.deep, 6, 0.6);
          for (const x of [168, 192, 214, 334, 358, 382]) b.dot(x, 346, 10, 9, '#FFFFFF', 0.9);
        },
      });
      a.shine(312, 78, 34, 9, 14, 0.5);
      a.solid('M148 70C196 38 262 66 264 134C266 196 226 232 184 220C148 208 134 170 136 134Z', ELEPHANT, { shade: 0.1, inside: (b) => b.dot(202, 142, 42, 58, '#FFB6D2', 0.85, 8) });
      a.dot(92, 130, 13, 16, INK);
      a.dot(87, 124, 5, 5.5, '#FFFFFF');
      a.dot(104, 166, 16, 11, '#FF6B6B', 0.45);
      a.solid('M108 208C100 232 78 244 60 240Q56 230 66 224C80 220 88 212 90 198Z', 'cream');
      a.shine(78, 74, 22, 9, -40, 0.6);
    },
  },
  cactus: {
    width: 360, height: 430, scene: 'meadow', foot: 404, dots: '180,26 224,58 228,128 228,200! 266,188! 288,122 332,146 322,226 236,264! 270,306! 248,408! 112,408! 90,306! 126,284! 60,264 26,196 64,154 94,214! 134,212! 132,128 136,58',
    inside: 'M90 306H270M160 142v14M200 142v14M166 172q14 16 28 0M156 60v50M204 60v50M112 370l22-20l22 20l22-20l22 20l22-20l22 20M136 220q40 30 90-8',
    draw(a) {
      a.tube('M190 226H262Q302 226 302 186V150', 54, 'leaf', { gloss: false });
      a.tube('M170 244H98Q58 244 58 204V184', 50, 'leaf', { gloss: false });
      a.pill(130, 22, 100, 300, 'leaf', { gloss: false, inside: (b) => b.line('M156 60V320M204 60V320', RAMPS.leaf.deep, 8, 0.4) });
      for (const [x, y] of [[180, 92], [180, 222], [146, 250], [216, 262], [302, 160], [60, 212], [272, 226], [98, 246]] as const) a.line(`M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12`, '#FFFFFF', 4, 0.85);
      a.shine(152, 64, 7, 24, 8, 0.6);
      for (let i = 0; i < 5; i++) a.ball(180 + Math.cos((i * 2 * Math.PI) / 5 - 1.57) * 17, 28 + Math.sin((i * 2 * Math.PI) / 5 - 1.57) * 14, 13, 12, 'pink', { gloss: false });
      a.ball(180, 28, 9, 9, 'yellow', { gloss: false });
      a.eyes(180, 150, 48, 10);
      a.cheeks(180, 174, 74, 11, 0.5);
      a.smile(180, 170, 26);
      a.solid('M98 316H262L246 402Q244 414 230 414H130Q116 414 114 402Z', 'orange', { shade: 0.09, inside: (b) => b.line('M100 372L120 354L140 372L160 354L180 372L200 354L220 372L240 354L260 372', '#FFFFFF', 8, 0.85) });
      a.pill(80, 292, 200, 38, 'orange', { r: 16 });
    },
  },
  robot: {
    width: 390, height: 430, scene: 'space', dots: '195,46 278,58! 284,150! 232,186! 308,200! 366,242 370,318! 316,304! 304,356! 284,410! 220,410! 195,356! 170,410! 106,410! 86,356! 74,304! 20,318! 24,242 82,200! 158,186! 106,150! 112,58!',
    inside: 'M130 70h130v70h-130ZM166 92v20M224 92v20M178 124q17 12 34 0M134 228h122v84h-122ZM162 246a10 10 0 1 0 .1 0ZM196 246a10 10 0 1 0 .1 0ZM150 292h90M195 46V20M86 356H304M74 304V230M316 304V230',
    draw(a) {
      a.tube('M195 50V26', 10, 'metal');
      a.ball(195, 20, 16, 16, 'red');
      a.pill(168, 146, 54, 60, 'metal', { r: 10, gloss: false });
      for (const flip of [1, -1]) {
        a.group(`translate(195 0) scale(${flip} 1)`, () => {
          a.tube('M108 226Q148 226 152 276', 34, 'metal', { gloss: false });
          a.ball(152, 296, 28, 28, 'orange', { gloss: false });
          a.dot(152, 314, 12, 15, RAMPS.orange.deep, 0.75);
          a.pill(26, 340, 54, 50, 'metal', { r: 12, gloss: false });
          a.pill(16, 376, 78, 38, 'orange', { r: 18, gloss: false });
        });
      }
      a.pill(84, 190, 222, 168, 'turquoise', { r: 44, gloss: false, shade: 0.09 });
      a.shine(118, 220, 20, 8, -40, 0.6);
      a.pill(134, 228, 122, 84, 'cream', { r: 22, gloss: false });
      a.ball(166, 256, 13, 13, 'red');
      a.ball(200, 256, 13, 13, 'yellow');
      a.line('M156 290H232', RAMPS.metal.deep, 9);
      a.ball(232, 256, 9, 9, 'leaf', { gloss: false });
      a.pill(92, 74, 28, 56, 'orange', { gloss: false });
      a.pill(270, 74, 28, 56, 'orange', { gloss: false });
      a.pill(108, 46, 174, 114, 'turquoise', { r: 42, gloss: false, shade: 0.09 });
      a.solid(roundRect(128, 64, 134, 78, 30), 'ink', { shade: 0.05 });
      a.shine(150, 80, 14, 6, -30, 0.35);
      for (const x of [166, 224]) a.dot(x, 98, 12, 15, '#8FF5E6');
      a.line('M178 120Q195 132 212 120', '#8FF5E6', 7);
    },
  },
  dinosaur: {
    width: 440, height: 380, scene: 'meadow', foot: 346, dots: '42,190 94,180! 100,118! 148,144! 162,68! 202,114! 230,36! 260,114! 300,66! 314,144! 362,118! 358,192! 402,220 430,276! 376,270 362,312! 364,356! 298,356! 286,302! 222,308 160,302! 156,356! 90,356! 86,290 46,274 14,234',
    inside: 'M94 180Q120 172 148 144Q200 96 260 114Q300 118 314 144Q340 170 358 192M60 212v16M22 246q18 14 40 8M176 160a14 14 0 1 0 .1 0ZM228 136a18 18 0 1 0 .1 0ZM282 168a14 14 0 1 0 .1 0ZM86 290Q180 270 286 302',
    draw(a) {
      for (const [x, y, tilt, s] of [[114, 142, -34, 0.95], [172, 114, -16, 1], [230, 92, 0, 1.18], [292, 112, 18, 1], [344, 148, 38, 0.95]] as const) {
        a.group(`translate(${x} ${y}) rotate(${tilt}) scale(${s})`, () => a.solid(polygon([[0, -54], [36, -4], [24, 40], [-24, 40], [-36, -4]], 0.2), 'orange', { shade: 0.09 }));
      }
      a.pill(92, 260, 66, 102, 'leaf', { r: 24, gloss: false });
      a.pill(298, 260, 66, 102, 'leaf', { r: 24, gloss: false });
      a.solid('M76 186C104 178 116 168 140 148C184 104 278 98 326 148C360 186 410 206 434 270Q438 286 420 284C390 280 372 272 356 286C320 318 140 324 112 296C96 280 70 284 44 276C14 266 8 232 20 212C32 192 54 188 76 186Z', 'leaf', {
        shade: 0.09,
        inside: (b) => {
          b.flat('M20 256C90 262 120 268 200 268C290 268 340 262 380 254V340H20Z', RAMPS.lime.light, 0.85);
          for (const [x, y, r] of [[176, 172, 16], [226, 148, 20], [282, 176, 17], [240, 210, 12], [338, 212, 11]] as const) b.dot(x, y, r, r * 0.9, RAMPS.leaf.deep, 0.45);
        },
      });
      a.shine(168, 140, 24, 9, -34, 0.55);
      for (const x of [108, 126, 144, 314, 332, 350]) a.dot(x, 356, 7, 6, '#FFFFFF', 0.9);
      a.dot(64, 218, 11, 14, INK);
      a.dot(60, 212, 4.5, 5, '#FFFFFF');
      a.dot(90, 240, 14, 9, '#FF6B6B', 0.5);
      a.line('M24 246Q42 260 64 254', INK, 6);
    },
  },
  castle: {
    width: 440, height: 420, scene: 'meadow', foot: 388, dots: '36,390! 36,308! 36,228! 78,116! 120,228! 124,272! 168,272! 166,198! 166,126! 220,24! 274,126! 274,198! 272,272! 316,272! 320,228! 362,116! 404,228! 404,308! 404,390! 334,394! 266,390! 262,328 220,294 178,328 174,390! 106,394!',
    inside: 'M36 228H120M166 126H274M320 228H404M124 272V390M316 272V390M178 328V390H262V328M78 250a14 20 0 1 0 .1 0ZM362 250a14 20 0 1 0 .1 0ZM220 160a14 20 0 1 0 .1 0Z',
    draw(a) {
      a.pill(108, 262, 224, 134, 'sand', { r: 8, gloss: false });
      for (const x of [118, 166, 236, 284]) a.pill(x, 246, 38, 34, 'sand', { r: 7, gloss: false });
      a.pill(162, 116, 116, 280, 'sand', { r: 10, gloss: false });
      for (const x of [32, 316]) a.pill(x, 218, 92, 178, 'sand', { r: 10, gloss: false });
      a.solid(polygon([[220, 14], [288, 130], [152, 130]], 0.12), 'purple');
      a.solid(polygon([[78, 104], [132, 234], [24, 234]], 0.12), 'coral');
      a.solid(polygon([[362, 104], [416, 234], [308, 234]], 0.12), 'coral');
      a.shine(196, 84, 7, 26, 30, 0.5);
      a.shine(62, 176, 6, 26, 22, 0.55);
      a.shine(346, 176, 6, 26, 22, 0.55);
      for (const [x, y] of [[220, 176], [78, 270], [362, 270]] as const) {
        a.pill(x - 16, y - 22, 32, 52, 'ink', { gloss: false });
        a.dot(x, y + 6, 9, 14, RAMPS.yellow.light, 0.95);
      }
      for (const [x, y] of [[56, 330], [92, 352], [340, 352], [378, 326], [190, 252], [250, 236], [138, 306], [302, 312]] as const) a.pill(x - 12, y, 24, 11, { light: '#F2C078', base: '#EDB96E', deep: '#C98A4B', shade: '#8E5A34' }, { r: 4, gloss: false });
      a.solid('M172 396V336C172 270 268 270 268 336V396Z', 'bark', { inside: (b) => b.line('M196 290V400M220 280V400M244 290V400', RAMPS.bark.deep, 6, 0.8) });
      a.ball(236, 350, 7, 7, 'yellow', { gloss: false });
      a.ball(220, 20, 10, 10, 'yellow', { gloss: false });
    },
  },
} satisfies Record<string, DotPicture>;
