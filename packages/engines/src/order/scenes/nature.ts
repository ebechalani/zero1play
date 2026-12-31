// Stories of plants and animals.
import { ellipse, INK, polygon, roundRect, type Art } from '@zero1/art/kit.ts';
import * as scenery from '@zero1/art/scenery.ts';
import { bitten, leaf, outdoors, sky, type DrawScene } from './parts.ts';

/* ---------- From a seed to a flower ---------- */

function soil(a: Art) {
  sky(a);
  scenery.cloud(a, 80, 66, 0.34, { opacity: 0.9 });
  scenery.sun(a, 340, 52, 26);
  scenery.ground(a, [[0, 196], [120, 188], [280, 194], [400, 188]], 300, 'bark', { rim: 0 });
  for (const [x, y, r] of [[52, 232, 9], [112, 268, 7], [302, 236, 8], [352, 272, 10], [262, 280, 6]]) a.ball(x, y, r, r * 0.8, 'wood', { gloss: false });
}
const seed = (a: Art, x: number, y: number) => {
  a.ball(x, y, 14, 18, 'wood', { rotate: 20 });
  a.line(`M${x - 4} ${y - 9}Q${x + 5} ${y} ${x + 2} ${y + 11}`, '#8E5A34', 3, 0.7);
};

export const flower: DrawScene = (a, step) => {
  soil(a);
  if (step === 0) {
    a.flat('M150 186C160 246 240 246 250 188Z', '#57312B');
    a.tube('M218 -6C214 26 206 52 202 74', 30, 'skinTan').ball(203, 92, 18, 17, 'skinTan', { gloss: false }).ball(190, 108, 9, 13, 'skinTan', { gloss: false }).ball(214, 110, 9, 13, 'skinTan', { gloss: false });
    seed(a, 202, 150);
    a.line('M176 134V152M230 134V152', '#FFFFFF', 4, 0.8);
    return;
  }
  if (step === 1) {
    a.solid('M140 194C160 168 240 168 262 194C250 206 152 206 140 194Z', 'bark', { shade: 0.05 });
    seed(a, 202, 232);
    for (const [x, y] of [[176, 116], [196, 132], [186, 154], [212, 156], [204, 108]]) a.solid(`M${x} ${y - 11}C${x + 9} ${y + 2} ${x + 7} ${y + 11} ${x} ${y + 11}C${x - 7} ${y + 11} ${x - 9} ${y + 2} ${x} ${y - 11}Z`, 'blue', { shade: 0.1 });
    a.group('translate(290 78) rotate(-24)', () => {
      a.tube('M34 -26C78 -44 82 34 40 32', 11, 'coral', { gloss: false }).tube('M-34 22L-84 -14', 14, 'coral', { gloss: false });
      a.ball(-88, -17, 16, 11, 'coral', { rotate: 36, gloss: false });
      a.solid(roundRect(-42, -36, 84, 76, 22), 'coral').shine(-22, -18, 11, 6);
    });
    return;
  }
  const top = [0, 0, 168, 134, 112, 104][step];
  a.line('M200 200C196 224 206 240 200 262M200 222C188 232 176 234 168 246M202 226C214 236 224 236 232 250', '#FFE9C2', 5, 0.9);
  a.tube(`M200 196Q194 ${(196 + top) / 2} 200 ${top}`, step === 2 ? 9 : 12, 'forest');
  if (step === 2) return void (leaf(a, 200, 170, 38, 1), leaf(a, 200, 170, 38, -1));
  leaf(a, 198, 184, 62, 1);
  leaf(a, 198, 176, 62, -1);
  if (step === 3) return void (leaf(a, 200, 140, 42, 1), leaf(a, 200, 138, 42, -1));
  if (step === 4) {
    a.ball(200, 92, 25, 32, 'pink', { gloss: false }).line('M192 68Q186 90 194 114M208 68Q214 90 206 114', '#E45C99', 3, 0.7);
    a.solid('M172 100C180 132 220 132 228 100C216 112 210 104 200 114C190 104 184 112 172 100Z', 'leaf', { shade: 0.08 });
    return;
  }
  for (let i = 0; i < 8; i++) a.group(`rotate(${i * 45} 200 92)`, () => a.ball(200, 46, 21, 29, 'pink', { gloss: false }));
  a.ball(200, 92, 34, 33, 'yellow').eyes(200, 90, 24, 4).cheeks(200, 100, 40, 6).smile(200, 99, 14);
  a.group('translate(78 118) rotate(10)', () => {
    a.dot(-4, -17, 11, 15, '#FFFFFF', 0.85, -20).dot(10, -17, 11, 15, '#FFFFFF', 0.85, 20);
    a.ball(0, 0, 22, 15, 'yellow', { gloss: false, inside: () => a.flat('M-8 -20H-1V20H-8ZM8 -20H15V20H8Z', INK) }).dot(-15, -2, 2.6, 3.4, INK);
  });
};

/* ---------- From an egg to a hen ---------- */

function nest(a: Art, front = true) {
  if (!front) return void a.solid(ellipse(200, 232, 126, 34), 'wood', { shade: 0.1 });
  a.solid('M72 226C96 252 304 252 328 226C334 286 270 294 200 294C130 294 66 286 72 226Z', 'wood');
  a.line('M96 252L148 274M130 246L190 282M214 280L262 248M250 280L306 252M158 286L226 262M86 262L118 284', '#C98A4B', 5, 0.75);
  a.line('M112 258L160 250M236 266L290 262', '#FFF3D6', 4, 0.8);
}
const CRACK = 'M136 170L158 150L176 174L198 150L220 176L242 152L264 172';
const eggShape = 'M200 62C240 62 268 124 268 172C268 222 238 252 200 252C162 252 132 222 132 172C132 124 160 62 200 62Z';

function chick(a: Art, x: number, y: number, s: number, legs = true) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    if (legs) a.line('M-14 44V62M14 44V62M-24 64H-6M4 64H22', '#E66A1F', 6);
    a.ball(0, 10, 44, 40, 'yellow', { gloss: false }).ball(0, -36, 33, 31, 'yellow');
    a.ball(-42, 8, 13, 22, 'yellow', { rotate: 24, gloss: false }).ball(42, 8, 13, 22, 'yellow', { rotate: -24, gloss: false });
    a.eyes(0, -40, 30, 5).cheeks(0, -28, 46, 7);
    a.solid(polygon([[-9, -34], [9, -34], [0, -20]], 0.25), 'orange', { shade: 0.1 });
  });
}

export const hen: DrawScene = (a, step) => {
  outdoors(a);
  if (step < 4) nest(a, false);
  if (step < 2) {
    a.solid(eggShape, 'cream').shine(172, 112, 13, 24, 24, 0.8);
    if (step === 1) a.line(CRACK, '#8E5A34', 6).line('M176 174L170 196M220 176L228 196', '#8E5A34', 5);
    nest(a);
  } else if (step === 2) {
    chick(a, 200, 160, 1.12, false);
    a.solid('M132 176L154 160L176 184L200 160L222 184L246 160L268 176C268 222 238 252 200 252C162 252 132 222 132 176Z', 'cream', { shade: 0.06 });
    a.group('translate(214 74) rotate(16)', () => a.solid('M-44 18C-42 -18 -20 -36 0 -36C20 -36 42 -18 44 18L28 4L12 18L-4 4L-22 18Z', 'cream', { shade: 0.08 }));
    nest(a);
  } else if (step === 3) {
    a.group('translate(96 246) rotate(-8)', () => a.solid('M-42 -20L-24 -6L-8 -22L10 -6L26 -22L42 -12C40 20 20 28 0 28C-22 28 -42 16 -42 -20Z', 'cream', { shade: 0.1 }));
    a.group('translate(322 252) rotate(150)', () => a.solid('M-34 -14L-18 -2L-4 -16L12 -2L34 -14C32 16 16 24 0 24C-18 24 -34 12 -34 -14Z', 'cream', { shade: 0.1 }));
    chick(a, 204, 176, 1.24);
  } else {
    a.line('M176 226V262M226 226V262M160 266H190M210 266H240', '#E66A1F', 9);
    a.solid('M288 88C326 92 334 134 312 160L276 168Z', 'red');
    a.solid('M112 116C112 60 178 56 184 104C190 138 236 138 264 118C290 100 314 92 312 126C310 198 270 236 202 236C140 236 112 180 112 116Z', 'snow').ball(214, 172, 50, 33, 'snow', { rotate: 10, gloss: false });
    a.line('M196 196Q218 206 246 192M206 180Q222 188 240 178', '#A9B7E2', 5, 0.8);
    for (const [x, y] of [[124, 66], [144, 56], [164, 66]]) a.ball(x, y, 12, 15, 'red', { gloss: false });
    a.solid(polygon([[118, 100], [118, 124], [86, 114]], 0.2), 'orange').ball(118, 140, 9, 15, 'red', { gloss: false });
    a.dot(142, 104, 6.4, 8, INK).dot(140, 101, 2.2, 2.6, '#FFFFFF').dot(156, 122, 9, 6, '#FF6B6B', 0.35);
    chick(a, 342, 226, 0.46);
  }
};

/* ---------- From a caterpillar to a butterfly ---------- */

function twig(a: Art) {
  sky(a);
  scenery.sun(a, 52, 44, 24);
  a.dot(330, 236, 120, 90, '#B7E77B', 0.35).dot(60, 262, 130, 90, '#7FD08A', 0.3);
  a.tube('M-10 62C120 40 280 74 412 44', 20, 'bark');
}
/** A big leaf hanging from the twig. `bites` were taken out of its edge. */
function meal(a: Art, bites: number) {
  const d = 'M196 58C98 84 74 186 130 262C224 254 294 172 236 62Z';
  a.tube('M212 46L214 72', 9, 'forest', { gloss: false });
  const eaten = [[262, 118, 26], [252, 166, 28], [216, 218, 34], [164, 256, 28]].slice(0, bites);
  bitten(a, eaten, () => {
    a.solid(d, 'leaf', { inside: () => a.line('M212 70C196 140 170 200 132 258M196 122L128 138M182 166L112 190M206 120L256 142M190 166L240 186', '#2E9E5B', 5, 0.55) });
  });
}
function crawler(a: Art, x: number, y: number, s: number, count: number) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    for (let i = count; i > 0; i--) {
      const [cx, cy] = [i * 30, i % 2 ? -9 : 0];
      a.line(`M${cx - 6} ${cy + 18}V${cy + 30}M${cx + 6} ${cy + 18}V${cy + 30}`, '#C9620F', 6);
      a.ball(cx, cy, 24, 24, i % 2 ? 'lime' : 'yellow', { gloss: false });
    }
    a.line('M-10 -28L-18 -48M10 -28L16 -48', '#C9620F', 5).ball(-18, -50, 6, 6, 'coral', { gloss: false }).ball(16, -50, 6, 6, 'coral', { gloss: false });
    a.ball(0, -4, 31, 30, 'yellow').eyes(-2, -6, 24, 4.6).cheeks(-2, 5, 38, 6).smile(-2, 5, 13);
  });
}

export const butterfly: DrawScene = (a, step) => {
  twig(a);
  if (step === 0) {
    meal(a, 0);
    for (const [x, y] of [[166, 142], [186, 158], [160, 168]]) a.ball(x, y, 12, 14, 'cream');
  } else if (step === 1) {
    meal(a, 1);
    crawler(a, 142, 168, 0.72, 3);
  } else if (step === 2) {
    meal(a, 4);
    crawler(a, 116, 186, 1.18, 5);
  } else if (step === 3) {
    a.tube('M206 58V84', 6, 'cream', { gloss: false });
    a.solid('M206 78C250 84 262 138 246 186C236 220 220 246 206 258C192 246 176 220 166 186C150 138 162 84 206 78Z', 'lime', { inside: () => a.line('M156 122Q206 142 256 122M158 154Q206 174 254 154M168 190Q206 208 244 190M182 220Q206 232 230 220', '#4C8A3A', 5, 0.55) }).shine(184, 110, 8, 18, 14, 0.7);
    leaf(a, 306, 62, 70, 1);
  } else {
    a.group('translate(200 168)', () => {
      for (const side of [-1, 1]) a.group(`scale(${side} 1)`, () => {
        a.solid('M8 6C52 6 104 32 88 74C70 108 18 78 8 22Z', 'pink', { shade: 0.05 }).ball(58, 54, 15, 14, 'yellow', { gloss: false });
        a.solid('M8 0C18 -78 92 -118 128 -78C154 -36 88 16 8 14Z', 'purple', { shade: 0.05 }).ball(92, -50, 21, 19, 'sky', { gloss: false }).ball(50, -24, 11, 10, 'pink', { gloss: false });
      });
      a.line('M-6 -48C-12 -72 -26 -84 -38 -86M6 -48C12 -72 26 -84 38 -86', INK, 5).dot(-40, -86, 6, 6, INK).dot(40, -86, 6, 6, INK);
      a.pill(-11, -26, 22, 92, 'yellow', { gloss: false }).ball(0, -36, 21, 20, 'yellow').eyes(0, -38, 18, 3.4).smile(0, -29, 10);
    });
  }
};

/* ---------- An apple is eaten ---------- */

export const apple: DrawScene = (a, step) => {
  a.flat('M0 0H400V300H0Z', a.linear([[0, '#FFF3C9'], [1, '#FFE08A']]));
  a.solid(ellipse(200, 262, 150, 26), 'snow', { shade: 0.12 }).dot(200, 256, 112, 15, '#D5DEF7', 0.7);
  a.tube('M200 74C198 54 206 38 218 30', 11, 'bark', { gloss: false });
  leaf(a, 210, 52, 58, 1);
  const whole = 'M200 78C160 48 88 68 86 144C84 216 142 264 178 256C192 252 208 252 222 256C258 264 316 216 314 144C312 68 240 48 200 78Z';
  if (step === 0) return void a.solid(whole, 'red').shine(134, 112, 14, 26, 30, 0.8);
  if (step === 3) {
    a.solid('M200 74C240 62 282 74 268 100C230 118 222 140 224 164C226 190 236 210 262 226C268 252 238 260 222 254C208 250 192 250 178 254C162 260 132 252 138 226C164 210 174 190 176 164C178 140 170 118 132 100C118 74 160 62 200 74Z', 'cream', { shade: 0.05 });
    a.solid('M200 74C240 60 290 74 268 100C228 88 172 88 132 100C110 74 160 60 200 74Z', 'red', { shade: 0.1 }).solid('M138 226C172 238 228 238 262 226C272 252 238 262 222 254C208 250 192 250 178 254C162 262 128 252 138 226Z', 'red', { shade: 0.1 });
    return void a.ball(192, 158, 6, 11, 'bark', { rotate: 16, gloss: false }).ball(209, 172, 6, 11, 'bark', { rotate: -16, gloss: false });
  }
  const bites = step === 1 ? [[318, 128, 44]] : [[318, 102, 46], [292, 160, 50], [304, 220, 48], [82, 130, 36]];
  bitten(a, bites, () => {
    a.solid(whole, 'red', { inside: () => {
      for (const [x, y, r] of bites) a.dot(x, y, r + 9, r + 9, '#FFF3DC');
      if (step === 2) a.ball(226, 158, 6, 11, 'bark', { gloss: false }).ball(216, 188, 6, 11, 'bark', { gloss: false });
    } });
    a.shine(134, 112, 14, 26, 30, step === 1 ? 0.8 : 0);
  });
};
