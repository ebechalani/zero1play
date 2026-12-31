import { blob, draw, star } from '@zero1/art';
import type { Cell } from './world.ts';

/** Which of the chosen pictures stands on a tile, or null for a rock. The tile decides, so that nothing else changes when a teacher erases one. */
export const wallAt = (ids: readonly string[], { x, y }: Cell): string | null => (ids.length > 0 ? ids[(x + y * 11) % ids.length] : null);

// What the little world is made of when nobody chose a picture. Everything stands on the lower edge.

export const ROCK = draw(
  'robot-rock',
  (a) => {
    a.solid(blob([[20, 186], [14, 128], [48, 62], [104, 34], [156, 58], [186, 122], [182, 184], [100, 200]], 0.95), 'metal', { shade: 0.11 });
    a.solid(blob([[112, 196], [106, 158], [134, 120], [178, 114], [212, 146], [218, 190], [166, 204]], 0.95), { light: '#DCE4F8', base: '#9FAED6', deep: '#7683B4', shade: '#4C5889' }, { shade: 0.1 });
    a.shine(70, 82, 17, 9, -34, 0.75);
    a.shine(148, 138, 9, 5, -30, 0.55);
    a.line('M112 88q12 8 10 24', '#7683B4', 6, 0.55);
    a.line('M58 138q-6 14 2 26', '#7683B4', 6, 0.45);
  },
  232,
  204,
);

export const FLAG = draw(
  'robot-flag',
  (a) => {
    a.ball(66, 240, 44, 15, 'wood', { gloss: false, shade: 0.16 });
    a.pill(58, 26, 16, 214, 'wood');
    a.solid('M72 40C104 26 126 56 158 46C178 40 194 42 206 48C192 66 190 84 204 110C184 118 160 102 134 112C110 121 90 124 72 118Z', 'coral', { shade: 0.1 });
    a.ring(130, 79, 20, 20, 8, 'cream');
    a.shine(92, 58, 10, 5, -18, 0.55);
    a.ball(66, 24, 17, 17, 'yellow');
  },
  216,
  256,
);

export const STAR = draw(
  'robot-star',
  (a) => {
    a.solid(star(100, 104, 92, 48, 5, -90, 0.36), 'yellow', { shade: 0.1 });
    a.shine(74, 72, 15, 8, -36, 0.8);
  },
  200,
  200,
);

/** A tool of the map editor. */
export const ERASER = draw(
  'robot-eraser',
  (a) => {
    a.solid('M34 118L96 44C104 34 118 33 127 41L184 90C194 98 195 112 187 121L125 193C117 202 103 203 94 195L36 146C27 138 26 127 34 118Z', 'pink', { shade: 0.1 });
    a.solid('M96 44C104 34 118 33 127 41L184 90C194 98 195 112 187 121L150 164L60 87Z', 'snow', { shade: 0.1 });
    a.shine(112, 66, 14, 6, 40, 0.8);
  },
  222,
  222,
);
