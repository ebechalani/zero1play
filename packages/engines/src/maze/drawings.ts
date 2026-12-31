// What waits at the end, what lies on the way, and what the friend drives.
import { blob, draw, polygon, roundRect, star } from '@zero1/art';
import type { Goal, Look } from './logic.ts';

/** All goals stand on the lower edge of the same square. */
const goal = (name: string, content: Parameters<typeof draw>[1]) => draw(`maze-${name}`, content, 240, 240);
const item = (name: string, content: Parameters<typeof draw>[1]) => draw(`maze-${name}`, content, 160, 160);

const HOME = goal('home', (a) => {
  a.solid(roundRect(48, 104, 144, 124, 34), 'cream', { shade: 0.09 });
  // A door like a One, and a round window that is lit.
  a.solid('M96 228v-52a27 27 0 0 1 54 0v52Z', 'turquoise', { shade: 0.1 });
  a.dot(139, 196, 5, 5, '#FFE08A');
  a.ring(120, 126, 17, 17, 6, 'wood');
  a.dot(120, 126, 11.5, 11.5, '#FFE27A');
  a.shine(116, 121, 4, 2.6, -30, 0.9);
  // A mushroom roof.
  a.solid('M16 122C12 62 58 14 120 14S228 62 224 122C223 136 206 138 190 132C146 118 94 118 50 132C34 138 17 136 16 122Z', 'coral', {
    shade: 0.1,
    inside: (b) => {
      for (const [x, y, r] of [[74, 74, 17], [132, 50, 13], [176, 88, 16], [116, 96, 9], [36, 108, 10], [214, 116, 8]]) b.dot(x, y, r, r * 0.9, '#FFF3E8', 0.95);
    },
  });
  a.shine(68, 42, 21, 8, -34, 0.6);
});

const PICNIC = goal('picnic', (a) => {
  const cloth = polygon([[14, 172], [116, 126], [228, 168], [128, 226]], 0.1);
  a.solid(cloth, 'snow', {
    shade: 0.05,
    inside: (b) => {
      for (const k of [0.18, 0.5, 0.82]) {
        b.line(`M${14 + 102 * k} ${172 - 46 * k}L${128 + 100 * k} ${226 - 58 * k}`, '#FF6B6B', 13, 0.75);
        b.line(`M${14 + 114 * k} ${172 + 54 * k}L${116 + 112 * k} ${126 + 42 * k}`, '#FF6B6B', 11, 0.5);
      }
    },
  });
  // The basket.
  a.tube('M66 112C66 34 172 34 172 112', 13, 'bark');
  a.solid('M48 104H190C190 150 178 178 162 182H76C60 178 48 150 48 104Z', 'wood', {
    shade: 0.1,
    inside: (b) => {
      for (const y of [126, 146, 166]) b.line(`M44 ${y}q75 12 150 0`, '#C98A4B', 5, 0.7);
      for (const x of [76, 98, 120, 142, 164]) b.line(`M${x} 104L${120 + (x - 120) * 0.8} 184`, '#C98A4B', 4, 0.45);
    },
  });
  a.pill(40, 94, 158, 20, 'wood');
  // An apple and a round loaf look out.
  a.ball(94, 82, 23, 21, 'red');
  a.line('M95 62q2 -8 8 -11', '#7F4A33', 5);
  a.ball(144, 84, 28, 18, 'orange');
  a.pill(40, 94, 158, 20, 'wood');
  a.ball(190, 188, 17, 16, 'red');
  a.line('M190 173q1 -6 6 -8', '#7F4A33', 4);
});

const PEARL = goal('pearl', (a) => {
  // The open lid of the shell, with its ribs.
  a.solid('M120 14C176 14 224 58 222 116C221 142 178 158 120 158S19 142 18 116C16 58 64 14 120 14Z', 'purple', {
    shade: 0.09,
    inside: (b) => {
      for (const x of [34, 74, 120, 166, 206]) b.line(`M120 168Q${120 + (x - 120) * 0.8} 90 ${x} ${20 + Math.abs(x - 120) * 0.5}`, '#CDB8FF', 7, 0.55);
    },
  });
  a.dot(120, 142, 86, 34, '#47249E', 0.55);
  a.solid('M18 148C44 134 196 134 222 148C228 196 178 228 120 228S12 196 18 148Z', 'purple', {
    shade: 0.1,
    inside: (b) => {
      for (const x of [44, 82, 120, 158, 196]) b.line(`M${x} 146Q${120 + (x - 120) * 0.8} 200 ${120 + (x - 120) * 0.45} 232`, '#CDB8FF', 6, 0.45);
    },
  });
  a.solid('M24 152C56 142 184 142 216 152C190 172 50 172 24 152Z', 'pink', { shade: 0.06 });
  a.ball(120, 122, 38, 38, { light: '#FFFFFF', base: '#FFF6E6', deep: '#E9D3F2', shade: '#B79BD9' });
  a.shine(68, 44, 20, 8, -36, 0.55);
});

const STAR = goal('star', (a) => {
  a.solid('M66 190H174L188 228H52Z', 'blue', { shade: 0.12 });
  a.pill(46, 216, 148, 18, 'blue', { gloss: false });
  a.solid(star(120, 106, 100, 54, 5, -90, 0.36), 'yellow', { shade: 0.1 });
  a.eyes(120, 104, 40, 8);
  a.cheeks(120, 122, 66, 9);
  a.smile(120, 118, 24);
  a.shine(94, 62, 15, 8, -36, 0.8);
});

export const GOAL_PICTURES: Record<Goal, string> = { home: HOME, picnic: PICNIC, pearl: PEARL, star: STAR };

const STRAWBERRY = item('strawberry', (a) => {
  a.solid(blob([[80, 46], [122, 40], [142, 68], [122, 118], [80, 150], [38, 118], [18, 68], [38, 40]], 0.95), 'red', { shade: 0.1 });
  for (const [x, y] of [[52, 72], [80, 66], [110, 72], [64, 96], [96, 96], [80, 122]]) a.dot(x, y, 4, 5.4, '#FFE08A');
  a.solid(star(80, 40, 44, 17, 6, -90, 0.3), 'leaf', { shade: 0.08 });
  a.tube('M80 36q2 -18 14 -24', 9, 'leaf');
  a.shine(42, 64, 10, 5, -40, 0.65);
});
const STARFISH = item('starfish', (a) => {
  a.solid(star(80, 84, 72, 35, 5, -84, 0.46), 'yellow', { shade: 0.11 });
  for (let i = 0; i < 5; i++) {
    const angle = ((-84 + i * 72) * Math.PI) / 180;
    for (const far of [22, 40]) a.dot(80 + Math.cos(angle) * far, 84 + Math.sin(angle) * far, 6 - far / 14, 6 - far / 14, '#F08C1A', 0.75);
  }
  a.shine(66, 38, 10, 5, -50, 0.7);
});
const BALL = item('ball', (a) => {
  a.ball(80, 82, 66, 66, 'coral', {
    inside: (b) => {
      b.line('M-4 96Q80 58 164 96', '#FFF3DC', 26);
      b.dot(80, 22, 22, 14, '#FFF3DC');
    },
  });
});
/** At night everything that is to be collected shines by itself. */
const FIREFLY = item('firefly', (a) => {
  a.dot(80, 80, 78, 78, a.radial([[0, '#FFF6B8', 0.95], [0.45, '#FFE27A', 0.55], [1, '#FFD23E', 0]]));
  a.ball(54, 58, 26, 15, 'sky', { rotate: 28, opacity: 0.92 });
  a.ball(106, 58, 26, 15, 'sky', { rotate: -28, opacity: 0.92 });
  a.ball(80, 100, 24, 30, { light: '#FFFDE0', base: '#FFE766', deep: '#FFC52E', shade: '#F08C1A' });
  a.ball(80, 64, 21, 19, 'ink', { gloss: false });
  a.dot(72, 63, 4.5, 5.5, '#FFFFFF');
  a.dot(88, 63, 4.5, 5.5, '#FFFFFF');
  a.line('M71 48q-4 -12 -13 -14M89 48q4 -12 13 -14', '#1E2A5A', 4.5);
});
export const itemPicture = (look: Look, isDark: boolean) => (isDark ? FIREFLY : { hedge: STRAWBERRY, reef: STARFISH, blocks: BALL }[look]);

/** A toy car from above. It looks up; the board turns it. `sides` paints its wings in the colours of the two turning buttons. */
export const carPicture = (sides: boolean) =>
  draw(
    sides ? 'maze-car-sides' : 'maze-car',
    (a) => {
      for (const [x, y] of [[4, 34], [128, 34], [4, 124], [128, 124]]) a.pill(x, y, 28, 48, 'ink', { gloss: false });
      a.solid(roundRect(20, 8, 120, 184, 46), 'purple', { shade: 0.08 });
      a.solid('M34 60V130C22 130 16 118 16 95S22 60 34 60Z', sides ? 'turquoise' : 'purple', { shade: 0.06 });
      a.solid('M126 60V130C138 130 144 118 144 95S138 60 126 60Z', sides ? 'orange' : 'purple', { shade: 0.06 });
      a.ball(50, 22, 15, 11, 'yellow');
      a.ball(110, 22, 15, 11, 'yellow');
      a.solid(roundRect(42, 48, 76, 26, 13), 'sky', { shade: 0.08 });
      a.solid(roundRect(42, 84, 76, 78, 30), { light: '#8B6FE0', base: '#5B34B8', deep: '#47249E', shade: '#2E1670' }, { shade: 0.06 });
      a.shine(38, 34, 5, 14, 24, 0.5);
    },
    160,
    200,
  );

export const LANTERN = draw(
  'maze-lantern',
  (a) => {
    a.tube('M54 44C54 4 106 4 106 44', 9, 'wood');
    a.dot(80, 104, 74, 78, a.radial([[0, '#FFF3B0', 0.9], [0.5, '#FFE27A', 0.35], [1, '#FFE27A', 0]]));
    a.solid(roundRect(38, 58, 84, 92, 34), { light: '#FFFDEB', base: '#FFE98A', deep: '#FBBF24', shade: '#F08C1A' }, { shade: 0.08 });
    a.solid('M80 72C98 94 100 108 96 120C92 134 68 134 64 120C60 108 66 102 80 72Z', 'orange', { shade: 0.08 });
    a.dot(80, 120, 9, 11, '#FFF6C9');
    a.pill(34, 40, 92, 24, 'coral');
    a.pill(34, 142, 92, 24, 'coral');
    a.shine(54, 86, 5, 15, 10, 0.85);
  },
  160,
  176,
);

/** A mitten that points, for showing what a finger can do here. */
export const HAND = draw(
  'maze-hand',
  (a) => {
    a.solid('M58 18a17 17 0 0 1 34 0V84C104 74 124 78 126 92C142 88 156 98 154 116L150 142C146 172 126 188 98 188C70 188 58 176 46 154L22 112C14 98 32 84 46 96L58 108Z', 'snow', { shade: 0.08 });
    a.line('M98 96v22M126 104v18', '#A9B7E2', 5);
    a.solid(roundRect(54, 176, 86, 26, 13), 'coral', { shade: 0.1 });
    a.shine(69, 26, 4, 10, 8, 0.9);
  },
  176,
  208,
);
