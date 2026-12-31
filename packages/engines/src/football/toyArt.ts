// The toys on the pitch. Everything stands on the lower edge of its picture.
import { blob, draw, type RampName } from '@zero1/art';

export const CONE = draw('football-cone', (a) => {
  a.solid('M18 176C18 160 40 152 100 152S182 160 182 176S160 200 100 200S18 192 18 176Z', 'orange', { shade: 0.14 });
  a.solid('M84 22C88 8 112 8 116 22L152 164C146 182 54 182 48 164Z', 'orange', {
    shade: 0.12,
    inside: () => {
      a.flat('M20 122Q100 146 180 122V84Q100 108 20 84Z', '#FFFFFF', 0.96);
      a.flat('M112 0H200V200H138Z', '#B0441A', 0.16);
      a.flat('M72 44Q100 54 128 44V26Q100 36 72 26Z', '#FFFFFF', 0.96);
    },
  });
  a.shine(86, 66, 6, 24, 12, 0.7);
}, 200, 204);
export const CONE_BOX = { width: 0.98, height: 1 };

/** A player from a table football: a One with a face, on a round foot. */
const player = (shirt: RampName, hair: RampName, skin: RampName) =>
  draw(`football-player-${shirt}`, (a) => {
    a.ball(100, 262, 64, 24, 'snow', { gloss: false, shade: 0.2 });
    a.pill(46, 92, 108, 172, shirt, {
      gloss: false,
      inside: () => {
        a.flat('M20 214Q100 240 180 214V280H20Z', '#FFFFFF', 0.92);
        a.line('M100 140V188', '#FFFFFF', 15, 0.95);
        a.flat('M126 80H170V280H112Q138 180 126 80Z', '#1E2A5A', 0.1);
      },
    });
    a.shine(64, 142, 6, 20, 6, 0.6);
    a.ball(100, 74, 60, 58, skin, { gloss: false });
    a.solid(blob([[38, 74], [38, 34], [72, 8], [116, 6], [156, 30], [163, 74], [146, 58], [124, 42], [88, 46], [56, 54]], 0.9), hair, { shade: 0.1 });
    a.shine(74, 26, 14, 6, -24, 0.55);
    a.eyes(100, 80, 46, 7.5);
    a.cheeks(100, 98, 74, 10);
    a.smile(100, 96, 26);
  }, 200, 290);
export const PLAYERS = [player('purple', 'bark', 'skinLight'), player('coral', 'ink', 'skinTan'), player('turquoise', 'orange', 'skinLight'), player('purple', 'ink', 'skinDeep')];
export const PLAYER_BOX = { width: 1.0, height: 1.45 };

/** Little Zeros and Ones that look over the boards. */
const fan = (paint: RampName, isOne: boolean) =>
  draw(`football-fan-${paint}`, (a) => {
    a.pill(isOne ? 46 : 26, isOne ? 14 : 40, isOne ? 108 : 148, 260, paint, { gloss: false, r: isOne ? 54 : 74 });
    a.shine(isOne ? 72 : 60, isOne ? 44 : 74, 15, 8, -34, 0.7);
    const y = isOne ? 78 : 100;
    a.eyes(100, y, 50, 9);
    a.cheeks(100, y + 22, 80, 11, 0.45);
    a.smile(100, y + 16, 38, { open: true });
  }, 200, 200);
export const FANS = [fan('yellow', false), fan('coral', true), fan('turquoise', false), fan('purple', true), fan('orange', false), fan('pink', true)];

/** The white hand of a friend, with one finger out. Its tip is at (62, 14). */
export const HAND = draw('football-hand', (a) => {
  a.solid('M46 30C44 6 80 4 80 30V84C92 74 108 78 112 90C126 82 142 88 144 102C160 96 172 106 172 124V152C172 186 148 206 114 206C84 206 70 192 56 168L26 122C14 102 34 88 48 104Z', 'snow', { shade: 0.1 });
  a.line('M112 92V122M144 104V128', '#A9B7E2', 6, 0.8);
  a.shine(58, 40, 5, 16, 0, 0.9);
}, 200, 214);

/** Stands for the balls that a keeper caught. */
export const GLOVE = draw('football-glove', (a) => {
  a.pill(20, 72, 44, 62, 'orange', { rotate: -28, gloss: false });
  for (const [x, y, h] of [[52, 18, 90], [82, 8, 98], [112, 14, 92], [141, 32, 78]]) a.pill(x, y, 32, h, 'orange', { gloss: false });
  a.solid('M52 84Q52 72 64 72H161Q173 72 173 84V130Q173 170 132 170H94Q52 170 52 130Z', 'orange', { shade: 0.09 });
  a.pill(66, 160, 94, 32, 'snow', { gloss: false });
  a.shine(86, 34, 5, 14, 0, 0.7);
}, 200, 200);

/** Stands for goals. The ball that rolls is drawn in `Ball.tsx`. */
export const FOOTBALL = draw('football-sign', (a) => {
  a.ball(100, 100, 92, 92, 'snow', {
    shade: 0.09,
    inside: () => {
      a.dot(102, 102, 31, 30, '#2C3A74');
      for (let i = 0; i < 5; i++) {
        const turn = ((i * 72 - 90) * Math.PI) / 180;
        a.dot(100 + Math.cos(turn) * 88, 100 + Math.sin(turn) * 88, 27, 27, '#2C3A74');
      }
    },
  });
}, 200, 200);

/** Beside a keeper who is moved by a child. */
const side = (way: -1 | 1) =>
  draw(`football-side-${way}`, (a) => {
    const at = (x: number) => 50 + way * x;
    a.solid(`M${at(-30)} 26Q${at(-30)} 6 ${at(-12)} 17L${at(32)} 49Q${at(46)} 60 ${at(32)} 71L${at(-12)} 103Q${at(-30)} 114 ${at(-30)} 94Z`, 'yellow', { shade: 0.12 });
  }, 100, 120);
export const SIDES = { left: side(-1), right: side(1) };
