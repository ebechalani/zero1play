import type { ColorId } from '../palette.ts';
import { box, circle, eye, field, flip, ink, light, line, move, oval, picture, shape, smile, spin, star } from './pen.ts';

const cypress = (x: number, y: number) => [
  field('brown', box(x - 6, y - 14, 12, 30, 3)),
  field('green', `M${x} ${y - 104}C${x + 26} ${y - 66} ${x + 24} ${y - 6} ${x} ${y - 6}C${x - 24} ${y - 6} ${x - 26} ${y - 66} ${x} ${y - 104}Z`),
];
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y + h}L${x} ${y + w / 2}C${x} ${y - w * 0.16} ${x + w} ${y - w * 0.16} ${x + w} ${y + w / 2}L${x + w} ${y + h}Z`;

/** A mosque and a church stand side by side, equally tall. */
export const village = picture([
  field('sky', box(0, 0, 480, 300, 0)),
  field('yellow', circle(242, 58, 30)),
  field('white', move('M24 66C18 44 48 34 60 48C72 28 106 34 104 60C122 66 116 86 100 86L38 86C20 86 14 74 24 66Z', 88, -20)),
  field('white', move('M370 50C364 30 392 22 402 34C414 16 446 22 444 46C462 50 456 70 440 70L384 70C366 70 362 58 370 50Z', -88, 14)),
  field('purple', 'M0 196C60 130 130 130 190 190C250 120 340 110 480 200L480 320L0 320Z'),
  field('green', 'M0 262C120 224 340 224 480 262L480 400L0 400Z'),
  cypress(20, 290), cypress(462, 290),
  // The mosque.
  field('white', box(58, 104, 28, 200, 4)),
  field('orange', box(50, 134, 44, 16, 6)),
  field('sky', 'M58 104C58 76 86 76 86 104Z'),
  field('yellow', 'M78 42C64 40 58 60 74 66C82 68 90 62 90 56C80 60 74 52 78 42Z'), line('M73 70L73 80'),
  field('green', 'M96 204C84 146 140 134 151 112C162 134 218 146 206 204Z'),
  field('yellow', 'M158 74C142 72 136 94 154 100C162 102 170 96 172 90C160 94 154 84 158 74Z'), line('M151 104L151 114'),
  field('white', box(88, 200, 126, 104, 4)),
  field('blue', arch(130, 238, 42, 66)),
  field('orange', arch(98, 226, 20, 38)), field('orange', arch(184, 226, 20, 38)),
  // The church.
  field('sand', box(252, 178, 112, 126, 4)),
  field('red', shape([[308, 128], [378, 188], [238, 188]], 7)),
  field('sky', circle(300, 214, 17)), line('M300 198L300 230M284 214L316 214', 3.5),
  field('sand', box(356, 132, 54, 172, 4)),
  field('red', shape([[383, 78], [418, 140], [348, 140]], 5)),
  field('yellow', 'M379 40L387 40L387 50L397 50L397 58L387 58L387 80L379 80L379 58L369 58L369 50L379 50Z'),
  field('yellow', arch(371, 152, 24, 38)), ink(circle(383, 176, 5)),
  field('brown', arch(284, 252, 34, 52)),
  field('sky', arch(372, 222, 22, 38)),
  // The square between them.
  field('sand', 'M130 304L176 304C196 326 250 326 284 304L318 304C344 334 392 362 440 400L60 400C104 366 130 338 130 304Z'),
  field('white', oval(236, 350, 54, 17)),
  field('sky', oval(236, 344, 42, 11)),
  line('M236 342C232 320 218 316 212 328M236 342C240 320 254 316 260 328M236 342L236 314', 4),
  field('red', circle(42, 352, 15)), field('pink', circle(74, 382, 15)), field('pink', circle(436, 346, 15)), field('red', circle(464, 380, 13)),
], 480);

/** The layers of a cedar lie flat in the air, like plates. */
const layer = (x: number, y: number, w: number, h: number) =>
  `M${x - w} ${y}C${x - w - 8} ${y - h * 0.7} ${x - w * 0.7} ${y - h} ${x - w * 0.5} ${y - h * 0.8}C${x - w * 0.3} ${y - h * 1.35} ${x + w * 0.25} ${y - h * 1.35} ${x + w * 0.42} ${y - h * 0.85}C${x + w * 0.7} ${y - h * 1.1} ${x + w + 8} ${y - h * 0.7} ${x + w} ${y}C${x + w * 0.5} ${y + h * 0.28} ${x - w * 0.5} ${y + h * 0.28} ${x - w} ${y}Z`;
const smallCedar = (x: number, y: number) => [
  field('brown', box(x - 6, y - 34, 12, 38, 3)),
  field('green', layer(x, y - 22, 40, 18)), field('green', layer(x + 3, y - 44, 29, 16)), field('green', layer(x, y - 64, 17, 13)),
];
const poppy = (x: number, y: number, color: ColorId) => [line(`M${x} ${y}L${x} ${y + 26}`), field(color, star(x, y, 17, 5, 0.66, 7)), ink(circle(x, y, 3.5))];
export const cedar = picture([
  field('sky', box(0, 0, 480, 320, 0)),
  field('yellow', circle(418, 62, 34)),
  field('white', 'M34 74C28 52 58 42 70 56C82 36 114 42 112 68C130 74 126 94 108 94L48 94C28 94 24 82 34 74Z'),
  field('purple', shape([[-40, 300], [84, 122], [210, 300]], 14)),
  field('white', shape([[84, 122], [122, 178], [104, 168], [88, 186], [70, 170], [46, 178]], 6)),
  field('purple', shape([[280, 300], [410, 126], [540, 300]], 14)),
  field('white', shape([[410, 126], [448, 178], [428, 170], [412, 190], [394, 170], [370, 180]], 6)),
  field('green', 'M0 286C120 244 340 244 480 286L480 400L0 400Z'),
  smallCedar(56, 302), smallCedar(428, 296),
  field('brown', 'M216 356C230 320 224 260 226 180L254 180C256 260 250 320 266 356C280 368 202 368 216 356Z'),
  line('M238 330C240 300 238 270 240 250M250 340C246 320 246 300 247 286', 3.5),
  field('green', layer(240, 282, 146, 38)),
  field('green', layer(246, 238, 124, 36)),
  field('green', layer(236, 196, 102, 34)),
  field('green', layer(244, 154, 78, 32)),
  field('green', layer(238, 114, 54, 29)),
  field('green', layer(241, 78, 30, 25)),
  field('sky', 'M480 318C420 326 384 330 380 344C376 362 330 366 300 400L400 400C410 384 480 366 480 350Z'),
  field('white', oval(104, 366, 34, 21)), field('white', oval(142, 376, 22, 15)),
  poppy(28, 342, 'red'), poppy(188, 366, 'red'), poppy(276, 368, 'yellow'), poppy(452, 368, 'red'),
  field('blue', 'M124 128C140 110 156 114 162 126C176 112 196 114 206 100C202 124 184 142 164 144C146 146 132 138 124 128Z'), ink(circle(140, 126, 3.5)),
], 480);

interface SmallFish {
  x: number;
  y: number;
  size: number;
  colors: [ColorId, ColorId, ColorId];
  isTurned?: boolean;
}
function smallFish({ x, y, size, colors: [body, tail, band], isTurned }: SmallFish) {
  const at = (d: string) => (isTurned ? flip(sized(d), x) : sized(d));
  const sized = (d: string) => move(d.replace(/-?[\d.]+/g, (value) => `${Number(value) * size}`), x, y);
  const outline = at('M-50 0C-32 -40 20 -44 46 0C20 44 -32 40 -50 0Z');
  const [ex, ey] = [x + (isTurned ? 28 : -28) * size, y - 7 * size];
  return [
    field(tail, at('M38 0C56 -20 68 -30 80 -32C88 -30 80 -10 76 0C80 10 88 30 80 32C68 30 56 20 38 0Z')),
    field(body, outline),
    field(band, at('M-8 -50C8 -16 8 16 -8 50L16 50C32 16 32 -16 16 -50Z'), outline),
    line(outline, 5),
    ink(oval(ex, ey, 4.6, 6)),
  ];
}
const weed = (x: number, y: number, h: number) =>
  `M${x} ${y}C${x - 30} ${y - h * 0.3} ${x + 22} ${y - h * 0.45} ${x - 4} ${y - h * 0.75}C${x - 12} ${y - h * 0.9} ${x + 14} ${y - h} ${x + 22} ${y - h * 0.8}C${x + 46} ${y - h * 0.45} ${x + 2} ${y - h * 0.28} ${x + 32} ${y}Z`;
const coral = (x: number, y: number) =>
  move('M-14 0L-12 -40C-34 -40 -46 -58 -44 -84C-42 -98 -24 -98 -24 -84C-24 -70 -20 -64 -12 -64L-12 -104C-12 -120 12 -120 12 -104L12 -52C22 -52 26 -60 26 -72C26 -86 46 -86 46 -72C46 -46 34 -30 14 -28L16 0Z', x, y);
export const reef = picture([
  field('sky', box(0, 0, 480, 400, 0)),
  field('blue', 'M0 230C90 190 150 250 240 220C330 190 400 250 480 214L480 400L0 400Z'),
  field('sand', 'M0 352C100 322 180 352 260 340C350 326 420 344 480 330L480 400L0 400Z'),
  field('green', weed(24, 366, 150)), field('green', weed(420, 350, 172)), field('green', weed(378, 354, 104)),
  field('red', coral(98, 364)), field('pink', coral(320, 352)),
  // The octopus.
  field('purple', 'M176 330C150 344 146 372 162 376C178 378 176 356 196 346Z'),
  field('purple', 'M264 330C290 344 294 372 278 376C262 378 264 356 244 346Z'),
  field('purple', 'M196 338C184 362 186 388 202 388C216 386 206 362 220 346Z'),
  field('purple', 'M244 338C256 362 254 388 238 388C224 386 234 362 220 346Z'),
  field('purple', 'M220 210C272 210 284 262 268 296C262 318 270 330 262 346C250 356 190 356 178 346C170 330 178 318 172 296C156 262 168 210 220 210Z'),
  eye(202, 280, 9), eye(238, 280, 9), smile(220, 304, 26),
  field('pink', circle(190, 238, 9)), field('pink', circle(216, 228, 8)), field('pink', circle(246, 236, 10)),
  smallFish({ x: 88, y: 96, size: 0.95, colors: ['yellow', 'orange', 'orange'] }),
  smallFish({ x: 356, y: 176, size: 0.86, colors: ['orange', 'red', 'white'], isTurned: true }),
  smallFish({ x: 320, y: 62, size: 0.8, colors: ['red', 'yellow', 'yellow'] }),
  field('orange', star(52, 378, 26, 5, 0.48, 8)), light(circle(52, 378, 3)),
  field('white', 'M432 388C412 386 408 352 440 350C472 352 468 386 448 388Z'), line('M440 352L440 386M426 356L434 386M454 356L446 386', 3.5),
  field('white', circle(212, 60, 16)), field('white', circle(236, 104, 12)), field('white', circle(190, 128, 19)), field('white', circle(438, 100, 15)),
], 480);

const spun = (color: (i: number) => ColorId, count: number, d: string, start = 0) =>
  Array.from({ length: count }, (_, i) => field(color(i), spin(d, start + (360 / count) * i, 200, 200)));
export const mandala = picture([
  field('purple', circle(200, 200, 194)),
  spun(() => 'pink', 8, 'M200 8C222 36 240 60 232 86C224 104 176 104 168 86C160 60 178 36 200 8Z', 22.5),
  spun(() => 'yellow', 8, 'M200 22C236 60 246 112 200 146C154 112 164 60 200 22Z'),
  spun(() => 'red', 8, circle(200, 78, 15)),
  field('white', circle(200, 200, 84)),
  spun((i) => (i % 2 ? 'sky' : 'blue'), 8, 'M200 122C224 142 226 168 200 188C174 168 176 142 200 122Z', 22.5),
  field('orange', circle(200, 200, 31)),
  field('yellow', star(200, 200, 23, 8, 0.6, 4)),
]);

/** Two squares over each other: the star that is found on so many old walls. */
const corner = 'M0 0L104 0C104 58 58 104 0 104Z';
export const tile = picture([
  field('sand', box(4, 4, 392, 392, 10)),
  spun(() => 'blue', 4, move(corner, 6, 6)),
  spun(() => 'yellow', 4, move('M0 0L58 0C58 32 32 58 0 58Z', 6, 6)),
  spun((i) => (i % 2 ? 'green' : 'sky'), 8, shape([[200, 12], [246, 92], [200, 142], [154, 92]], 6)),
  spun(() => 'red', 8, shape([[200, 82], [229, 124], [200, 152], [171, 124]], 5), 22.5),
  field('blue', star(200, 200, 96, 8, 0.77, 3)),
  spun(() => 'white', 8, shape([[200, 118], [219, 152], [200, 176], [181, 152]], 5), 0),
  field('yellow', star(200, 200, 46, 8, 0.77, 3)),
  field('red', circle(200, 200, 18)),
]);
