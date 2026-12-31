// The toys of the games for two hands and two mouse buttons: baskets, a mouse, pads and balls.
import { draw, ellipse, RAMPS, roundRect, star } from '@zero1/art';

/* ---------- Left and right ---------- */

/** A tub with a round sign on it. The things in it stand behind its rim. */
const tub = (name: string, paint: 'coral' | 'turquoise') => ({
  back: draw(`${name}-back`, (a) => {
    a.solid(ellipse(150, 44, 138, 34), { light: RAMPS[paint].deep, base: RAMPS[paint].shade, deep: RAMPS[paint].shade, shade: RAMPS[paint].shade }, { shade: 0 });
  }, 300, 210),
  front: draw(`${name}-front`, (a) => {
    a.solid('M12 44C40 76 260 76 288 44L262 172C258 194 236 204 212 204H88C64 204 42 194 38 172Z', paint, { shade: 0.07 });
    a.raw(`<path d="M12 44C40 82 260 82 288 44" fill="none" stroke="${RAMPS[paint].light}" stroke-width="13" stroke-linecap="round"/>`);
    a.shine(66, 104, 9, 26, 8, 0.45);
  }, 300, 210),
});
export const TUBS = { left: tub('ptr-tub-l', 'coral'), right: tub('ptr-tub-r', 'turquoise') };

/** The print of a paw: one big Zero and four small ones. */
export const PAW = draw('ptr-paw', (a) => {
  a.dot(50, 66, 25, 21, '#FFFFFF');
  for (const [x, y, turn] of [[17, 44, -28], [38, 24, -10], [63, 24, 10], [84, 44, 28]] as const) a.dot(x, y, 10, 13.5, '#FFFFFF', 1, turn);
}, 100, 96);

/** The big mouse, in three parts: each half of it can go down. */
export const MOUSE = {
  body: draw('ptr-mouse', (a) => {
    a.tube('M100 62C100 30 100 20 100 4', 13, 'ink', { gloss: false });
    a.dot(100, 246, 82, 9, '#33407c', 0.22);
    a.solid('M12 126V148C12 210 48 246 100 246S188 210 188 148V126C160 118 40 118 12 126Z', 'snow', { shade: 0.08 });
    a.solid(roundRect(12, 90, 176, 50, 16), { light: '#8593C4', base: '#56639A', deep: '#3B4A86', shade: '#1E2A5A' }, { shade: 0 });
  }, 200, 256),
  left: draw('ptr-half-l', (a) => {
    a.solid('M96 34V132H12V112C12 66 44 34 96 34Z', 'coral', { shade: 0.07 });
    a.shine(46, 66, 19, 8, -46, 0.6);
  }, 200, 256),
  right: draw('ptr-half-r', (a) => {
    a.solid('M104 34V132H188V112C188 66 156 34 104 34Z', 'turquoise', { shade: 0.07 });
    a.shine(124, 52, 14, 5, 6, 0.55);
  }, 200, 256),
  wheel: draw('ptr-wheel', (a) => {
    a.pill(84, 54, 32, 60, 'ink', { gloss: false });
    a.pill(89, 60, 22, 46, 'yellow');
    a.line('M93 76H107M93 88H107', RAMPS.yellow.deep, 3.5, 0.8);
  }, 200, 256),
};

/** A round table for the thing that waits. */
export const PLATE = draw('ptr-plate', (a) => {
  a.solid('M96 40H204L190 92C186 104 114 104 110 92Z', 'wood', { shade: 0.06 });
  a.dot(150, 48, 142, 30, RAMPS.wood.deep);
  a.solid(ellipse(150, 38, 142, 30), 'cream', { shade: 0.05 });
  a.dot(150, 36, 104, 19, '#FFFFFF', 0.7);
}, 300, 110);

/** A thick soft pad to push down. Its top is a drawing of its own, because it moves. */
const pad = (name: string, paint: 'coral' | 'turquoise') => ({
  base: draw(`${name}-base`, (a) => {
    a.dot(150, 176, 146, 60, '#33407c', 0.2);
    a.solid(ellipse(150, 154, 142, 62), { light: '#FFFFFF', base: '#E3E9FB', deep: '#BCC8F0', shade: '#8E9CCF' }, { shade: 0.12 });
    a.dot(150, 142, 122, 48, RAMPS[paint].shade);
  }, 300, 240),
  top: draw(`${name}-top`, (a) => {
    a.solid('M32 86C32 20 268 20 268 86V126C268 186 32 186 32 126Z', { light: RAMPS[paint].base, base: RAMPS[paint].deep, deep: RAMPS[paint].deep, shade: RAMPS[paint].shade }, { shade: 0.04 });
    a.solid(ellipse(150, 88, 118, 50), paint, { shade: 0.06 });
    a.shine(88, 60, 26, 8, -20, 0.6);
  }, 300, 240),
});
export const PAD = { left: pad('ptr-pad-l', 'coral'), right: pad('ptr-pad-r', 'turquoise') };

/** The arrow keys, for the pads of those who play with a keyboard. */
const key = (name: string, arrow: string) =>
  draw(name, (a) => {
    a.solid(roundRect(8, 16, 104, 100, 24), { light: '#BCC8F0', base: '#8E9CCF', deep: '#6E7CB4', shade: '#56639A' }, { shade: 0 });
    a.solid(roundRect(8, 6, 104, 92, 24), 'snow', { shade: 0.06 });
    a.line(arrow, RAMPS.ink.base, 13);
  }, 120, 120);
export const ARROWS = { left: key('ptr-key-l', 'M84 52H38M56 32L36 52L56 72'), right: key('ptr-key-r', 'M36 52H82M64 32L84 52L64 72') };

/* ---------- Balls ---------- */

export const BALLS = [
  draw('ptr-ball-a', (a) => {
    a.ball(100, 100, 92, 92, 'snow', {
      shade: 0.09, gloss: false,
      inside: () => {
        const stripe = (turn: number, color: string) => a.group(`rotate(${turn} 100 100)`, () => a.flat('M100 100C70 60 74 20 86 -4H140C126 24 118 60 100 100Z', color, 0.95));
        stripe(0, RAMPS.coral.base);
        stripe(72, RAMPS.yellow.base);
        stripe(144, RAMPS.turquoise.base);
        stripe(216, RAMPS.purple.base);
        stripe(288, RAMPS.blue.base);
        a.dot(100, 100, 16, 16, '#FFFFFF');
      },
    });
    a.shine(66, 48, 24, 12, -34, 0.8);
  }, 200, 200),
  draw('ptr-ball-b', (a) => {
    a.ball(100, 100, 92, 92, 'yellow', {
      shade: 0.09, gloss: false,
      inside: () => {
        a.flat(star(100, 104, 52, 25, 5, -90, 0.35), RAMPS.coral.base);
        a.line('M4 60C50 22 150 22 196 60', '#FFFFFF', 11, 0.75);
        a.line('M14 156C60 186 140 186 186 156', '#FFFFFF', 11, 0.75);
      },
    });
    a.shine(62, 44, 24, 12, -34, 0.85);
  }, 200, 200),
  draw('ptr-ball-c', (a) => {
    a.ball(100, 100, 92, 92, 'purple', {
      shade: 0.09, gloss: false,
      inside: () => {
        for (const [x, y, r] of [[60, 78, 17], [128, 56, 14], [146, 116, 18], [88, 146, 16], [36, 130, 12], [100, 100, 12], [168, 72, 10], [84, 30, 10], [132, 164, 11]] as const) a.dot(x, y, r, r, RAMPS.yellow.light);
      },
    });
    a.shine(60, 42, 24, 12, -34, 0.75);
  }, 200, 200),
];

/** The ball finds it funny to fly crooked. */
export const LAUGH = draw('ptr-laugh', (a) => {
  a.dot(100, 108, 60, 52, '#FFFFFF', 0.94);
  a.line('M62 98Q74 80 86 98M114 98Q126 80 138 98', RAMPS.ink.base, 8);
  a.flat('M68 112H132C132 156 68 156 68 112Z', RAMPS.ink.deep);
  a.dot(100, 138, 17, 8, RAMPS.coral.base);
  a.dot(58, 114, 8, 6, RAMPS.pink.light);
  a.dot(142, 114, 8, 6, RAMPS.pink.light);
}, 200, 200);
