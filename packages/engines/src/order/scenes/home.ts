// Stories of a child's day, at home and outside.
import { ellipse, INK, polygon, roundRect, type Art, type Paint } from '@zero1/art/kit.ts';
import * as scenery from '@zero1/art/scenery.ts';
import { heart, outdoors, person, puff, room, sky, table, windowOf, type DrawScene, type Person } from './parts.ts';

/* ---------- A snowman in the sun ---------- */

const carrot = (a: Art, x: number, y: number, s = 1, turn = 0) => a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => a.solid(polygon([[0, -8], [44, 2], [0, 9]], 0.25), 'orange'));
const topHat = (a: Art, x: number, y: number, s = 1, turn = 0) =>
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => a.solid(roundRect(-30, -52, 60, 54, 10), 'ink').flat('M-30 -18H30V-5H-30Z', '#FF6B6B').pill(-48, -8, 96, 15, 'ink', { gloss: false }));

export const snowman: DrawScene = (a, step) => {
  const melts = step / 4;
  outdoors(a, step === 0 ? 'grey' : 'day', step < 3 ? 'snow' : { light: '#E2F5C4', base: '#A9DB8E', deep: '#6DBB7F', shade: '#2E9E5B' });
  scenery.pine(a, 62, 222, 0.72, { snow: step < 2 });
  if (step === 0) for (const [x, y, r] of [[30, 40, 5], [92, 24, 4], [140, 78, 6], [118, 140, 5], [276, 34, 5], [320, 96, 6], [368, 46, 5], [292, 150, 4], [354, 164, 5], [212, 20, 4]]) a.dot(x, y, r, r, '#FFFFFF');
  else scenery.sun(a, 332, 62, 24 + step * 4);
  if (step === 3 || step === 4) a.dot(206, 262, 92 + step * 12, 21, '#8FD3FF', 0.85).dot(196, 258, 70 + step * 8, 12, '#D9F2FF', 0.9);
  if (step === 4) {
    topHat(a, 176, 262, 0.95, -8);
    carrot(a, 226, 260, 1, 12);
    a.line('M264 236L304 214M286 224L292 206M286 224L306 230', '#7F4A33', 6);
    scenery.flower(a, 106, 262, 0.7, { paint: 'yellow' });
    scenery.flower(a, 344, 270, 0.62, { paint: 'pink' });
    return;
  }
  // The more it melts, the lower and wider it gets.
  const [x, base] = [200, 266];
  const body = [70, 68, 74, 72][step];
  const height = [64, 58, 44, 26][step];
  const head = [46, 43, 36, 0][step];
  a.shadow(x + 6, base - 4, body * 1.3, 15, 0.2);
  a.ball(x, base - height, body, height, 'snow', { gloss: false });
  if (step === 3) {
    a.ball(x - 10, base - 46, 40, 24, 'snow', { gloss: false });
    topHat(a, x - 12, base - 62, 0.9, -13);
    carrot(a, x + 16, base - 44, 0.9, 18);
    a.dot(x - 22, base - 50, 4.5, 5.5, INK).dot(x + 2, base - 52, 4.5, 5.5, INK);
    return void a.line('M272 246L312 236M294 240L306 226', '#7F4A33', 6);
  }
  const face = base - height * 2 - head * 0.72;
  a.line(`M${x - body + 8} ${base - height * 1.3}L${x - body - 44} ${base - height * (1.9 - melts)}M${x + body - 8} ${base - height * 1.3}L${x + body + 42} ${base - height * (1.95 - melts * 1.6)}`, '#7F4A33', 7);
  for (const y of [0.66, 1.1, 1.5]) a.dot(x, base - height * y, 5.5, 5.5, INK);
  a.group(`rotate(${step === 2 ? -9 : 0} ${x} ${face + head})`, () => {
    a.ball(x, face, head, head * 0.94, 'snow', { gloss: false });
    a.eyes(x, face - 8, 30, 4.6).smile(x, face + 15, 22);
    carrot(a, x + 1, face + 5, 0.86);
    a.tube(`M${x - head * 0.72} ${face + head * 0.78}Q${x} ${face + head * 1.22} ${x + head * 0.72} ${face + head * 0.78}`, 15, 'coral', { gloss: false }).pill(x + head * 0.3, face + head * 0.86, 15, 42, 'coral', { gloss: false });
    topHat(a, x, face - head * 0.76, 0.86);
  });
  if (step > 0) for (const [dx, dy] of [[-body * 0.7, 6], [body * 0.72, 0], [-14, -18]].slice(0, step + 1)) a.solid(`M${x + dx} ${base - height + dy - 11}C${x + dx + 9} ${base - height + dy + 2} ${x + dx + 7} ${base - height + dy + 10} ${x + dx} ${base - height + dy + 10}C${x + dx - 7} ${base - height + dy + 10} ${x + dx - 9} ${base - height + dy + 2} ${x + dx} ${base - height + dy - 11}Z`, 'sky', { shade: 0.1 });
};

/* ---------- A cake is baked ---------- */

const bowl = (a: Art, x: number, y: number, full: boolean) => {
  if (full) a.solid(ellipse(x, y, 74, 20), 'cream', { shade: 0.05 });
  else a.solid(ellipse(x, y, 74, 18), 'turquoise', { shade: 0.2 });
  a.solid(`M${x - 80} ${y - 2}C${x - 60} ${y + 18} ${x + 60} ${y + 18} ${x + 80} ${y - 2}C${x + 80} ${y + 62} ${x + 40} ${y + 78} ${x} ${y + 78}C${x - 40} ${y + 78} ${x - 80} ${y + 62} ${x - 80} ${y - 2}Z`, 'turquoise').shine(x - 48, y + 28, 8, 15, 20, 0.7);
};
const strawberry = (a: Art, x: number, y: number, s = 1) => a.group(`translate(${x} ${y}) scale(${s})`, () => a.solid('M0 18C-16 8 -18 -12 0 -12C18 -12 16 8 0 18Z', 'red').flat('M-11 -12Q0 -22 11 -12Q0 -5 -11 -12Z', '#2E9E5B'));
function cakeOn(a: Art, decorated: boolean) {
  a.solid(ellipse(200, 242, 132, 22), 'snow', { shade: 0.12 });
  a.solid('M96 166C96 146 304 146 304 166V222C304 246 96 246 96 222Z', 'sand', { shade: 0.05 });
  if (!decorated) return void a.solid(ellipse(200, 166, 104, 24), 'bark', { shade: 0.04 });
  a.line('M100 206C140 220 260 220 300 206', '#FF8FBC', 13);
  a.solid('M94 162C94 140 306 140 306 162C308 186 292 194 284 180C276 196 254 200 246 184C236 204 212 204 204 186C194 204 170 202 164 184C154 200 132 196 126 180C114 194 92 186 94 162Z', 'pink', { shade: 0.05 });
  for (const [x, y] of [[126, 150], [164, 142], [236, 142], [274, 150]]) strawberry(a, x, y, 1.05);
  a.pill(193, 86, 14, 58, 'blue', { gloss: false }).dot(200, 72, 28, 28, a.radial([[0, '#FFE9A0', 0.9], [1, '#FFE08A', 0]])).solid('M200 54C212 68 210 84 200 84C190 84 188 68 200 54Z', 'yellow');
}

export const cake: DrawScene = (a, step) => {
  room(a, '#CDEFEA', 'wood', 216);
  if (step !== 2) windowOf(a, 296, 26, 'day', 72);
  if (step === 0) {
    bowl(a, 214, 182, false);
    a.solid(roundRect(36, 128, 82, 118, 18), 'cream').flat(heart(77, 186, 20), '#FBBF24').line('M46 140H108', '#D9AE7C', 5);
    a.solid(roundRect(322, 142, 46, 104, 14), 'sky').pill(329, 126, 32, 24, 'blue', { gloss: false }).dot(345, 196, 14, 17, '#FFFFFF', 0.9);
    for (const [x, y] of [[132, 268], [164, 276], [300, 270]]) a.ball(x, y, 17, 21, 'cream', { rotate: 68 });
  } else if (step === 1) {
    a.group('translate(236 176) rotate(28)', () => a.pill(-9, -146, 18, 156, 'bark'));
    bowl(a, 200, 176, true);
    a.line('M162 176Q198 164 220 178T258 174', '#D9AE7C', 5, 0.8);
    a.tube('M400 60C360 46 330 40 296 58', 36, 'coral', { gloss: false }).ball(292, 60, 20, 18, 'skinLight', { gloss: false });
    puff(a, 116, 142, 9, 0.7);
    puff(a, 98, 122, 6, 0.6);
  } else if (step === 2) {
    a.solid(roundRect(54, 24, 292, 256, 28), 'coral').pill(74, 40, 252, 30, 'cream', { gloss: false });
    for (const x of [104, 152, 248, 296]) a.ball(x, 55, 10, 10, 'ink', { gloss: false });
    a.solid(roundRect(80, 98, 240, 158, 22), 'ink', { shade: 0.02 }).flat(roundRect(92, 110, 216, 134, 14), a.radial([[0, '#FFE08A'], [0.6, '#FF9640'], [1, '#C62C4B']], 0.5, 0.75, 0.8));
    a.solid('M130 184C132 156 268 156 270 184Z', 'sand').solid('M122 182H278L266 222H134Z', 'metal').line('M100 228H300', '#FFE9C2', 5, 0.8);
    a.pill(126, 82, 148, 11, 'metal', { gloss: false });
  } else {
    if (step < 5) cakeOn(a, step > 3);
    if (step === 3) for (const x of [160, 200, 240]) a.line(`M${x} 126C${x - 14} 108 ${x + 14} 96 ${x} 74`, '#FFFFFF', 8, 0.85);
    if (step === 5) {
      // Half of it is gone, and one piece lies on a plate of its own.
      a.solid(ellipse(200, 242, 132, 22), 'snow', { shade: 0.12 });
      a.clip('M0 0H270L252 142L216 184V262H0Z', () => cakeOn(a, true));
      a.flat('M216 180L252 143V214L216 242Z', a.linear([[0, '#FFF3D6'], [1, '#FBDDA3']])).line('M218 214L250 184', '#FF8FBC', 9).line('M218 184L250 150', '#FF8FBC', 9);
      a.solid(ellipse(332, 270, 60, 15), 'snow', { shade: 0.12 }).solid('M288 216L366 206C372 226 370 250 362 262L294 264Z', 'sand', { shade: 0.05 }).line('M292 240L364 232', '#FF8FBC', 9).solid('M284 218L362 194C376 202 376 214 366 218L290 230Z', 'pink', { shade: 0.05 });
      strawberry(a, 340, 194, 1);
    }
  }
};

/* ---------- A candle burns down ---------- */

export const candle: DrawScene = (a, step) => {
  sky(a, 'night');
  a.flat('M0 232H400V300H0Z', a.linear([[0, '#A8693F'], [1, '#7F4A33']]));
  windowOf(a, 30, 34, 'night', 84);
  const height = [150, 142, 88, 40, 14][step];
  const top = 232 - height;
  const burns = step > 0 && step < 4;
  if (burns) a.dot(212, top - 34, 190, 170, a.radial([[0, '#FFE9A0', 0.85], [0.4, '#FFB347', 0.35], [1, '#FF9640', 0]]));
  a.tube('M276 246C322 238 324 208 288 214', 12, 'yellow', { gloss: false });
  a.solid(ellipse(212, 248, 82, 21), 'yellow').solid(ellipse(212, 240, 60, 12), 'orange', { shade: 0.04 });
  a.solid(`M182 ${top + 6}C182 ${top - 6} 242 ${top - 6} 242 ${top + 6}V236C242 246 182 246 182 236Z`, 'cream', { shade: 0.1 });
  if (step > 1) a.solid(`M176 ${top + 10}C176 ${top - 6} 250 ${top - 6} 250 ${top + 8}C252 ${top + 34} 238 ${top + 28} 236 ${top + 16}C230 ${top + 12} 216 ${top + 14} 212 ${top + 14}C200 ${top + 34} 192 ${top + 26} 190 ${top + 14}C186 ${top + 30} 174 ${top + 28} 176 ${top + 10}Z`, 'cream', { shade: 0.05 });
  if (step > 2) a.ball(172, 240, 22, 8, 'cream', { gloss: false }).ball(250, 243, 18, 7, 'cream', { gloss: false });
  a.line(`M212 ${top + 2}V${top - 15}`, INK, 5);
  if (burns) a.solid(`M212 ${top - 72}C236 ${top - 40} 234 ${top - 10} 212 ${top - 10}C190 ${top - 10} 188 ${top - 40} 212 ${top - 72}Z`, 'orange', { shade: 0.04 }).solid(`M212 ${top - 46}C224 ${top - 28} 222 ${top - 13} 212 ${top - 13}C202 ${top - 13} 200 ${top - 28} 212 ${top - 46}Z`, 'yellow', { shade: 0 });
  if (step === 4) a.line('M212 192C190 164 238 148 214 116C196 92 230 76 216 50', '#D5DEF7', 9, 0.65);
};

/* ---------- Getting dressed ---------- */

const CHILD: Person = { skin: 'skinTan', hair: 'bark', cut: 'curly' };
const boot = (a: Art, x: number) => a.solid(roundRect(x - 13, -32, 25, 32, 10), 'yellow').ball(x, -7, 17, 9, 'yellow', { gloss: false });

export const dressing: DrawScene = (a, step) => {
  room(a, '#E3D6FF', 'wood', 236);
  windowOf(a, 28, 34, 'day', 80);
  a.line('M292 60H376', '#A8693F', 9);
  // What is not on the child yet still hangs there.
  const hangs = (x: number, content: () => void) => (a.line(`M${x} 60V74`, '#8593C4', 5), content());
  if (step < 3) hangs(318, () => a.solid('M300 78C308 72 328 72 336 78L348 126L338 130V158H298V130L288 126Z', 'red').line('M318 80V154', '#FFE08A', 4));
  if (step < 4) hangs(358, () => a.pill(349, 74, 18, 76, 'turquoise', { gloss: false }).line('M349 96H367M349 118H367', '#FFFFFF', 5));
  if (step < 2) a.group('translate(332 262)', () => (boot(a, -20), boot(a, 18)));
  if (step === 0) a.group('translate(100 262)', () => a.solid('M-34 -14C-20 -22 24 -22 38 -12L40 0H-36Z', 'blue').solid('M-26 -28C-10 -34 18 -34 30 -26L28 -14H-26Z', 'leaf'));
  const pyjamas: Paint = 'sky';
  person(a, 200, 270, 1.42, {
    ...CHILD,
    ...(step === 0 ? { top: pyjamas, legs: pyjamas, shoes: 'skinTan', closed: false, open: true, left: [-46, -106], right: [46, -112] } : { top: step > 2 ? 'red' : 'leaf', legs: 'blue', shoes: 'skinTan' }),
    ...(step === 4 ? { left: [-46, -58], right: [50, -118] } : {}),
    dress: () => {
      if (step === 0) for (const y of [-86, -68, -50]) a.line(`M-22 ${y}H22`, '#FFFFFF', 5, 0.85);
      if (step === 1 || step === 2) a.flat('M0 -84L5 -73L17 -72L8 -64L11 -52L0 -58L-11 -52L-8 -64L-17 -72L-5 -73Z', '#FBBF24');
      if (step > 1) for (const x of [-12, 13]) boot(a, x);
      if (step > 2) a.solid(roundRect(-31, -98, 62, 76, 20), 'red').line('M0 -94V-26', '#FFE08A', 5).pill(-25, -50, 17, 14, 'coral', { gloss: false }).pill(9, -50, 17, 14, 'coral', { gloss: false });
    },
    wears: () => {
      if (step < 4) return;
      a.solid('M-37 -128C-42 -174 42 -174 37 -128Z', 'turquoise').pill(-41, -139, 82, 17, 'cream', { gloss: false }).ball(0, -168, 12, 11, 'cream', { gloss: false });
      a.tube('M-24 -92Q0 -78 24 -92', 16, 'turquoise', { gloss: false }).pill(8, -88, 16, 44, 'turquoise', { gloss: false });
    },
  });
};

/* ---------- From morning to night ---------- */

const ANNA: Person = { skin: 'skinLight', hair: 'orange', cut: 'long' };
function bed(a: Art, asleep: boolean) {
  a.pill(292, 130, 26, 130, 'bark', { gloss: false }).pill(50, 176, 22, 84, 'bark', { gloss: false });
  a.pill(58, 212, 246, 40, 'bark', { r: 14, gloss: false });
  a.solid(roundRect(216, 164, 80, 52, 24), 'snow');
  if (asleep) {
    a.group('translate(236 174) rotate(12)', () => a.solid(roundRect(-40, -34, 80, 70, 34), 'orange').ball(0, 0, 34, 32, 'skinLight', { gloss: false }).solid('M-35 2C-40 -44 40 -44 35 2C26 -16 14 -21 -4 -19C-18 -18 -29 -12 -35 2Z', 'orange', { shade: 0.05 }).eyes(0, 5, 28, 5, { closed: true }).cheeks(0, 14, 44, 7).smile(0, 14, 13));
    a.solid('M60 224C66 182 150 184 246 200C262 206 262 230 254 238H62Z', 'purple');
  } else {
    person(a, 226, 246, 1.02, { ...ANNA, top: 'sky', sits: true, left: [-52, -146], right: [50, -152], open: true });
    a.solid('M60 226C70 188 200 192 256 200C270 210 268 232 260 238H62Z', 'purple');
  }
  for (const [x, y] of [[94, 212], [138, 202], [180, 216]]) a.ball(x, y, 9, 9, 'yellow', { gloss: false });
}

export const day: DrawScene = (a, step) => {
  if (step === 0 || step === 5) {
    room(a, step ? '#5C63B8' : '#FFE3C7', step ? 'ink' : 'wood', 246);
    windowOf(a, 78, 34, step ? 'night' : 'dawn', 100);
    bed(a, step === 5);
    if (step) for (const [x, y, r] of [[284, 116, 5], [302, 92, 8], [330, 62, 12]]) puff(a, x, y, r, 0.75);
  } else if (step === 1) {
    room(a, '#FFF1BF', 'wood', 222);
    windowOf(a, 38, 30, 'dawn', 80);
    person(a, 214, 252, 1.24, { ...ANNA, top: 'leaf', sits: true, left: [-32, -52], right: [40, -88], holds: () => a.group('translate(40 -92) rotate(-50)', () => a.pill(-4, -4, 8, 40, 'metal', { gloss: false }).ball(0, -10, 10, 13, 'metal', { gloss: false })) });
    table(a, 48, 210, 304);
    a.solid('M160 182H244C244 212 160 212 160 182Z', 'blue').solid(ellipse(202, 182, 42, 9), 'cream', { shade: 0 });
    a.solid(roundRect(286, 158, 38, 52, 10), 'sky').flat('M291 172H319V204H291Z', '#FFFFFF').solid('M84 210C78 176 142 176 138 210Z', 'bark').line('M98 190V202M112 188V202M126 190V202', '#FFE9C2', 4);
  } else if (step === 2) {
    outdoors(a);
    a.solid(roundRect(222, 104, 158, 128, 12), 'coral').solid(polygon([[204, 112], [301, 48], [398, 112]], 0.12), 'blue').solid(roundRect(282, 172, 38, 62, 18), 'bark', { shade: 0.05 }).ball(301, 86, 14, 14, 'cream', { gloss: false }).line('M301 86V78M301 86H307', INK, 3);
    for (const x of [240, 338]) a.solid(roundRect(x, 132, 26, 30, 8), 'sky', { shade: 0.05 });
    a.flat('M286 234H318L262 300H96Z', '#FBDDA3');
    person(a, 138, 276, 1.16, { ...ANNA, top: 'leaf', legs: 'blue', left: [-34, -58], right: [42, -112], dress: () => a.pill(-24, -94, 10, 50, 'coral', { gloss: false }).pill(14, -94, 10, 50, 'coral', { gloss: false }) });
    a.pill(90, 176, 22, 58, 'coral', { gloss: false });
  } else if (step === 3) {
    outdoors(a, 'dawn');
    scenery.sun(a, 324, 150, 30);
    scenery.roundTree(a, 62, 226, 0.92);
    scenery.ground(a, [[0, 222], [200, 212], [400, 220]], 300, 'leaf', { rim: 6 });
    person(a, 172, 272, 1.16, { ...ANNA, top: 'leaf', legs: 'blue', left: [-46, -104], right: [48, -112], open: true });
    a.ball(284, 124, 30, 30, 'coral', { inside: () => a.line('M256 116C276 132 300 128 316 112M270 96C266 120 276 146 294 156', '#FFFFFF', 7) });
    a.line('M244 160L254 148M262 172L268 160', '#FFFFFF', 5, 0.8);
  } else {
    room(a, '#7F8FD6', 'metal', 232);
    windowOf(a, 36, 34, 'night', 84);
    a.solid(roundRect(262, 30, 104, 116, 30), 'cream').flat(roundRect(272, 40, 84, 96, 22), '#D9F2FF').line('M288 74L312 50M292 98L336 54', '#FFFFFF', 7, 0.9);
    person(a, 186, 276, 1.36, { ...ANNA, top: 'sky', legs: 'sky', shoes: 'coral', right: [30, -94], open: true, holds: () => a.group('translate(30 -96) rotate(-64)', () => a.pill(-4, -12, 8, 52, 'turquoise', { gloss: false }).pill(-9, 14, 8, 20, 'snow', { gloss: false })) });
    a.dot(178, 124, 5, 5, '#FFFFFF').dot(196, 128, 4, 4, '#FFFFFF');
    a.solid('M262 190H372C372 226 346 236 317 236C288 236 262 226 262 190Z', 'snow').pill(304, 230, 26, 76, 'snow', { gloss: false }).tube('M340 190V172C340 160 322 160 322 172', 9, 'metal', { gloss: false });
    for (const [x, y, r] of [[236, 92, 7], [224, 70, 5], [246, 66, 4]]) puff(a, x, y, r);
  }
};

