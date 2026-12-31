// Stories of things that somebody makes or carries.
import { polygon, roundRect, type Art, type Paint, type RampName } from '@zero1/art/kit.ts';
import * as scenery from '@zero1/art/scenery.ts';
import { heart, outdoors, person, room, table, windowOf, type DrawScene } from './parts.ts';

/* ---------- A house is built ---------- */

function bricks(a: Art, x: number, y: number, cols: number, rows: number) {
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) a.pill(x + col * 31 + (row % 2) * 9, y - row * 18 - 18, 28, 16, 'orange', { r: 5, gloss: false });
}
export const house: DrawScene = (a, step) => {
  outdoors(a);
  if (step === 5) {
    scenery.sun(a, 46, 48, 24);
    scenery.roundTree(a, 356, 240, 0.86, { fruit: 'red' });
  }
  a.solid(roundRect(78, 236, 222, 26, 8), 'metal', { shade: 0.1 });
  if (step === 0) {
    bricks(a, 112, 238, 5, 3);
    bricks(a, 318, 262, 2, 2);
    a.solid('M30 206H92L78 244H44Z', 'red').ball(50, 254, 14, 14, 'ink', { gloss: false }).tube('M88 210L116 200M78 244L88 262', 6, 'metal', { gloss: false }).ball(60, 204, 26, 10, 'sand', { gloss: false });
    return;
  }
  const wall: Paint = step === 5 ? 'cream' : 'orange';
  const top = step === 1 ? 188 : 128;
  a.solid(roundRect(90, top, 198, 240 - top, 6), wall, { shade: 0.03, inside: () => {
    if (step < 5) for (let y = top; y < 240; y += 18) a.line(`M90 ${y}H288${[0, 1, 2, 3, 4, 5].map((i) => `M${104 + i * 36 + ((y / 18) % 2) * 14} ${y}V${y + 18}`).join('')}`, '#E66A1F', 3, 0.5);
  } });
  if (step === 1) return void (bricks(a, 318, 262, 2, 2), person(a, 46, 272, 0.98, { top: 'blue', legs: 'ink', hair: 'yellow', skin: 'skinTan', right: [44, -86], wears: (b) => b.solid('M-37 -134C-38 -172 38 -172 37 -134Z', 'yellow').pill(-44, -140, 88, 12, 'yellow', { gloss: false }), holds: (b) => b.pill(32, -104, 28, 16, 'orange', { r: 5, gloss: false }) }));
  const hole = step === 5 ? null : '#7F4A33';
  a.solid(roundRect(168, 172, 44, 68, 10), step === 5 ? 'turquoise' : { light: hole!, base: hole!, deep: hole!, shade: hole! }, { shade: 0.03 });
  for (const x of [108, 230]) {
    a.solid(roundRect(x, 156, 42, 42, 8), step === 5 ? 'sky' : { light: hole!, base: hole!, deep: hole!, shade: hole! }, { shade: 0.03 });
    if (step === 5) a.line(`M${x + 21} 158V196M${x + 2} 177H${x + 40}`, '#FFFFFF', 5).pill(x - 5, 198, 52, 9, 'pink', { gloss: false });
  }
  if (step === 2) return void a.tube('M322 262L300 108M352 262L330 106M318 226L346 224M312 190L340 188M308 154L336 152M303 120L331 118', 7, 'wood', { gloss: false });
  if (step === 3) {
    for (const x of [92, 141, 189, 237, 286]) a.tube(`M189 46L${x} 130`, 9, 'wood', { gloss: false });
    a.tube('M70 132H308', 11, 'wood', { gloss: false }).tube('M70 132L189 44L308 132', 11, 'wood', { gloss: false });
    return;
  }
  a.solid(roundRect(236, 46, 28, 56, 6), 'bark', { shade: 0.1 });
  a.solid(polygon([[58, 138], [189, 34], [320, 138]], 0.08), 'red', { inside: () => {
    for (const [y, n] of [[72, 4], [96, 6], [120, 9]]) for (let i = 0; i < n; i++) a.line(`M${189 - n * 15 + i * 30} ${y}q15 13 30 0`, '#A92B55', 4, 0.45);
  } });
  if (step === 4) return;
  a.ball(203, 208, 4, 4, 'yellow', { gloss: false });
  a.solid(heart(189, 104, 13), 'yellow', { shade: 0.05 });
  for (const [x, y, r] of [[256, 32, 9], [270, 16, 12]]) a.ball(x, y, r, r * 0.9, 'snow', { gloss: false });
  for (const [x, paint] of [[52, 'pink'], [106, 'yellow'], [304, 'coral']] as [number, RampName][]) scenery.flower(a, x, 272, 0.62, { paint });
};

/* ---------- A letter travels ---------- */

const envelope = (a: Art, x: number, y: number, s: number, turn = 0) =>
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => a.solid(roundRect(-36, -25, 72, 50, 8), 'cream', { shade: 0.06 }).line('M-31 -20L0 4L31 -20', '#D9AE7C', 5).flat(heart(0, 4, 8), '#FF6B6B'));

export const letter: DrawScene = (a, step) => {
  if (step === 0 || step === 4) {
    room(a, step ? '#FFD9E6' : '#CFE6FF', 'wood', 232);
    windowOf(a, 292, 34, 'day', 76);
    if (step === 0) {
      person(a, 172, 262, 1.3, { skin: 'skinDeep', hair: 'ink', cut: 'curly', top: 'yellow', sits: true, right: [34, -52], left: [-40, -54] });
      table(a, 44, 208, 312, 'bark');
      a.group('translate(216 198) rotate(-5)', () => a.solid(roundRect(-48, -22, 96, 32, 6), 'snow', { shade: 0.03 }).line('M-36 -11H18M-36 0H-4', '#8593C4', 4).flat(heart(32, -4, 8), '#FF6B6B'));
      a.group('translate(222 174) rotate(34)', () => a.pill(-5, -34, 10, 46, 'blue', { gloss: false }));
      return void envelope(a, 98, 196, 0.72);
    }
    a.solid(roundRect(94, 118, 172, 160, 40), 'turquoise').solid(roundRect(84, 210, 192, 60, 26), 'turquoise');
    person(a, 180, 276, 1.3, { hair: 'metal', cut: 'bun', top: 'purple', sits: true, right: [38, -74], left: [-38, -74], open: true, wears: (b) => b.raw('<g fill="none" stroke="#C9620F" stroke-width="3"><circle cx="-14" cy="-118" r="11"/><circle cx="14" cy="-118" r="11"/><path d="M-3 -118h6"/></g>') });
    a.solid(roundRect(130, 166, 100, 62, 8), 'snow', { shade: 0.03 }).line('M144 184H196M144 198H184M144 212H170', '#8593C4', 5).flat(heart(208, 206, 10), '#FF6B6B');
    a.flat(heart(68, 92, 15), '#FF6B6B').flat(heart(282, 156, 10), '#FF8FBC').flat(heart(46, 134, 9), '#FF8FBC');
    return;
  }
  outdoors(a);
  if (step === 1) {
    scenery.roundTree(a, 60, 226, 0.8);
    a.pill(278, 208, 26, 66, 'ink', { gloss: false }).solid(roundRect(232, 84, 120, 140, 34), 'yellow').pill(252, 118, 80, 17, 'ink', { gloss: false }).flat(roundRect(262, 158, 60, 38, 8), '#F08C1A').line('M267 164L292 182L317 164', '#FFE08A', 5);
    person(a, 142, 274, 1.18, { skin: 'skinDeep', hair: 'ink', cut: 'curly', top: 'yellow', right: [58, -118] });
    envelope(a, 232, 128, 0.72, -8);
  } else if (step === 2) {
    a.flat('M0 232H400V300H0Z', '#8593C4').line('M20 268H84M132 268H196M244 268H308M356 268H400', '#FFFFFF', 7, 0.9);
    scenery.pine(a, 40, 220, 0.6);
    scenery.pine(a, 366, 222, 0.7);
    a.solid('M76 108C76 92 86 84 100 84H226C262 84 292 112 304 150L326 160C340 166 344 176 344 190V222H76Z', 'yellow').solid('M234 104C256 106 274 126 282 152H234Z', 'sky', { shade: 0.05 });
    envelope(a, 150, 146, 1.1);
    a.line('M80 206H342', '#F08C1A', 6, 0.7).ball(334, 188, 9, 11, 'cream', { gloss: false });
    for (const x of [132, 290]) a.ball(x, 226, 29, 29, 'ink', { gloss: false }).ball(x, 226, 12, 12, 'metal', { gloss: false });
    a.line('M54 130H22M58 160H12M54 190H30', '#FFFFFF', 8, 0.9);
  } else {
    a.solid(roundRect(214, 76, 176, 176, 8), 'coral').solid(polygon([[194, 88], [302, 14], [410, 88]], 0.1), 'purple').solid(roundRect(260, 128, 68, 122, 28), 'turquoise').ball(314, 196, 5, 5, 'yellow', { gloss: false }).pill(276, 172, 36, 9, 'ink', { gloss: false }).solid(roundRect(346, 134, 34, 40, 8), 'sky', { shade: 0.05 });
    a.solid(roundRect(242, 248, 104, 16, 7), 'metal');
    person(a, 142, 278, 1.2, { skin: 'skinLight', hair: 'yellow', cut: 'long', top: 'blue', legs: 'ink', right: [56, -96], wears: (b) => b.solid('M-36 -136C-36 -170 36 -170 36 -136Z', 'yellow').solid('M-6 -142H46C52 -132 42 -130 -4 -132Z', 'ink', { shade: 0 }), dress: (b) => b.line('M-20 -92L20 -52', '#C98A4B', 7), left: [-34, -56] });
    a.solid(roundRect(82, 200, 56, 46, 12), 'bark').line('M84 212H136', '#FFE9C2', 4, 0.6);
    envelope(a, 226, 152, 0.72, -6);
  }
};

/* ---------- From a tree to a pencil ---------- */

function log(a: Art, x: number, y: number, width: number) {
  a.pill(x, y - 17, width, 34, 'bark', { r: 17, gloss: false }).ball(x + width - 13, y, 14, 17, 'wood', { gloss: false }).line(`M${x + width - 13} ${y - 8}A7 8 0 1 1 ${x + width - 14} ${y - 8}`, '#C98A4B', 3);
}
function pencil(a: Art, x: number, y: number, length: number, paint: Paint, turn = 0) {
  a.group(`translate(${x} ${y}) rotate(${turn})`, () => {
    a.solid(`M-13 0L0 -32L13 0Z`, 'sand', { shade: 0.08 }).solid('M-5 -20L0 -32L5 -20Z', paint, { shade: 0 });
    a.solid(roundRect(-13, -2, 26, length, 3), paint, { shade: 0.16 }).line(`M-4 4V${length - 8}`, '#FFFFFF', 4, 0.45).pill(-13, length - 12, 26, 16, 'pink', { r: 6, gloss: false });
  });
}

export const pencils: DrawScene = (a, step) => {
  if (step === 0) {
    outdoors(a);
    scenery.pine(a, 66, 232, 0.92);
    scenery.pine(a, 344, 236, 1);
    return void scenery.pine(a, 202, 262, 1.16);
  }
  if (step === 1) {
    outdoors(a);
    a.flat('M0 236H400V300H0Z', '#EDB96E');
    a.solid(roundRect(268, 116, 94, 116, 22), 'blue').solid(roundRect(306, 132, 46, 44, 12), 'sky', { shade: 0.05 }).pill(30, 206, 320, 24, 'metal', { gloss: false });
    for (const [x, y] of [[48, 188], [48, 153], [62, 118]]) log(a, x, y, x > 50 ? 176 : 204);
    a.tube('M46 108V204M254 108V204', 9, 'metal', { gloss: false });
    for (const x of [84, 148, 314]) a.ball(x, 246, 27, 27, 'ink', { gloss: false }).ball(x, 246, 11, 11, 'metal', { gloss: false });
    return;
  }
  room(a, step === 4 ? '#FFE9B8' : '#D5E6F2', step === 4 ? 'wood' : 'metal', 226);
  if (step === 2) {
    a.solid('M200 60L213 47L223 63L239 55L244 73L262 71L262 89L279 93L274 110L290 119L280 134L292 148H108L120 134L110 119L126 110L121 93L138 89L138 71L156 73L161 55L177 63L187 47Z', 'metal', { shade: 0.06 }).ball(200, 142, 24, 24, 'coral', { gloss: false });
    a.pill(16, 146, 368, 30, 'wood', { r: 6, gloss: false }).line('M36 157H136M250 162H352M170 166H206', '#C98A4B', 4, 0.7);
    a.solid(roundRect(28, 174, 344, 34, 12), 'turquoise').pill(56, 200, 26, 90, 'turquoise', { gloss: false }).pill(318, 200, 26, 90, 'turquoise', { gloss: false });
    for (const [x, y, r] of [[96, 268, 9], [130, 280, 7], [176, 272, 10], [222, 282, 7], [262, 270, 9], [292, 128, 5], [308, 108, 4], [312, 134, 4]]) a.ball(x, y, r, r * 0.7, 'sand', { gloss: false });
  } else if (step === 3) {
    a.solid(roundRect(20, 40, 128, 158, 26), 'purple').ball(84, 86, 24, 24, 'cream', { gloss: false }).line('M84 86L96 70', '#E0455A', 6).pill(44, 128, 80, 12, 'ink', { gloss: false }).ball(52, 170, 9, 9, 'yellow').ball(84, 170, 9, 9, 'leaf').ball(116, 170, 9, 9, 'coral');
    a.solid(roundRect(12, 196, 376, 34, 17), 'ink');
    for (const x of [42, 106, 170, 234, 298, 358]) a.ball(x, 213, 11, 11, 'metal', { gloss: false });
    (['red', 'yellow', 'blue', 'leaf'] as Paint[]).forEach((paint, i) => pencil(a, 186 + i * 56, 98, 96, paint));
  } else {
    person(a, 142, 268, 1.28, { skin: 'skinLight', hair: 'bark', top: 'leaf', sits: true, right: [58, -64], left: [-34, -52], open: true });
    table(a, 26, 210, 348, 'bark');
    a.group('translate(254 176)', () => {
      a.solid(roundRect(-60, -64, 132, 96, 8), 'snow', { shade: 0.03 });
      scenery.sun(a, 46, -40, 11);
      a.solid(roundRect(-30, -16, 44, 36, 4), 'yellow', { shade: 0.05 }).solid(polygon([[-38, -14], [-8, -42], [22, -14]], 0.1), 'red', { shade: 0.05 }).line('M-46 22H60', '#2E9E5B', 6);
    });
    pencil(a, 226, 184, 52, 'red', 144);
  }
};
