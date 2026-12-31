// The life of Louis Braille, and how people wrote and sent messages.
import { INK, polygon, roundRect, type Art } from '@zero1/art/kit.ts';
import * as scenery from '@zero1/art/scenery.ts';
import { heart, outdoors, person, room, sky, table, windowOf, type DrawScene, type Person } from './parts.ts';

const LOUIS: Person = { skin: 'skinLight', hair: 'yellow', top: 'blue', legs: 'ink' };

/** Six raised dots of one letter. `which` counts down the left column, then down the right one. */
function cell(a: Art, x: number, y: number, r: number, which: readonly number[]) {
  for (let i = 0; i < 6; i++) {
    const [cx, cy] = [x + Math.floor(i / 3) * r * 3, y + (i % 3) * r * 3];
    if (which.includes(i + 1)) a.shadow(cx + r * 0.35, cy + r * 0.5, r * 1.4, r * 1.3, 0.35).ball(cx, cy, r, r, 'cream', { gloss: false });
    else a.dot(cx, cy, r * 0.42, r * 0.42, '#D9AE7C', 0.75);
  }
}
/** His name in his own letters. */
const LOUIS_DOTS = [[1, 2, 3], [1, 3, 5], [1, 3, 6], [2, 4], [2, 3, 4]];
const BRAILLE_DOTS = [[1, 2], [1, 2, 3, 5], [1], [2, 4], [1, 2, 3], [1, 2, 3], [1, 5]];

/** Hands that read. */
function hand(a: Art, x: number, y: number, flip = false) {
  a.group(`translate(${x} ${y}) scale(${flip ? -1 : 1} 1) rotate(-14)`, () => {
    a.tube('M14 66C22 100 30 130 34 190', 40, 'blue', { gloss: false });
    for (const [dx, len] of [[-22, 42], [-5, 52], [12, 48], [28, 36]]) a.pill(dx - 8, 22 - len, 16, len + 24, 'skinLight', { gloss: false });
    a.solid(roundRect(-31, 16, 70, 56, 26), 'skinLight', { shade: 0.05 }).tube('M-24 48C-44 40 -48 28 -50 16', 16, 'skinLight', { gloss: false });
  });
}

export const braille: DrawScene = (a, step) => {
  if (step === 0) {
    outdoors(a, 'dawn');
    a.solid(roundRect(112, 116, 190, 126, 8), 'cream').solid(polygon([[90, 124], [207, 34], [324, 124]], 0.08), 'bark').solid(roundRect(246, 40, 26, 52, 6), 'metal');
    a.solid(roundRect(134, 146, 46, 44, 8), 'yellow', { shade: 0.03 }).line('M157 148V188M136 168H178', '#8E5A34', 5).solid(roundRect(232, 152, 46, 90, 20), 'bark');
    a.group('translate(118 254)', () => {
      a.solid('M-50 -28H50C48 8 28 20 0 20C-28 20 -48 8 -50 -28Z', 'wood').tube('M-46 24Q0 44 46 24', 9, 'bark', { gloss: false });
      a.ball(-14, -34, 23, 21, 'skinLight', { gloss: false }).solid('M-36 -36C-36 -64 8 -64 8 -36C-6 -48 -22 -48 -36 -36Z', 'yellow', { shade: 0.05 }).eyes(-14, -32, 18, 3.4, { closed: true }).smile(-14, -25, 9).solid('M-48 -26C-20 -20 20 -44 48 -26L46 -8H-46Z', 'sky');
    });
    scenery.bush(a, 352, 250, 0.7);
  } else if (step === 1) {
    room(a, '#F2D3A6', 'bark', 226);
    a.line('M40 58H360', '#7F4A33', 9);
    for (const [x, len] of [[70, 40], [104, 56], [330, 48]]) a.line(`M${x} 60V${60 + len}`, '#8593C4', 6).ball(x, 64 + len, 11, 14, 'metal', { gloss: false });
    a.line('M276 62C250 120 306 120 292 64', '#7F4A33', 9).line('M296 62C284 104 316 108 310 64', '#C98A4B', 7);
    // He was three years old and played with the tools for leather.
    person(a, 158, 262, 1.16, { ...LOUIS, top: 'red', sits: true, right: [46, -86], left: [-34, -52] });
    table(a, 34, 208, 330, 'wood');
    a.solid('M70 200C96 172 130 206 156 190L150 208H66Z', 'bark', { shade: 0.1 }).line('M82 196L140 200', '#FFE9C2', 3, 0.8);
    a.group('translate(218 160) rotate(28)', () => a.solid(polygon([[-4, 0], [4, 0], [0, 40]], 0.1), 'metal', { shade: 0.1 }).ball(0, -10, 13, 17, 'bark'));
    a.group('translate(300 198) rotate(64)', () => a.pill(-5, -34, 10, 58, 'bark', { gloss: false }).pill(-18, -46, 36, 20, 'metal', { gloss: false }));
  } else if (step === 2) {
    outdoors(a, 'day', 'sand', 226);
    a.solid(roundRect(132, 58, 258, 180, 8), 'cream', { shade: 0.03 }).solid(roundRect(120, 44, 284, 26, 8), 'metal');
    for (const x of [150, 206, 318]) for (const y of [88, 156]) if (!(y === 156 && x === 262)) a.solid(roundRect(x, y, 38, 48, 8), 'sky', { shade: 0.04 }).line(`M${x + 19} ${y}V${y + 48}M${x} ${y + 24}H${x + 38}`, '#FFFFFF', 4);
    a.solid(roundRect(256, 152, 52, 86, 24), 'turquoise').ball(298, 200, 4, 4, 'yellow', { gloss: false }).solid(roundRect(258, 88, 48, 42, 8), 'yellow', { shade: 0.04 });
    person(a, 92, 280, 1.14, { ...LOUIS, closed: true, right: [52, -56], left: [-36, -52] });
    a.tube('M152 216L166 280', 6, 'snow', { gloss: false }).solid(roundRect(34, 222, 48, 38, 8), 'bark').line('M48 222C48 208 68 208 68 222', '#57312B', 5);
  } else if (step === 3) {
    room(a, '#D7DDFB', 'wood', 222);
    windowOf(a, 294, 28, 'night', 78);
    person(a, 124, 258, 1.2, { ...LOUIS, closed: true, sits: true, right: [60, -56], left: [-20, -52] });
    a.solid(roundRect(198, 34, 78, 112, 18), 'cream');
    cell(a, 221, 58, 11, [1, 2, 3, 4, 5, 6]);
    table(a, 24, 206, 352, 'bark');
    a.group('translate(224 186) rotate(-4)', () => {
      a.solid(roundRect(-64, -26, 150, 46, 6), 'snow', { shade: 0.03 });
      [[1, 2], [1], [1, 4]].forEach((letter, i) => cell(a, -46 + i * 30, -14, 3.8, letter));
    });
    a.group('translate(206 160) rotate(20)', () => a.ball(0, -10, 10, 12, 'bark', { gloss: false }).line('M0 2V22', '#8593C4', 5));
  } else if (step === 4) {
    a.flat('M0 0H400V300H0Z', a.linear([[0, '#F7C98F'], [1, '#C98A4B']]));
    a.solid('M22 44C90 24 160 28 200 50C240 28 310 24 378 44V244C310 226 240 232 200 254C160 232 90 226 22 244Z', 'red', { shade: 0.03 });
    a.solid('M34 36C96 20 160 26 200 46V240C160 220 96 214 34 230Z', 'cream', { shade: 0.03 }).solid('M366 36C304 20 240 26 200 46V240C240 220 304 214 366 230Z', 'cream', { shade: 0.03 });
    a.line('M200 48V238', '#D9AE7C', 5, 0.7);
    LOUIS_DOTS.forEach((letter, i) => cell(a, 52 + i * 28, 62, 4.8, letter));
    BRAILLE_DOTS.forEach((letter, i) => cell(a, 226 + (i % 4) * 34, 62 + Math.floor(i / 4) * 60, 4.8, letter));
  } else {
    room(a, '#FFE6B5', 'wood', 238);
    a.solid(roundRect(30, 28, 128, 62, 12), 'leaf', { shade: 0.04 }).line('M50 48H118M50 68H92', '#FFFFFF', 6, 0.7);
    [[116, 'skinDeep', 'ink', 'curly', 'purple'], [284, 'skinTan', 'bark', 'long', 'coral']].forEach(([x, skin, hair, cut, top]) =>
      person(a, x as number, 270, 1.22, { skin, hair, cut, top, sits: true, closed: true, open: true, left: [-26, -56], right: [26, -56] } as Person));
    a.pill(0, 214, 400, 22, 'bark', { r: 8, gloss: false });
    for (const x of [116, 284]) {
      a.solid(`M${x - 62} 196C${x - 34} 186 ${x - 12} 190 ${x} 198C${x + 12} 190 ${x + 34} 186 ${x + 62} 196V222C${x + 34} 214 ${x + 12} 218 ${x} 226C${x - 12} 218 ${x - 34} 214 ${x - 62} 222Z`, 'cream', { shade: 0.05 });
      for (const dx of [-46, -30, 22, 38]) cell(a, x + dx, 200, 2.4, [1, 2, 4]);
      a.ball(x - 28, 202, 10, 8, x < 200 ? 'skinDeep' : 'skinTan', { gloss: false }).ball(x + 32, 202, 10, 8, x < 200 ? 'skinDeep' : 'skinTan', { gloss: false });
    }
    a.flat(heart(200, 92, 14), '#FF6B6B');
  }
  if (step === 4) {
    hand(a, 118, 166, true);
    hand(a, 282, 166);
  }
};

/* ---------- Messages ---------- */

export const messages: DrawScene = (a, step) => {
  if (step === 0) {
    sky(a, 'dawn');
    scenery.sun(a, 330, 60, 28);
    // A tower of steps, as in the first cities.
    for (const [x, y, w] of [[226, 196, 180], [250, 164, 132], [276, 132, 80]]) a.solid(roundRect(x, y, w, 36, 4), 'sand', { shade: 0.08 });
    scenery.palm(a, 40, 236, 0.86);
    scenery.ground(a, [[0, 228], [200, 222], [400, 230]], 300, 'sand');
    a.group('translate(178 176) rotate(-7)', () => {
      a.solid(roundRect(-78, -62, 156, 124, 26), 'orange').solid(roundRect(-66, -51, 132, 100, 20), { light: '#F7C08A', base: '#E99B5C', deep: '#C9743E', shade: '#8E4A2C' }, { shade: 0 });
      for (const [x, y, kind] of [[-46, -30, 0], [-14, -30, 1], [20, -30, 0], [46, -30, 2], [-46, 2, 2], [-12, 2, 0], [22, 2, 1], [48, 2, 0], [-44, 32, 1], [-10, 32, 2], [24, 32, 0]]) {
        a.solid(polygon([[x - 9, y - 8], [x + 9, y - 8], [x, y + 3]], 0.1), 'bark', { shade: 0 }).line(`M${x} ${y}V${y + 13}`, '#8E4A2C', 4);
        if (kind > 0) a.line(`M${x - 9} ${y + 7}H${x + (kind > 1 ? 10 : 2)}`, '#8E4A2C', 4);
      }
    });
    a.group('translate(276 118) rotate(38)', () => a.solid(polygon([[-9, -70], [9, -70], [9, 40], [0, 54], [-9, 40]], 0.1), 'lime', { shade: 0.14 }));
    a.ball(300, 90, 17, 16, 'skinTan', { gloss: false }).tube('M306 88C344 76 376 80 410 96', 26, 'skinTan', { gloss: false });
  } else if (step === 1) {
    sky(a);
    a.solid(polygon([[214, 222], [306, 78], [398, 222]], 0.03), 'sand', { shade: 0.12 }).solid(polygon([[148, 222], [204, 136], [260, 222]], 0.03), 'sand', { shade: 0.12 });
    scenery.sun(a, 60, 54, 26);
    scenery.ground(a, [[0, 220], [200, 214], [400, 222]], 300, 'sand');
    a.group('translate(176 186) rotate(-4)', () => {
      a.solid(roundRect(-122, -44, 236, 92, 4), 'yellow', { shade: 0.03, inside: () => { for (let x = -110; x < 114; x += 17) a.line(`M${x} -44V48`, '#C9620F', 2, 0.22); for (let y = -36; y < 48; y += 15) a.line(`M-122 ${y}H114`, '#C9620F', 2, 0.18); } });
      a.pill(-136, -54, 26, 114, 'sand', { gloss: false }).pill(102, -54, 26, 114, 'sand', { gloss: false });
      // Little pictures: a bird, water, an eye, the sun, a boat.
      a.solid('M-94 -4C-96 -22 -80 -28 -74 -18L-52 0C-62 12 -84 12 -94 -4Z', 'ink', { shade: 0 }).line('M-78 8V20M-70 8V20', INK, 3.5);
      a.line('M-36 -20l8 -8l8 8l8 -8l8 8M-36 -4l8 -8l8 8l8 -8l8 8M-36 12l8 -8l8 8l8 -8l8 8', '#1B46B8', 4);
      a.line('M22 -6Q40 -26 58 -6Q40 8 22 -6ZM40 4V20M44 4C52 12 60 12 62 6', INK, 4).dot(40, -8, 6, 6, INK);
      a.ball(80, -16, 9, 9, 'red', { gloss: false }).line('M66 10C72 22 90 22 96 10ZM81 8V-2', INK, 4);
    });
    a.group('translate(300 214) rotate(30)', () => a.pill(-5, -74, 10, 96, 'lime', { gloss: false }).solid(polygon([[-5, 20], [5, 20], [0, 34]], 0.1), 'ink', { shade: 0 }));
  } else if (step === 2) {
    room(a, '#E9CFA5', 'bark', 236);
    a.solid(roundRect(64, 28, 26, 224, 8), 'bark').solid(roundRect(224, 28, 26, 224, 8), 'bark').solid(roundRect(50, 26, 214, 28, 10), 'bark');
    a.pill(148, 44, 20, 74, 'metal', { gloss: false }).tube('M158 78L238 64', 11, 'wood', { gloss: false }).ball(242, 62, 12, 12, 'orange', { gloss: false });
    a.solid(roundRect(98, 114, 120, 26, 8), 'wood').solid(roundRect(84, 190, 148, 30, 8), 'wood');
    a.solid(roundRect(100, 172, 116, 20, 4), 'metal', { shade: 0.06 });
    for (let i = 0; i < 7; i++) a.solid(roundRect(106 + i * 15, 164, 11, 13, 2), 'ink', { shade: 0.05 });
    a.group('translate(318 200)', () => {
      a.solid(roundRect(-50, -60, 104, 104, 6), 'cream', { shade: 0.03 }).solid(roundRect(-42, -50, 26, 26, 5), 'red', { shade: 0.04 });
      a.line('M-6 -44H42M-6 -30H42M-40 -12H42M-40 2H42M-40 16H42M-40 30H16', INK, 5, 0.75).flat('M-34 -30L-29 -44L-24 -30Z', '#FFE08A');
    });
    a.line('M286 84H372M300 84V112M336 84V108', '#7F4A33', 5).solid(roundRect(284, 90, 32, 40, 3), 'cream', { shade: 0.03 }).solid(roundRect(326, 90, 32, 40, 3), 'cream', { shade: 0.03 });
    a.line('M291 102H309M291 113H309M333 102H351M333 113H351', INK, 3, 0.6);
  } else if (step === 3) {
    a.flat('M0 0H400V300H0Z', a.linear([[0, '#CFE6FF'], [1, '#93B8FF']]));
    a.shadow(208, 248, 170, 26, 0.25);
    a.group('translate(196 158) rotate(-5)', () => {
      a.solid(roundRect(-150, -88, 300, 176, 14), 'cream', { shade: 0.03 }).line('M-108 24H20M-108 48H-14', '#8593C4', 7);
      // The first stamp was black. This one shows a crown, so that nobody has to look like a queen.
      a.solid(roundRect(56, -70, 76, 88, 4), 'snow', { shade: 0.02 }).solid(roundRect(63, -63, 62, 74, 3), 'ink', { shade: 0.04 }).solid('M74 -8L70 -40L84 -24L94 -46L104 -24L118 -40L114 -8Z', 'yellow', { shade: 0.06 });
      a.line('M22 -48a34 34 0 1 0 30 50M-52 -40H8M-52 -26H-8M-52 -12H4', '#E0455A', 5, 0.75);
    });
  } else if (step === 4) {
    room(a, '#F6D9AE', 'bark', 232);
    a.solid(roundRect(24, 26, 92, 74, 10), 'bark', { shade: 0.05 }).solid(roundRect(34, 36, 72, 54, 5), 'sky', { shade: 0 }).solid('M34 90L58 60L74 76L86 64L106 84V90Z', 'leaf', { shade: 0 });
    a.solid(roundRect(222, 214, 130, 26, 10), 'bark').pill(276, 100, 22, 122, 'ink', { gloss: false });
    a.tube('M288 118C314 112 326 98 334 84', 11, 'yellow', { gloss: false }).solid(polygon([[318, 66], [362, 84], [336, 104]], 0.2), 'yellow', { shade: 0.08 });
    a.solid('M272 96C258 88 246 80 238 66L262 52C268 70 278 80 290 84Z', 'ink', { shade: 0.06 }).ball(287, 92, 17, 17, 'yellow', { gloss: false });
    person(a, 146, 290, 1.32, { hair: 'bark', top: 'ink', legs: 'ink', right: [54, -116], left: [-36, -56], dress: (b) => b.flat('M-10 -96L0 -66L10 -96Z', '#FFFFFF').solid('M-10 -92L0 -86L10 -92V-80L0 -86L-10 -80Z', 'red', { shade: 0 }), open: true });
    a.line('M236 44Q226 58 234 72M222 36Q208 58 220 80', '#FFFFFF', 6, 0.9);
    a.line('M352 226C384 222 372 262 404 254', INK, 6);
  } else {
    room(a, '#CFF3EC', 'wood', 232);
    a.solid(roundRect(96, 32, 208, 150, 22), 'cream').solid(roundRect(112, 47, 176, 114, 16), 'ink', { shade: 0.02 }).pill(182, 180, 36, 22, 'metal', { gloss: false }).pill(142, 198, 116, 16, 'metal', { gloss: false });
    a.group('translate(178 104)', () => a.solid(roundRect(-46, -31, 92, 62, 10), 'sky', { shade: 0.05 }).line('M-38 -23L0 6L38 -23', '#2F7DCB', 7));
    a.line('M250 92A15 15 0 1 0 250 116M250 104a7 7 0 1 0 -14 0a7 7 0 1 0 14 0V108Q256 116 262 106Q264 84 244 82', '#FFE08A', 5);
    a.solid(roundRect(78, 226, 212, 40, 12), 'snow');
    for (let i = 0; i < 9; i++) a.pill(90 + i * 21.4, 233, 16, 10, 'metal', { r: 4, gloss: false }).pill(96 + i * 20, 248, 16, 10, 'metal', { r: 4, gloss: false });
    a.ball(334, 244, 19, 25, 'coral').line('M334 222V238', '#FFFFFF', 4, 0.8);
  }
};
