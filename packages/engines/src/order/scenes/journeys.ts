// How people travelled, and how they reached the stars.
import { ellipse, INK, polygon, roundRect, star, type Art } from '@zero1/art/kit.ts';
import * as scenery from '@zero1/art/scenery.ts';
import { moon, outdoors, person, puff, sky, stars, type DrawScene } from './parts.ts';

const wheel = (a: Art, x: number, y: number, r: number) => {
  a.ball(x, y, r, r, 'bark', { gloss: false }).ball(x, y, r * 0.78, r * 0.78, 'wood', { gloss: false }).line(`M${x - r * 0.7} ${y}H${x + r * 0.7}M${x} ${y - r * 0.7}V${y + r * 0.7}`, '#8E5A34', r * 0.16).ball(x, y, r * 0.24, r * 0.24, 'bark', { gloss: false });
};

/** Somebody in a white suit, floating or standing. */
function astronaut(a: Art, x: number, y: number, s: number, turn = 0) {
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => {
    a.solid(roundRect(-38, -92, 76, 66, 16), 'metal');
    a.pill(-24, -42, 21, 42, 'snow', { gloss: false }).pill(3, -42, 21, 42, 'snow', { gloss: false }).ball(-15, -3, 16, 9, 'metal', { gloss: false }).ball(15, -3, 16, 9, 'metal', { gloss: false });
    a.solid(roundRect(-29, -94, 58, 62, 22), 'snow').tube('M-24 -80Q-48 -72 -54 -96', 17, 'snow', { gloss: false }).tube('M24 -80Q46 -66 50 -44', 17, 'snow', { gloss: false }).ball(-55, -100, 10, 10, 'orange', { gloss: false }).ball(51, -40, 10, 10, 'orange', { gloss: false });
    a.pill(-14, -70, 28, 18, 'turquoise', { r: 6, gloss: false }).dot(-6, -61, 3, 3, '#FFE08A').dot(5, -61, 3, 3, '#FF6B6B');
    a.ball(0, -122, 40, 38, 'snow', { gloss: false }).solid(ellipse(0, -120, 29, 25), 'skinTan', { shade: 0.05 }).eyes(0, -120, 23, 4).cheeks(0, -111, 36, 5).smile(0, -110, 11, { open: true }).shine(-16, -134, 9, 5);
  });
}

function rocket(a: Art, x: number, y: number, s: number, turn = 0) {
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, () => {
    a.solid('M-16 82C-24 116 -8 126 0 152C8 126 24 116 16 82Z', 'orange', { shade: 0.03 }).solid('M-8 82C-12 104 -4 112 0 126C4 112 12 104 8 82Z', 'yellow', { shade: 0 });
    a.solid('M-28 30C-56 48 -58 74 -56 94L-22 76ZM28 30C56 48 58 74 56 94L22 76Z', 'coral', { shade: 0.05 });
    a.solid('M0 -104C38 -70 40 20 26 84H-26C-40 20 -38 -70 0 -104Z', 'snow', { inside: () => a.flat('M-40 -56H40V-120H-40Z', '#FF6B6B').flat('M-40 60H40V90H-40Z', '#2563EB') });
    a.ball(0, -18, 18, 18, 'metal', { gloss: false }).ball(0, -18, 13, 13, 'sky');
  });
}

function moonGround(a: Art, top = 214) {
  scenery.ground(a, [[0, top], [120, top - 10], [280, top + 4], [400, top - 8]], 300, 'metal', { rim: 6 });
  for (const [x, y, r] of [[60, 256, 26], [176, 278, 18], [338, 262, 30]]) a.dot(x, y, r, r * 0.4, '#8593C4', 0.7).dot(x + 2, y + 3, r * 0.8, r * 0.28, '#B7C4E6');
}

/** Our planet, seen from far away. */
function earth(a: Art, x: number, y: number, r: number) {
  a.dot(x, y, r * 1.35, r * 1.35, a.radial([[0, '#93B8FF', 0.7], [1, '#93B8FF', 0]]));
  a.ball(x, y, r, r, 'blue', { gloss: false, inside: () => {
    a.solid(`M${x - r * 0.7} ${y - r * 0.5}C${x - r * 0.2} ${y - r * 0.95} ${x + r * 0.2} ${y - r * 0.5} ${x - r * 0.1} ${y - r * 0.2}C${x - r * 0.3} ${y} ${x - r * 0.2} ${y + r * 0.4} ${x - r * 0.45} ${y + r * 0.5}C${x - r * 0.8} ${y + r * 0.1} ${x - r * 0.95} ${y - r * 0.2} ${x - r * 0.7} ${y - r * 0.5}Z`, 'leaf', { shade: 0 }).solid(ellipse(x + r * 0.55, y + r * 0.2, r * 0.32, r * 0.42), 'leaf', { shade: 0 });
    a.line(`M${x - r * 0.3} ${y - r * 0.62}q${r * 0.4} ${-r * 0.16} ${r * 0.8} 0M${x - r * 0.9} ${y + r * 0.5}q${r * 0.5} ${r * 0.2} ${r} 0`, '#FFFFFF', r * 0.12, 0.8);
  } });
}

export const travel: DrawScene = (a, step) => {
  if (step === 0) {
    outdoors(a);
    a.solid(polygon([[196, 214], [286, 82], [376, 214]], 0.12), 'metal', { shade: 0.08 }).flat('M262 118L286 82L310 118L296 128L284 116L274 130Z', '#FFFFFF');
    scenery.ground(a, [[0, 220], [200, 208], [400, 220]], 300, 'leaf', { rim: 6 });
    a.flat('M120 300C150 262 220 250 250 214H262C262 254 250 270 262 300Z', '#FBDDA3');
    person(a, 104, 270, 1.06, { skin: 'skinTan', hair: 'ink', cut: 'long', top: 'bark', legs: 'bark', shoes: 'sand', right: [40, -84], holds: (b) => b.tube('M42 -130L38 -2', 7, 'wood', { gloss: false }) });
    person(a, 200, 280, 0.8, { skin: 'skinTan', hair: 'ink', top: 'sand', legs: 'bark', shoes: 'sand', left: [-42, -72] });
  } else if (step === 1) {
    outdoors(a, 'day', 'sand');
    scenery.tallTree(a, 244, 214, 0.62);
    a.solid('M36 128H214L202 204H48Z', 'wood').line('M42 152H208M46 178H204', '#8E5A34', 5, 0.6);
    for (const [x, y] of [[74, 116], [112, 108], [154, 112], [186, 120]]) a.ball(x, y, 25, 22, 'yellow', { gloss: false });
    a.tube('M206 194H296', 9, 'bark', { gloss: false });
    // An ox pulls the cart.
    a.pill(278, 200, 15, 56, 'bark', { gloss: false }).pill(340, 200, 15, 56, 'bark', { gloss: false }).solid(roundRect(262, 140, 104, 76, 34), 'bark');
    a.ball(352, 130, 34, 32, 'bark', { gloss: false }).ball(356, 146, 22, 15, 'skinLight', { gloss: false }).eyes(352, 124, 28, 4.4).dot(349, 146, 2.6, 3.4, INK).dot(363, 146, 2.6, 3.4, INK);
    a.tube('M328 106C312 98 314 82 322 78', 9, 'cream', { gloss: false }).tube('M374 106C390 98 390 82 382 78', 9, 'cream', { gloss: false });
    wheel(a, 82, 222, 41);
    wheel(a, 176, 222, 41);
  } else if (step === 2) {
    sky(a);
    scenery.sun(a, 346, 52, 26);
    scenery.cloud(a, 60, 74, 0.36);
    a.flat('M0 206H400V300H0Z', a.linear([[0, '#56AEEF'], [1, '#1B46B8']])).line('M20 228h46M330 222h52M300 284h60M44 280h70', '#D9F2FF', 5, 0.45);
    for (const [x, h] of [[132, 120], [206, 150], [276, 108]]) a.pill(x - 5, 200 - h, 10, h, 'bark', { gloss: false });
    for (const [x, y, w, h] of [[132, 92, 58, 78], [206, 62, 70, 58], [206, 126, 84, 56], [276, 104, 50, 66]]) a.solid(`M${x - w / 2} ${y}H${x + w / 2}C${x + w / 2 + 18} ${y + h * 0.5} ${x + w / 2 + 14} ${y + h * 0.8} ${x + w / 2} ${y + h}H${x - w / 2}C${x - w / 2 + 14} ${y + h * 0.7} ${x - w / 2 + 14} ${y + h * 0.3} ${x - w / 2} ${y}Z`, 'cream', { shade: 0.06 });
    a.solid(star(212, 90, 14, 7, 5), 'coral', { shade: 0.05 }).solid('M206 40L240 50L206 58Z', 'coral', { shade: 0 });
    a.solid('M70 172L108 190H296L336 160C334 206 312 238 288 240H124C96 238 76 212 70 172Z', 'bark', { shade: 0.06 }).line('M92 206H318', '#D9A06E', 6).line('M334 164L366 144', '#A8693F', 8);
    for (const x of [140, 180, 220, 260]) a.ball(x, 222, 7, 7, 'yellow', { gloss: false });
    a.line('M44 246q18 -12 36 0t36 0t36 0t36 0t36 0t36 0t36 0t36 0', '#D9F2FF', 8, 0.9);
  } else if (step === 3) {
    outdoors(a);
    a.flat('M0 252H400V300H0Z', '#EDB96E');
    for (let x = 10; x < 400; x += 34) a.pill(x, 262, 20, 26, 'bark', { r: 5, gloss: false });
    a.pill(-10, 254, 420, 10, 'metal', { r: 4, gloss: false });
    for (const [x, y, r] of [[262, 66, 14], [232, 48, 20], [190, 40, 26]]) puff(a, x, y, r, 0.9);
    a.solid(roundRect(268, 92, 28, 62, 6), 'ink').pill(258, 82, 48, 18, 'ink', { r: 6, gloss: false });
    a.solid(roundRect(154, 142, 172, 72, 34), 'leaf').line('M196 144V212M240 144V212M284 146V210', '#FFE08A', 6).ball(326, 178, 12, 28, 'ink', { gloss: false }).ball(214, 138, 16, 14, 'yellow', { gloss: false });
    a.solid(roundRect(26, 156, 110, 66, 10), 'bark').ball(56, 152, 20, 14, 'ink', { gloss: false }).ball(88, 148, 24, 16, 'ink', { gloss: false }).ball(114, 154, 17, 12, 'ink', { gloss: false });
    person(a, 150, 222, 0.62, { top: 'blue', legs: 'ink', hair: 'ink', sits: true, wears: (b) => b.solid('M-38 -134C-36 -168 36 -168 38 -134Z', 'ink') });
    a.pill(18, 212, 330, 14, 'ink', { r: 6, gloss: false });
    for (const x of [58, 108]) wheel(a, x, 234, 21);
    for (const x of [188, 238, 288]) wheel(a, x, 228, 27);
    a.line('M176 230H298', '#B7C4E6', 7);
  } else if (step === 4) {
    outdoors(a, 'day', 'sand');
    a.group('translate(200 146) rotate(-6)', () => {
      a.tube('M-20 24L-146 -6M-20 34L-146 14M20 24L150 4M20 34L150 20', 5, 'wood', { gloss: false });
      a.solid(roundRect(-188, -16, 66, 13, 6), 'cream', { shade: 0.1 }).solid(roundRect(-184, 12, 60, 13, 6), 'cream', { shade: 0.1 }).solid(roundRect(140, -32, 14, 66, 6), 'cream', { shade: 0.1 });
      a.pill(-114, 38, 228, 19, 'cream', { gloss: false });
      a.ball(-12, 21, 22, 17, 'skinLight', { gloss: false }).solid('M-34 18C-34 -6 10 -6 10 18Z', 'bark', { shade: 0.05 }).eyes(-14, 20, 17, 3).pill(4, 20, 78, 19, 'ink', { gloss: false });
      a.line('M-92 40V-46M-42 40V-46M42 40V-46M92 40V-46M-92 40L-42 -46M42 -46L92 40', '#C98A4B', 5);
      a.pill(-126, -58, 252, 20, 'cream', { gloss: false }).pill(-70, 56, 150, 9, 'wood', { gloss: false });
      a.solid(ellipse(116, 0, 7, 44), 'bark', { shade: 0.1 });
    });
    a.shadow(200, 262, 130, 14, 0.25);
  } else {
    sky(a, 'space');
    stars(a);
    moon(a, 324, 78, 44);
    earth(a, 86, 286, 74);
    rocket(a, 208, 158, 0.92, 38);
  }
};

export const space: DrawScene = (a, step) => {
  if (step === 0) {
    outdoors(a, 'night');
    moon(a, 316, 72, 40);
    person(a, 128, 270, 1.24, { hair: 'bark', top: 'red', legs: 'ink', right: [46, -106], left: [22, -86], dress: (b) => b.flat('M-14 -96L0 -80L14 -96Z', '#FFFFFF'), wears: (b) => b.solid('M-22 -104C-26 -78 -10 -66 0 -64C10 -66 26 -78 22 -104C12 -96 -12 -96 -22 -104Z', 'bark', { shade: 0.05 }) });
    a.line('M216 200L188 280M216 200L246 280M216 200V276', '#A8693F', 8);
    a.group('translate(216 178) rotate(-32)', () => a.pill(-62, -13, 82, 26, 'wood', { r: 8, gloss: false }).pill(6, -18, 72, 36, 'bark', { r: 9, gloss: false }).pill(70, -21, 13, 42, 'yellow', { r: 5, gloss: false }).pill(-66, -15, 11, 30, 'yellow', { r: 5, gloss: false }));
  } else if (step === 1) {
    sky(a, 'space');
    stars(a);
    earth(a, 330, 330, 150);
    a.tube('M176 112L36 46M166 128L20 122M172 146L44 202M190 152L104 262', 6, 'metal', { gloss: false });
    a.ball(208, 118, 56, 56, 'metal').line('M208 64C232 90 232 146 208 172', '#56639A', 4, 0.5);
    a.line('M286 74Q304 96 296 124M308 58Q332 92 320 132', '#FFE08A', 7, 0.9);
  } else if (step === 2) {
    sky(a, 'space');
    stars(a);
    a.solid(roundRect(60, 22, 280, 256, 120), 'metal').solid(ellipse(200, 142, 116, 106), 'ink', { shade: 0.02 });
    a.clip(ellipse(200, 142, 116, 106), () => {
      earth(a, 326, 216, 84);
      a.dot(110, 80, 3, 3, '#FFFFFF').dot(150, 54, 4, 4, '#FFFFFF').dot(284, 72, 4, 4, '#FFFFFF');
      a.solid(roundRect(118, 178, 158, 120, 50), 'orange').ball(196, 142, 65, 62, 'snow', { gloss: false }).ball(196, 146, 47, 42, 'skinLight', { gloss: false }).eyes(196, 142, 38, 6).cheeks(196, 157, 60, 8).smile(196, 157, 20, { open: true }).flat('M150 102C166 84 226 84 242 102L236 110C220 98 172 98 156 110Z', '#FF6B6B').shine(160, 100, 14, 7);
      a.tube('M262 214C286 204 288 178 280 162', 24, 'orange', { gloss: false }).ball(279, 152, 14, 15, 'snow', { gloss: false });
    });
    for (let i = 0; i < 8; i++) a.ball(200 + Math.cos(i * 0.785 + 0.39) * 126, 146 + Math.sin(i * 0.785 + 0.39) * 116, 6, 6, 'yellow', { gloss: false });
  } else if (step === 3) {
    sky(a, 'space');
    stars(a);
    earth(a, 326, 66, 34);
    moonGround(a);
    a.line('M96 214L70 258M190 214L216 258', '#F08C1A', 8).dot(68, 260, 17, 6, '#F2C078').dot(218, 260, 17, 6, '#F2C078');
    a.solid(polygon([[88, 164], [198, 164], [212, 218], [74, 218]], 0.12), 'yellow', { shade: 0.08 }).solid(polygon([[104, 108], [184, 108], [200, 134], [184, 168], [104, 168], [88, 134]], 0.15), 'metal').solid(roundRect(120, 124, 22, 22, 7), 'ink', { shade: 0.02 }).solid(roundRect(150, 124, 22, 22, 7), 'ink', { shade: 0.02 }).line('M144 108V84', '#B7C4E6', 5).ball(144, 80, 12, 6, 'metal', { gloss: false });
    astronaut(a, 296, 274, 0.98);
  } else if (step === 4) {
    sky(a, 'space');
    stars(a);
    earth(a, 60, 350, 150);
    for (const x of [16, 74, 274, 332]) for (const y of [58, 176]) a.solid(roundRect(x, y, 50, 84, 8), 'orange', { shade: 0.04 }).line(`M${x + 25} ${y + 4}V${y + 80}M${x + 4} ${y + 28}H${x + 46}M${x + 4} ${y + 56}H${x + 46}`, '#B0441A', 3, 0.6);
    a.pill(34, 150, 332, 17, 'metal', { gloss: false }).pill(118, 132, 164, 52, 'snow').ball(200, 158, 38, 38, 'snow', { gloss: false }).ball(200, 158, 21, 21, 'ink', { gloss: false }).eyes(200, 157, 15, 3).pill(186, 66, 28, 72, 'metal', { gloss: false }).pill(186, 184, 28, 48, 'metal', { gloss: false });
    for (const x of [140, 252]) a.ball(x, 156, 9, 9, 'sky', { gloss: false });
    astronaut(a, 264, 262, 0.5, 24);
  } else {
    sky(a, 'space');
    for (const [x, y, r, paint] of [[62, 66, 44, '#8B5CF6'], [330, 74, 54, '#FF8FBC'], [346, 236, 48, '#14B8A6']] as [number, number, number, string][]) a.dot(x, y, r, r * 0.55, a.radial([[0, '#FFFFFF', 0.95], [0.25, paint, 0.75], [1, paint, 0]]), 1, -24);
    stars(a);
    a.solid(polygon([[88, 214], [308, 196], [334, 226], [204, 258], [74, 240]], 0.1), 'pink', { shade: 0.06 }).line('M96 230L318 214', '#FFFFFF', 4, 0.5);
    a.tube('M196 214L196 122', 8, 'metal', { gloss: false });
    // Eighteen mirrors of gold catch the light.
    for (const [row, n] of [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3]]) for (let i = 0; i < n; i++) {
      const [x, y] = [196 + (i - (n - 1) / 2) * 34, 66 + row * 29];
      if (row === 2 && i === 2) continue;
      a.solid(polygon([[x, y - 18], [x + 16, y - 9], [x + 16, y + 9], [x, y + 18], [x - 16, y + 9], [x - 16, y - 9]], 0.05), 'yellow', { shade: 0.08 });
    }
    a.tube('M112 124L196 176M280 124L196 176', 4, 'metal', { gloss: false }).ball(196, 178, 12, 10, 'metal', { gloss: false });
  }
};
