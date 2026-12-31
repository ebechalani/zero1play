import { box, circle, eye, field, flip, ink, light, line, oval, picture, shape, smile, spin, star } from './pen.ts';

const cone = 'M128 218L272 218L212 380C206 392 194 392 188 380Z';
export const iceCream = picture([
  field('brown', spin(box(252, 28, 34, 116, 8), 24, 270, 90)),
  line('M282 38L254 112M296 56L270 122', 3.5),
  field('sand', cone),
  { ...line('M100 250L230 400M140 200L280 360M190 200L300 320M300 250L170 400M260 200L120 360M210 200L100 320', 4), inside: cone },
  field('pink', circle(142, 158, 60)),
  field('green', circle(258, 158, 60)),
  field('yellow', 'M138 112C132 60 162 34 200 34C238 34 268 60 262 112C268 146 236 170 200 170C164 170 132 146 138 112Z'),
  field('brown', 'M139 98C140 56 166 34 200 34C234 34 260 56 261 98C258 114 244 114 240 100C234 90 226 94 224 108C220 130 202 130 200 108C196 92 184 94 182 104C178 122 144 122 139 98Z'),
  field('red', circle(200, 32, 22)),
  line('M206 14C212 4 224 2 234 4', 5),
  field('orange', box(112, 204, 176, 32, 16)),
  line('M112 146L122 154M136 178L148 172M100 170L108 180M270 132L282 138M292 168L302 160M262 180L274 184', 6),
]);

const petals = Array.from({ length: 6 }, (_, i) => field(i % 2 ? 'pink' : 'red', spin(oval(200, 62, 36, 46), i * 60, 200, 126)));
const potLeaf = 'M192 262C160 268 112 256 94 206C140 194 184 216 196 250Z';
export const flower = picture([
  field('green', box(190, 170, 20, 120, 8)),
  field('green', potLeaf), field('green', flip(potLeaf, 200)),
  line('M118 218C146 224 168 236 186 252M282 218C254 224 232 236 214 252'),
  petals,
  field('yellow', circle(200, 126, 40)),
  eye(187, 121, 6), eye(213, 121, 6), smile(200, 134, 24),
  field('orange', 'M128 304L272 304L254 378C252 388 246 392 238 392L162 392C154 392 148 388 146 378Z'),
  field('brown', box(114, 276, 172, 36, 12)),
]);

const bloom = (x: number, y: number, color: 'red' | 'purple' | 'orange') => [line(`M${x} ${y}L${x} 376`, 6), field(color, star(x, y, 23, 6, 0.62, 9)), ink(circle(x, y, 4))];
export const house = picture([
  field('yellow', circle(56, 60, 36)),
  line('M56 10L56 16M104 60L98 60M90 26L86 30M90 94L86 90M22 26L26 30', 5),
  field('white', 'M276 70C264 46 296 30 310 46C322 26 356 32 356 58C378 62 374 90 354 90L288 90C264 90 260 72 276 70Z'),
  field('green', 'M0 300C120 262 290 262 400 300L400 400L0 400Z'),
  field('red', box(236, 66, 36, 76, 4)),
  field('yellow', box(96, 178, 200, 162, 6)),
  field('red', shape([[196, 70], [326, 188], [66, 188]], 12)),
  field('sky', circle(196, 144, 22)), line('M196 122L196 166M174 144L218 144', 4),
  field('sky', box(116, 208, 52, 52, 8)), line('M142 208L142 260M116 234L168 234', 4),
  field('sky', box(116, 280, 52, 38, 8)), line('M142 280L142 318', 4),
  field('blue', 'M196 340L196 250C196 208 272 208 272 250L272 340Z'), ink(circle(258, 286, 5)),
  field('sand', 'M196 340L272 340C280 364 304 380 324 400L170 400C188 380 196 364 196 340Z'),
  field('brown', box(334, 236, 24, 98, 8)),
  field('green', 'M300 214C284 186 304 160 326 162C334 138 372 138 380 164C404 176 400 214 380 222C374 248 318 250 312 230C306 228 302 222 300 214Z'),
  field('red', circle(330, 196, 12)), field('red', circle(362, 188, 12)), field('red', circle(350, 222, 12)),
  bloom(36, 326, 'purple'), bloom(82, 354, 'orange'), bloom(132, 364, 'red'),
]);

const hull = 'M52 276L348 276C340 326 316 350 280 350L122 350C86 350 60 326 52 276Z';
export const boat = picture([
  field('yellow', circle(338, 62, 38)),
  field('white', 'M30 90C20 66 50 52 64 68C76 46 112 54 110 80C130 84 126 110 108 110L44 110C20 110 16 92 30 90Z'),
  field('green', 'M286 268C296 234 324 222 346 240C366 224 396 236 400 268Z'),
  line('M282 118Q292 108 300 118Q308 108 318 118M246 82Q254 74 262 82Q270 74 278 82'),
  field('red', 'M194 18C164 8 148 34 118 24L118 54C148 64 164 38 194 48Z'),
  field('brown', box(188, 14, 14, 256, 6)),
  field('orange', 'M210 60C286 98 316 176 318 244L210 244Z'),
  field('yellow', 'M204 176L330 176L330 260L204 260Z', 'M210 60C286 98 316 176 318 244L210 244Z'),
  line('M210 60C286 98 316 176 318 244L210 244Z', 6),
  field('sky', 'M182 82C126 122 92 182 86 244L182 244Z'),
  field('red', hull),
  field('white', 'M40 276L360 276L360 302L40 302Z', hull),
  line(hull, 6),
  field('yellow', circle(140, 324, 14)), field('yellow', circle(200, 324, 14)), field('yellow', circle(260, 324, 14)),
  field('sky', 'M0 346C26 330 54 330 80 346C106 362 134 362 160 346C186 330 214 330 240 346C266 362 294 362 320 346C346 330 374 330 400 346L400 400L0 400Z'),
  field('blue', 'M0 376C34 360 66 360 100 376C134 392 166 392 200 376C234 360 266 360 300 376C334 392 366 392 400 376L400 400L0 400Z'),
]);

const fin = 'M150 238C112 254 96 292 100 336C118 320 138 312 158 312Z';
export const rocket = picture([
  field('orange', circle(66, 84, 40)),
  field('yellow', 'M14 104C-6 124 24 128 66 114C112 100 138 70 116 64C108 62 104 64 100 68C98 78 80 92 60 98C44 104 30 104 27 98C20 100 16 102 14 104Z'),
  field('yellow', star(330, 60, 28)), field('yellow', star(360, 196, 21)), field('yellow', star(40, 230, 21)), field('yellow', star(316, 354, 24)),
  field('white', circle(352, 288, 26)), line('M340 280Q346 286 352 280M356 298Q362 304 366 296', 4),
  field('red', 'M160 316C146 352 170 372 200 396C230 372 254 352 240 316Z'),
  field('yellow', 'M180 316C174 340 186 354 200 368C214 354 226 340 220 316Z'),
  field('red', fin), field('red', flip(fin, 200)),
  field('sky', 'M200 18C258 66 276 148 254 312L146 312C124 148 142 66 200 18Z'),
  field('red', 'M100 0L300 0L300 96L100 96Z', 'M200 18C258 66 276 148 254 312L146 312C124 148 142 66 200 18Z'),
  field('yellow', 'M100 246L300 246L300 274L100 274Z', 'M200 18C258 66 276 148 254 312L146 312C124 148 142 66 200 18Z'),
  line('M200 18C258 66 276 148 254 312L146 312C124 148 142 66 200 18Z', 6),
  field('white', circle(200, 164, 44)),
  field('blue', circle(200, 164, 29)),
  line('M186 156C190 148 198 146 204 146', 5),
  field('orange', box(142, 300, 116, 22, 9)),
  field('red', box(190, 250, 20, 82, 10)),
]);

const candle = (x: number, y: number, i: number) => [
  field((['red', 'sky', 'green', 'pink', 'blue'] as const)[i], box(x - 10, y, 20, 60, 5)),
  line(`M${x - 9} ${y + 18}L${x + 9} ${y + 8}M${x - 9} ${y + 36}L${x + 9} ${y + 26}`, 3.5),
  field('yellow', `M${x} ${y - 46}C${x + 20} ${y - 22} ${x + 16} ${y - 2} ${x} ${y - 2}C${x - 16} ${y - 2} ${x - 20} ${y - 22} ${x} ${y - 46}Z`),
];
export const cake = picture([
  [112, 156, 200, 244, 288].map((x, i) => candle(x, i % 2 ? 62 : 74, i)),
  field('sky', oval(200, 364, 188, 30)),
  field('sand', 'M46 244L354 244L354 344C354 372 46 372 46 344Z'),
  field('pink', 'M46 236C46 214 354 214 354 236L354 272C354 294 320 294 318 274C314 262 296 262 292 278C288 304 256 304 254 278C250 264 232 264 228 280C224 300 192 300 190 280C186 266 166 266 162 280C158 306 126 306 124 280C120 264 100 264 96 276C92 294 46 294 46 272Z'),
  field('brown', 'M88 132L312 132L312 220C312 244 88 244 88 220Z'),
  field('yellow', 'M88 130C88 108 312 108 312 130L312 160C312 178 284 178 282 164C278 152 262 152 258 168C254 188 224 188 222 168C218 156 202 156 198 168C194 186 166 186 164 168C160 154 144 154 140 166C136 182 88 182 88 160Z'),
  field('red', circle(96, 328, 17)), field('red', circle(148, 338, 17)), field('red', circle(200, 342, 17)), field('red', circle(252, 338, 17)), field('red', circle(304, 328, 17)),
  light(circle(91, 323, 4)), light(circle(143, 333, 4)), light(circle(195, 337, 4)), light(circle(247, 333, 4)), light(circle(299, 323, 4)),
]);

/** Zero and One, holding balloons. */
export const friends = picture([
  field('red', oval(48, 62, 32, 38)), field('green', oval(362, 58, 30, 36)),
  line('M48 102C66 150 30 180 48 214M362 96C350 136 378 164 366 196', 4),
  field('green', 'M0 350C120 332 280 332 400 350L400 400L0 400Z'),
  line('M136 122L142 88', 7), field('yellow', circle(144, 76, 17)),
  field('sky', oval(106, 350, 28, 17)), field('sky', oval(168, 350, 28, 17)),
  field('blue', oval(136, 226, 88, 112)),
  field('white', oval(136, 226, 55, 78)),
  field('sky', oval(46, 230, 22, 25)), field('sky', oval(220, 246, 21, 25)),
  field('orange', 'M250 354C244 330 272 322 298 322C324 322 352 330 346 354C344 366 252 366 250 354Z'),
  field('yellow', 'M268 330L268 164C240 172 226 150 238 132C262 124 276 92 306 88C324 88 332 100 332 116L332 330C332 344 268 344 268 330Z'),
  field('white', box(278, 142, 46, 78, 23)),
  field('sky', circle(300, 266, 13)),
  field('orange', oval(256, 236, 17, 21)), field('orange', oval(362, 212, 20, 23)),
  eye(116, 214, 9), eye(156, 214, 9), smile(136, 244, 30),
  eye(291, 172, 6), eye(311, 172, 6), smile(301, 192, 20),
]);
