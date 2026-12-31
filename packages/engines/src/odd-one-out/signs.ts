// Small signs for what the others have in common: the first hint, and the end of a round.
import { type Art, blob, draw, INK, RAMPS, roundRect } from '@zero1/art/kit.ts';
import { drawFigure, outline } from './drawings.ts';
import type { Rule } from './figures.ts';

const SIZE = 256;
const sign = (name: string, content: (a: Art) => void, width = SIZE, height = SIZE) => draw(`odd-sign-${name}`, content, width, height);
const inkDot = (a: Art, x: number, y: number, r: number) => a.dot(x, y, r, r, INK);
const arrow = (a: Art, x: number, y: number, turn: number, paint: keyof typeof RAMPS) =>
  a.group(`translate(${x} ${y}) rotate(${turn})`, () => {
    a.solid('M-62 -20H6V-50Q8 -62 20 -54L74 -9Q82 0 74 9L20 54Q8 62 6 50V20H-62Q-78 20 -78 0Q-78 -20 -62 -20Z', paint);
  });
const drop = (a: Art, x: number, y: number, r: number, paint: Parameters<Art['ball']>[4]) => a.ball(x, y, r, r, paint);

/** Three Zeros that hold together, and a One that does not: this is what the game is about. */
export const TASK = sign('task', (a) => {
  a.solid(roundRect(10, 24, 456, 160, 80), 'leaf', { shade: 0.06 });
  for (const x of [92, 238, 384]) a.ring(x, 103, 56, 56, 24, 'snow');
  a.pill(536, 10, 78, 188, 'yellow');
}, 630, 208);
export const TASK_UPRIGHT = sign('task-upright', (a) => {
  a.solid(roundRect(24, 10, 160, 456, 80), 'leaf', { shade: 0.06 });
  for (const y of [90, 236, 382]) a.ring(104, y, 56, 56, 24, 'snow');
  a.pill(10, 536, 188, 78, 'yellow');
}, 208, 630);

const RULE_SIGNS: Record<Exclude<Rule, 'symmetry'>, () => string> = {
  shape: () => sign('shape', (a) => {
    a.solid(outline('triangle', 128, 72, 46), 'leaf');
    a.solid(outline('circle', 66, 180, 52), 'coral');
    a.solid(outline('square', 188, 180, 54), 'blue');
  }),
  color: () => sign('color', (a) => {
    drop(a, 128, 74, 56, 'yellow');
    drop(a, 68, 176, 56, 'coral');
    drop(a, 188, 176, 56, 'blue');
  }),
  size: () => sign('size', (a) => {
    a.ball(92, 140, 84, 84, 'purple');
    a.ball(212, 188, 36, 36, 'purple');
  }),
  dots: () => sign('dots', (a) => {
    a.solid(roundRect(22, 22, 212, 212, 56), 'cream');
    for (const [x, y] of [[74, 74], [182, 74], [128, 128], [74, 182], [182, 182]]) inkDot(a, x, y, 23);
  }),
  turn: () => sign('turn', (a) => {
    arrow(a, 134, 74, 0, 'turquoise');
    arrow(a, 122, 182, 180, 'orange');
  }),
  stripes: () => sign('stripes', (a) => a.solid(roundRect(22, 22, 212, 212, 60), 'purple', {
    inside: () => [0, 1, 2, 3].forEach((i) => a.line(`M${i * 92 - 70} 270L${i * 92 + 90} -10`, RAMPS.purple.light, 34)),
  })),
  twin: () => sign('twin', (a) => {
    a.solid(outline('star', 128, 124, 98), 'orange');
    a.solid(outline('star', 128, 132, 42), 'cream');
  }),
  even: () => sign('even', (a) => {
    for (const x of [22, 96, 170]) {
      a.solid(roundRect(x, 30, 64, 196, 32), 'turquoise');
      inkDot(a, x + 32, 78, 20);
      inkDot(a, x + 32, 178, 20);
    }
  }),
  corners: () => sign('corners', (a) => {
    a.solid(outline('triangle', 128, 140, 88), 'leaf');
    for (const [x, y] of [[128, 78], [62, 206], [194, 206]]) a.ball(x, y, 25, 25, 'snow');
  }),
  mirror: () => sign('mirror', (a) => {
    a.line('M52 176A88 88 0 1 1 204 176', RAMPS.turquoise.deep, 26);
    a.flat('M166 158L238 150L216 226Z', RAMPS.turquoise.deep);
    a.solid(roundRect(80, 84, 46, 46, 14), 'orange');
    a.solid(roundRect(80, 130, 46, 46, 14), 'orange');
    a.solid(roundRect(126, 130, 46, 46, 14), 'orange');
  }),
  ten: () => sign('ten', (a) => {
    a.pill(26, 36, 62, 184, 'yellow');
    a.ring(168, 128, 74, 92, 44, 'blue');
  }),
};
export const ruleSign = (rule: Rule) => (rule === 'symmetry' ? drawFigure({ kind: 'butterfly', color: 'pink', left: [2, 1], right: [2, 1] }) : RULE_SIGNS[rule]());

/** For values of the catalogue without a picture of their own. */
const VALUE_SIGNS: Record<string, () => string> = {
  'movement:swim': () => sign('swim', (a) => {
    for (const [y, paint] of [[76, 'sky'], [136, 'turquoise'], [196, 'blue']] as const) a.tube(`M26 ${y}q26 -36 52 0t52 0t52 0t48 -4`, 30, paint);
  }),
  'movement:hop': () => sign('hop', (a) => {
    a.line('M40 206Q60 40 128 40T206 150', RAMPS.purple.base, 24);
    a.flat('M166 140L246 136L212 212Z', RAMPS.purple.base);
  }),
  'movement:crawl': () => sign('crawl', (a) => a.tube('M30 170q30 -90 62 0t62 0t66 -50', 36, 'leaf')),
  'covering:feathers': () => sign('feathers', (a) => {
    a.solid(blob([[60, 206], [54, 128], [118, 48], [214, 30], [206, 122], [140, 192]], 0.9), 'turquoise');
    a.line('M36 230L182 66', RAMPS.turquoise.shade, 12);
    for (const [x, y] of [[92, 168], [124, 132], [154, 98]]) a.line(`M${x} ${y}l40 6`, RAMPS.turquoise.shade, 8, 0.7);
  }),
  'covering:fur': () => sign('fur', (a) => {
    a.solid('M28 214Q22 120 60 60L82 104L112 34L136 92L172 40L186 108L226 82Q240 150 226 214Z', 'orange');
    for (const [x, y] of [[74, 164], [128, 144], [182, 170]]) a.line(`M${x} ${y}l10 34l16 -34`, RAMPS.orange.shade, 9, 0.6);
  }),
  'covering:scales': () => sign('scales', (a) => {
    for (const [x, y] of [[70, 170], [128, 170], [186, 170], [99, 122], [157, 122], [128, 74]]) a.ball(x, y, 40, 40, 'leaf', { gloss: false });
  }),
  'covering:shell': () => sign('shell', (a) => {
    a.ball(128, 128, 104, 100, 'wood');
    a.line('M128 132q-22 -14 0 -32t46 26t-46 66t-78 -58t74 -86', RAMPS.wood.shade, 14);
  }),
  'covering:skin': () => sign('skin', (a) => a.ball(128, 128, 104, 100, 'sky')),
};
/** A thing that stands for a value without a picture of its own. */
export const EXAMPLES: Record<string, string> = {
  'food-group:fruit': 'apple', 'food-group:vegetable': 'carrot', 'food-group:dairy': 'cheese', 'food-group:grain': 'bread', 'food-group:sweet': 'cake',
  'taste:sweet': 'honey', 'taste:sour': 'lemon', 'room:bathroom': 'toothbrush', 'wheels:many': 'train',
};
export const valueSign = (fact: string, value: string) => VALUE_SIGNS[`${fact}:${value}`]?.();
/** Paint in the colour of a value, such as red. */
export const paintSign = (color: string) => sign(`paint${color.replace(/\W/g, '')}`, (a) => {
  const ramp = { light: color, base: color, deep: INK, shade: INK };
  a.flat(blob([[40, 128], [70, 50], [142, 28], [214, 66], [226, 140], [184, 214], [104, 226], [44, 186]], 1), color);
  a.shine(96, 78, 30, 15, -34, ramp.light === '#F1F5FF' ? 0 : 0.7);
});
/** Two Zeros that hold together. */
export const TOGETHER = sign('together', (a) => {
  a.ring(92, 128, 78, 78, 34, 'leaf');
  a.ring(172, 128, 78, 78, 34, 'turquoise');
});

/** The glove of somebody who waves. */
export const HAND = sign('hand', (a) => {
  a.pill(26, 120, 92, 52, 'yellow', { rotate: 38, gloss: false });
  a.pill(70, 24, 48, 120, 'yellow', { rotate: -12, gloss: false });
  a.pill(112, 14, 48, 126, 'yellow', { gloss: false });
  a.pill(154, 26, 48, 118, 'yellow', { rotate: 12, gloss: false });
  a.ball(136, 160, 72, 66, 'yellow', { gloss: false });
  a.shine(100, 130, 18, 10, -30, 0.7);
  a.pill(86, 210, 100, 36, 'coral', { gloss: false });
});
