import { box, circle, eye, field, flip, grow, ink, light, line, move, oval, picture, shape, shift, smile, spin, star } from './pen.ts';

const catEar = 'M108 128C98 78 100 40 118 34C138 30 174 62 188 88Z';
export const cat = picture([
  field('sky', oval(200, 354, 184, 38)),
  field('orange', 'M262 334C344 344 378 280 356 212C348 190 316 198 322 224C334 270 312 296 262 292Z'),
  field('orange', 'M126 336C116 258 146 190 200 190C254 190 284 258 274 336C274 366 126 366 126 336Z'),
  field('white', oval(200, 298, 42, 50)),
  field('orange', oval(160, 352, 32, 19)),
  field('orange', oval(240, 352, 32, 19)),
  line('M152 350L152 362M168 350L168 362M232 350L232 362M248 350L248 362', 3.5),
  field('orange', catEar),
  field('orange', flip(catEar, 200)),
  field('red', 'M142 210C176 234 224 234 258 210L254 236C224 258 176 258 146 236Z'),
  field('yellow', oval(200, 144, 104, 86)),
  line('M176 64L180 88M200 58L200 86M224 64L220 88', 6),
  eye(158, 140, 11), eye(242, 140, 11),
  ink('M188 164C192 160 208 160 212 164C212 172 204 178 200 180C196 178 188 172 188 164Z'),
  line('M200 180C200 194 184 196 178 188M200 180C200 194 216 196 222 188', 4.5),
  line('M112 156L74 150M112 170L76 176M288 156L326 150M288 170L324 176', 3.5),
  field('pink', circle(64, 322, 42)),
  line('M34 304C54 304 82 318 94 346M44 290C68 292 92 308 102 330M28 330C44 330 60 342 66 362', 3.5),
]);

const fishBody = 'M50 205C84 112 206 88 292 190C302 202 302 212 292 224C206 326 84 302 50 205Z';
export const fish = picture([
  field('sand', 'M0 366C100 340 300 340 400 366L400 400L0 400Z'),
  field('green', 'M322 384C296 346 344 326 322 288C316 270 342 262 352 282C376 326 336 348 362 384Z'),
  field('orange', 'M272 207C304 170 332 136 362 126C378 122 380 136 372 154C356 190 356 224 372 260C380 278 378 292 362 288C332 278 304 244 272 207Z'),
  line('M312 190L342 170M314 208L346 208M312 226L342 246'),
  field('red', 'M122 134C144 84 198 60 242 74C230 100 240 124 260 150Z'),
  field('red', 'M156 284C170 322 206 336 240 322C232 306 234 288 250 268Z'),
  field('yellow', fishBody),
  field('orange', 'M20 80L122 80C156 150 156 260 122 330L20 330Z', fishBody),
  field('sky', 'M178 60C212 150 212 260 178 350L222 350C256 260 256 150 222 60Z', fishBody),
  line(fishBody, 6),
  field('red', 'M168 214C202 194 236 206 246 234C218 256 180 250 168 214Z'),
  light(circle(104, 186, 20)), line(circle(104, 186, 20)), eye(102, 187, 9),
  smile(90, 236, 28),
  field('sky', circle(46, 96, 25)),
  field('sky', circle(98, 46, 18)),
]);

export const duck = picture([
  field('yellow', circle(326, 74, 46)),
  field('white', 'M26 72C16 46 50 34 62 50C74 32 106 38 106 62C128 64 126 92 106 92L36 92C14 92 10 74 26 72Z'),
  field('sky', 'M0 296C60 276 340 276 400 296L400 400L0 400Z'),
  field('yellow', 'M82 238C62 320 128 356 212 356C306 356 366 306 368 222C368 202 346 198 336 214C312 248 266 236 236 226Z'),
  field('orange', 'M190 262C210 230 290 232 320 256C304 306 224 322 190 262Z'),
  line('M222 270C240 288 268 288 286 276', 5),
  field('red', oval(158, 218, 72, 26)),
  field('yellow', circle(152, 142, 74)),
  line('M150 70C146 50 158 40 168 38M158 70C162 56 174 52 184 54', 5),
  field('orange', 'M90 136C62 130 36 140 26 156C40 180 74 184 98 170Z'),
  line('M30 157C50 162 70 160 90 154', 4),
  eye(128, 126, 11),
  field('blue', 'M0 338C34 318 66 318 100 338C134 358 166 358 200 338C234 318 266 318 300 338C334 358 366 358 400 338L400 400L0 400Z'),
]);

export const snail = picture([
  field('green', 'M0 344C120 322 280 322 400 344L400 400L0 400Z'),
  field('sand', box(318, 262, 40, 88, 16)),
  field('red', 'M284 272C284 214 392 214 392 272C392 286 284 286 284 272Z'),
  light(circle(316, 250, 7)), light(circle(344, 240, 7)), light(circle(366, 256, 6)),
  line('M74 158L56 104M104 152L114 100', 7),
  field('pink', circle(52, 90, 20)),
  field('pink', circle(117, 84, 20)),
  field('sand', 'M34 340C28 306 58 294 68 266C44 236 44 180 72 154C98 134 134 148 136 184C138 216 134 238 150 262C200 300 256 300 322 328C338 336 334 360 316 360L66 360C46 360 36 352 34 340Z'),
  field('orange', circle(228, 212, 104)),
  field('yellow', circle(224, 220, 70)),
  field('red', circle(220, 228, 37)),
  line('M220 228C224 218 236 222 234 234C230 250 208 248 204 232', 5),
  eye(72, 190, 9), eye(102, 188, 9), smile(86, 214, 26),
]);

const shell = 'M84 262C78 160 142 92 218 92C296 92 356 160 350 262Z';
export const turtle = picture([
  field('yellow', circle(56, 62, 36)),
  field('sand', 'M0 330C120 308 280 308 400 330L400 400L0 400Z'),
  shift([
  field('green', shape([[318, 240], [374, 272], [318, 292]], 9)),
  field('green', 'M112 256L112 326C112 350 176 350 176 326L176 256Z'),
  field('green', 'M256 256L256 326C256 350 320 350 320 326L320 256Z'),
  field('green', 'M110 278C72 286 -8 282 -12 212C-14 160 34 138 70 152C108 168 104 216 126 244Z'),
  eye(36, 196, 11), smile(24, 230, 30),
  field('orange', shell),
  field('sky', shape([[176, 128], [256, 128], [284, 186], [216, 232], [150, 186]], 10)),
  field('red', 'M60 120L176 128L150 186L170 262L60 262Z', shell),
  field('blue', 'M380 120L256 128L284 186L264 262L380 262Z', shell),
  line('M216 232L216 262', 5), line(shell, 6),
  field('brown', box(74, 250, 286, 30, 15)),
  ], 24, 0),
]);

const [wingTop, wingLow] = ['M192 186C170 92 98 36 48 58C6 78 26 178 74 206C116 228 166 214 192 202Z', 'M192 208C146 210 78 226 72 284C68 340 122 366 156 332C182 304 192 256 194 222Z'];
const both = (color: Parameters<typeof field>[0], d: string, inside?: string) => [field(color, d, inside), field(color, flip(d, 200), inside && flip(inside, 200))];
export const butterfly = picture([
  line('M194 118C186 84 168 66 150 62M206 118C214 84 232 66 250 62', 5),
  both('red', circle(146, 58, 14)),
  both('orange', wingLow),
  both('yellow', 'M150 262C128 252 96 270 100 300C106 326 136 324 148 304C156 290 158 272 150 262Z'),
  both('red', circle(124, 292, 12)),
  both('blue', wingTop),
  both('sky', 'M30 40L108 40C96 90 70 118 20 128Z', wingTop),
  both('pink', circle(110, 126, 28)),
  both('yellow', circle(150, 172, 17)),
  both('pink', oval(82, 178, 22, 14, 30)),
  line(wingTop, 6), line(flip(wingTop, 200), 6),
  field('purple', oval(200, 236, 20, 92)),
  line('M184 206L216 206M182 232L218 232M183 258L217 258M187 284L213 284', 4.5),
  field('purple', circle(200, 136, 28)),
  eye(190, 134, 5), eye(210, 134, 5), smile(200, 146, 14),
]);

const feather = (degrees: number) => {
  const turn = (d: string) => move(spin(grow(move(d, -200, -300), 0.9), degrees), 240, 300);
  return [
    field(degrees % 48 === 0 ? 'green' : 'sky', turn('M178 300C164 200 142 122 158 74C170 38 230 38 242 74C258 122 236 200 222 300Z')),
    field('yellow', turn(oval(200, 94, 27, 32))),
    field('blue', turn(circle(200, 98, 15))),
  ];
};
export const peacock = picture([
  field('green', 'M0 340C140 318 340 318 480 340L480 400L0 400Z'),
  [-96, 96, -72, 72, -48, 48, -24, 24, 0].map((degrees) => feather(degrees)),
  shift([
  field('orange', box(172, 340, 18, 40, 7)), field('orange', box(210, 340, 18, 40, 7)),
  line('M196 158L186 132M200 156L200 126M204 158L214 132', 4),
  field('red', circle(183, 126, 9)), field('yellow', circle(200, 118, 9)), field('red', circle(217, 126, 9)),
  field('blue', 'M170 196C168 150 232 150 230 196C228 226 262 262 262 306C262 372 138 372 138 306C138 262 172 226 170 196Z'),
  field('sky', oval(200, 312, 34, 38)),
  line('M182 298Q191 308 200 298Q209 308 218 298M176 318Q188 328 200 318Q212 328 224 318', 4),
  field('orange', shape([[190, 196], [210, 196], [200, 218]], 4)),
  eye(184, 184, 6), eye(216, 184, 6),
  ], 40, 0),
], 480);

const tuft = 'M112 118C96 76 98 44 112 34C136 44 164 64 176 88Z';
const owlWing = 'M98 196C50 236 50 306 92 338C116 318 128 262 122 214Z';
const owlBelly = oval(200, 268, 64, 78);
const leaf = (degrees: number, x: number, y: number) => field('green', spin(`M${x} ${y}C${x + 10} ${y - 34} ${x + 46} ${y - 34} ${x + 64} ${y}C${x + 46} ${y + 26} ${x + 12} ${y + 26} ${x} ${y}Z`, degrees, x, y));
export const owl = picture([
  field('yellow', 'M330 28C290 40 280 104 324 126C346 136 374 124 382 106C340 110 316 66 330 28Z'),
  field('yellow', star(42, 60, 26)), field('yellow', star(58, 180, 22)),
  leaf(-40, 344, 340), leaf(30, 330, 366), leaf(214, 60, 354),
  both('brown', tuft),
  field('brown', 'M88 190C80 110 130 74 200 74C270 74 320 110 312 190C330 300 290 352 200 352C110 352 70 300 88 190Z'),
  field('sand', owlBelly),
  field('orange', 'M100 160L300 160L300 246C274 262 250 262 234 246C216 262 184 262 166 246C150 262 126 262 100 246Z', owlBelly),
  field('yellow', 'M100 304C126 320 150 320 166 304C184 320 216 320 234 304C250 320 274 320 300 304L300 360L100 360Z', owlBelly),
  line(owlBelly, 6),
  both('orange', owlWing),
  line('M78 262C88 270 98 270 108 260M80 294C90 300 98 298 106 290M322 262C312 270 302 270 292 260M320 294C310 300 302 298 294 290'),
  both('white', circle(152, 156, 48)),
  both('sky', circle(156, 158, 28)),
  eye(158, 158, 11), eye(242, 158, 11),
  field('orange', 'M182 188C190 178 210 178 218 188C216 204 206 216 200 220C194 216 184 204 182 188Z'),
  field('brown', box(20, 346, 360, 32, 16)),
  both('yellow', 'M144 342C144 330 188 330 188 342L188 358C188 366 144 366 144 358Z'),
  line('M159 338L159 360M174 338L174 360M226 338L226 360M241 338L241 360', 3.5),
]);
