import { roundRect, star, type Art, type Paint, type Ramp } from '../kit.ts';
import { palm } from '../scenery.ts';
import { islandBase, shoreRock } from './base.ts';
import { archDoor, glow, glyph, zeroWindow, type GlyphName, type IslandDrawing } from './details.ts';
import { drum, extrude, frame, lying, onGround, poly, slab, tile } from './diorama.ts';

const SAND: Ramp = { light: '#FFF6DE', base: '#FFE3AE', deep: '#F2BE74', shade: '#C98A4B' };
const SHORE: Ramp = { light: '#FFE6B8', base: '#F5C983', deep: '#D99A5E', shade: '#A9683F' };

/** One keyboard key as a stepping stone: a wide foot and a smaller cap. */
function key(a: Art, x: number, y: number, w: number, turn: number, paint: Paint, mark: { glyph?: GlyphName; arrow?: boolean } = {}, d = 46) {
  a.shadow(x + 3, y + 3, w * 0.72, d * 0.32, 0.34, '#8E5A34');
  slab(a, tile(x, y, w, d, turn, 0.22), 7, paint);
  slab(a, tile(x, y - 7, w - 9, d - 9, turn, 0.24), 8, paint);
  const ink = paint === 'snow' ? '#5B6FB8' : '#FFFFFF';
  if (mark.glyph) a.flat(lying(glyph(mark.glyph, -13, 15, 30, 0.2), x, y - 15.5, turn), ink, 0.95);
  if (mark.arrow) a.flat(poly(onGround([[-13, -5], [1, -5], [1, -14], [16, 0], [1, 14], [1, 5], [-13, 5]], x, y - 15.5, turn)), ink, 0.95);
}

function parasol(a: Art, x: number, y: number) {
  a.group(`translate(${x} ${y}) rotate(-9)`, () => {
    a.pill(-3.5, -112, 7, 114, 'cream', { gloss: false });
    const canopy = 'M-66 -84C-62 -130 -30 -152 0 -152C30 -152 62 -130 66 -84Q50 -97 33 -84Q17 -97 0 -84Q-17 -97 -33 -84Q-50 -97 -66 -84Z';
    a.solid(canopy, 'cream', {
      shade: 0.08,
      inside: () => {
        a.flat('M-70 -70C-66 -130 -34 -152 0 -152C-22 -146 -33 -116 -33 -70Z', '#FF6B6B');
        a.flat('M0 -152C14 -134 20 -110 0 -70H33C36 -116 22 -146 0 -152Z', '#FF6B6B');
      },
    });
    a.ball(0, -153, 6, 6, 'coral', { gloss: false });
    a.shine(-32, -126, 12, 4.5, -48, 0.6);
  });
}

export const computerIsland: IslandDrawing = {
  draw(a) {
    islandBase(a, { top: SAND, side: SHORE, seed: 5.1, drip: [9, 18], scallops: 9, cx: 300, rx: 246, shadowColor: '#8E5A34', shadows: [[92, 366, 56, 0.3], [492, 362, 50, 0.32], [300, 404, 138, 0.34], [190, 450, 56, 0.28]] });

    palm(a, 92, 366, 1.04, { ground: false });
    palm(a, 484, 360, 0.84, { ground: false });

    /* The computer is a house: a big friendly screen on a round foot with a door. */
    drum(a, 300, 404, 106, 78, 'cream', { top: 92, lid: null, inside: () => a.flat('M180 300H420V390H180Z', a.linear([[0, '#A9683F', 0.62], [0.45, '#C98A4B', 0.36], [1, '#C98A4B', 0]])) });
    archDoor(a, 294, 439, 48, 64, 'coral', { frame: 'sand' });
    zeroWindow(a, 234, 396, 12.5, { frame: 'sand' });
    a.solid(roundRect(343, 376, 27, 42, 13.5), 'sand', { shade: 0.08 });
    a.flat(roundRect(348, 381, 17, 32, 8.5), a.linear([[0, '#FFF6C4'], [0.55, '#FFDD72'], [1, '#FFB648']]));
    a.shine(353, 388, 2.6, 4, 0, 0.8);

    const fr = frame(156, 318, 11);
    a.group(fr.transform, () => {
      extrude(a, roundRect(0, -232, 284, 232, 46), fr.back(146), 'blue', { bevel: 6, shade: 0.045 });
      a.solid(roundRect(22, -212, 240, 166, 34), { light: '#CFE0FF', base: '#8FB2FF', deep: '#5B86F0', shade: '#2F58C8' }, { shade: 0.03, light: [1, 1.1] });
      const glass = roundRect(36, -199, 212, 140, 26);
      a.flat(glass, a.radial([[0, '#3C56B4'], [0.4, '#22307A'], [1, '#141C42']], 0.36, 0.26, 0.95));
      a.clip(glass, () => {
        a.flat('M36 -106L120 -199H168L36 -54Z', '#FFFFFF', 0.09);
        a.flat('M36 -36L190 -199H206L52 -36Z', '#FFFFFF', 0.06);
      });
      /* The face glows softly on the glass. */
      for (const x of [103, 181]) {
        a.dot(x, -139, 32, 36, a.radial([[0, '#7DE8DA', 0.55], [1, '#7DE8DA', 0]]));
        a.flat(roundRect(x - 11.5, -160, 23, 40, 11.5), '#9FF6EA');
        a.shine(x - 3.5, -150, 3.6, 5.5, 0, 0.9);
      }
      a.line('M117 -100Q142 -77 167 -100', '#9FF6EA', 9);
      a.dot(76, -108, 13, 8, '#FF8FA3', 0.55);
      a.dot(208, -108, 13, 8, '#FF8FA3', 0.55);
      a.pill(42, -31, 92, 12, 'ink', { gloss: false });
      a.ball(200, -25, 11, 11, 'yellow');
      a.ball(236, -25, 8, 8, 'coral', { gloss: false });
    });

    /* Keys lead from the door to the pier. */
    key(a, 294, 456, 96, 4, 'snow', {}, 34);
    key(a, 372, 463, 50, 6, 'snow', { glyph: '0' });
    key(a, 428, 452, 50, 10, 'coral', { glyph: '1' });
    key(a, 478, 432, 50, 14, 'snow', { arrow: true });

    /* The pier. Its far end carries the bollard for the mouse boat. */
    for (const [x, y, h] of [[536, 432, 74], [600, 451, 78], [560, 462, 84], [508, 446, 60]] as const) {
      a.dot(x, y + h, 13, 5, '#FFFFFF', 0.9);
      a.pill(x - 5.5, y, 11, h, 'bark', { r: 5, gloss: false });
    }
    a.tube('M512 446L604 474', 9, 'bark', { gloss: false });
    for (let i = 0; i < 6; i++) slab(a, tile(518 + i * 17.5, 430 + i * 5.2, 15.5, 76, 9, 0.2), 8, i % 2 ? 'wood' : { light: '#FFF0D0', base: '#F7CD8B', deep: '#D49A58', shade: '#8E5A34' });
    a.pill(593, 434, 12, 26, 'coral', { r: 5 });

    parasol(a, 164, 446);
    a.shadow(222, 470, 20, 6, 0.3, '#8E5A34');
    a.ball(218, 455, 17, 17, 'cream', {
      inside: () => {
        a.flat('M213 434C200 446 201 466 214 478L196 480V430Z', '#FF6B6B');
        a.flat('M222 434C236 446 235 466 222 478L242 480V430Z', '#2563EB');
      },
    });
    a.solid(star(132, 466, 13, 6.5, 5, -70, 0.42), 'orange', { shade: 0.1 });

    shoreRock(a, 84, 500, 0.92, 'metal');
    shoreRock(a, 116, 518, 0.55, 'metal');
  },
  parts: [
    {
      box: [470, 474, 154, 108],
      motion: 'float',
      draw: (a) => {
        /* A computer mouse is the boat. Its cable is the mooring rope, tied around the first post. */
        a.dot(556, 560, 62, 15, '#FFFFFF', 0.9);
        a.line('M499 488A9.5 4 0 0 0 517 488', '#1E2A5A', 5.5);
        a.tube('M501 490C478 500 476 528 504 536', 5.5, 'ink', { gloss: false });
        a.solid('M500 540C502 562 526 572 556 572C588 572 611 562 613 538C592 552 522 552 500 540Z', 'coral', { shade: 0.1 });
        a.solid('M499 541C498 516 524 505 558 505C594 505 616 517 614 539C598 556 516 557 499 541Z', 'snow', {
          shade: 0.1,
          inside: () => {
            a.line('M544 504C534 516 533 540 541 556', '#8FA2DA', 2.6, 0.9);
            a.line('M498 533C512 526 524 524 535 525', '#8FA2DA', 2.6, 0.9);
          },
        });
        a.pill(512, 520, 17, 10, 'yellow', { rotate: -12, gloss: false });
        a.shine(566, 514, 17, 4.5, 2, 0.95);
      },
    },
    { box: [364, 285, 48, 48], motion: 'blink', draw: (a) => { glow(a, 388, 309, 23, '#FF9C8F', 0.9); a.dot(388, 309, 5, 5, '#FFF1EE'); } },
  ],
};
