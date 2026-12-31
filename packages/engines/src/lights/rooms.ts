// Who lives behind the windows, and what stands there. Everything looks over the window sill, which is
// the lower edge of the drawing. The friends exist twice: awake, and fast asleep.
import { draw, ellipse, polygon, roundRect, star, type Art, type RampName } from '@zero1/art';

export interface Room {
  awake: string;
  /** Things do not sleep. */
  asleep?: string;
}

const [W, H] = [200, 190];
const thing = (name: string, content: (art: Art) => void): Room => ({ awake: draw(`lights-${name}`, content, W, H) });
const friend = (name: string, content: (art: Art, isAsleep: boolean) => void): Room => ({
  awake: draw(`lights-${name}`, (a) => content(a, false), W, H),
  asleep: draw(`lights-${name}-asleep`, (a) => content(a, true), W, H),
});

/** Shoulders below, so that the big head sits on something. */
const body = (a: Art, paint: RampName) => a.solid('M38 200C38 158 62 142 100 142S162 158 162 200Z', paint, { shade: 0.06 });

/** The striped cap of somebody who really wants to go to bed. */
function nightcap(a: Art, x: number, y: number, paint: RampName) {
  a.group(`translate(${x} ${y}) rotate(-9)`, () => {
    a.solid('M-44 0C-40 -46 -8 -66 28 -58C56 -52 70 -26 68 2C60 -14 50 -20 42 -18C44 -10 44 -4 42 0Z', paint, {
      shade: 0.09,
      inside: (b) => {
        for (const [from, to] of [[-30, -12], [-4, 14], [24, 34]]) b.line(`M${from} 6Q${from - 2} -30 ${to + 8} -66`, '#FFFFFF', 7, 0.55);
      },
    });
    a.pill(-50, -8, 98, 18, 'snow', { shade: 0.09 });
    a.ball(68, 8, 11, 11, 'snow');
  });
}

const CAT = friend('cat', (a, isAsleep) => {
  body(a, 'orange');
  for (const side of [-1, 1]) {
    a.group(`translate(100 0) scale(${side} 1) translate(-100 0)`, () => {
      a.solid(polygon([[40, 84], [42, 14], [94, 54]], 0.24), 'orange', { shade: 0.08 });
      a.flat(polygon([[52, 72], [52, 34], [80, 56]], 0.24), '#FFB7C9');
    });
  }
  a.solid(ellipse(100, 98, 70, 58), 'orange', {
    shade: 0.08,
    inside: (b) => {
      for (const x of [82, 100, 118]) b.line(`M${x} 34v${x === 100 ? 26 : 18}`, '#D9591C', 9, 0.6);
      b.dot(100, 126, 34, 24, '#FFF3DC', 0.95);
    },
  });
  a.eyes(100, 98, 62, 9.5, { closed: isAsleep });
  a.cheeks(100, 118, 96, 11);
  a.dot(100, 112, 7, 5, '#E45C99');
  a.smile(100, 119, isAsleep ? 14 : 24);
  a.shine(66, 62, 14, 7, -34, 0.55);
});

const BEAR = friend('bear', (a, isAsleep) => {
  body(a, 'bark');
  for (const x of [42, 158]) a.ball(x, 58, 22, 22, 'bark', { gloss: false }).dot(x, 60, 11, 11, '#F0C190');
  a.solid(ellipse(100, 104, 68, 60), 'bark', { shade: 0.08 });
  a.solid(ellipse(100, 128, 34, 25), 'wood', { shade: 0.06 });
  a.eyes(100, 100, 62, 9, { closed: isAsleep });
  a.cheeks(100, 122, 102, 11);
  a.dot(100, 116, 11, 8, '#1E2A5A');
  a.shine(96, 113, 3.4, 2, -20, 0.8);
  a.smile(100, 130, isAsleep ? 13 : 24);
  nightcap(a, 98, 60, 'blue');
});

const RABBIT = friend('rabbit', (a, isAsleep) => {
  body(a, 'turquoise');
  // One ear stands up. The other one is tired already.
  a.pill(52, 2, 34, 86, 'snow', { shade: 0.09 }).pill(61, 14, 16, 58, 'pink', { gloss: false, shade: 0 });
  a.pill(116, 6, 34, 84, 'snow', { shade: 0.09, rotate: isAsleep ? 38 : 20 }).pill(125, 18, 16, 54, 'pink', { gloss: false, shade: 0, rotate: isAsleep ? 38 : 20 });
  a.solid(ellipse(100, 108, 66, 56), 'snow', { shade: 0.08 });
  a.eyes(100, 104, 62, 9.5, { closed: isAsleep });
  a.cheeks(100, 124, 94, 12, 0.45);
  a.dot(100, 118, 7, 5.4, '#FF6B9A');
  if (!isAsleep) a.pill(92, 128, 16, 15, 'cream', { r: 4, gloss: false });
  a.smile(100, 124, isAsleep ? 14 : 28);
  a.shine(66, 78, 13, 7, -34, 0.8);
});

const OWL = friend('owl', (a, isAsleep) => {
  body(a, 'purple');
  for (const side of [-1, 1]) a.group(`translate(100 0) scale(${side} 1) translate(-100 0)`, () => a.solid(polygon([[34, 76], [32, 22], [88, 46]], 0.22), 'purple', { shade: 0.06 }));
  a.solid(ellipse(100, 104, 72, 64), 'purple', { shade: 0.08, inside: (b) => b.dot(100, 158, 40, 26, '#CDB8FF', 0.8) });
  for (const x of [70, 130]) a.solid(ellipse(x, 98, 31, 32), 'cream', { shade: 0.06 });
  a.eyes(100, 98, 58, isAsleep ? 13 : 14, { closed: isAsleep });
  a.solid(polygon([[88, 112], [112, 112], [100, 134]], 0.3), 'yellow', { shade: 0.1 });
  a.shine(66, 52, 13, 6, -30, 0.5);
});

const FROG = friend('frog', (a, isAsleep) => {
  body(a, 'yellow');
  for (const x of [60, 140]) a.ball(x, 62, 28, 28, 'leaf', { gloss: false });
  a.solid(ellipse(100, 112, 76, 54), 'leaf', { shade: 0.08, inside: (b) => b.dot(100, 148, 50, 24, '#E9F7A0', 0.85) });
  a.eyes(100, 64, 80, 12.5, { closed: isAsleep });
  a.cheeks(100, 112, 112, 12, 0.5);
  if (isAsleep) a.smile(100, 112, 26);
  else a.smile(100, 106, 56, { open: true });
  a.shine(54, 90, 12, 6, -36, 0.55);
});

const LAMP = thing('lamp', (a) => {
  a.raw(`<ellipse cx="100" cy="100" rx="98" ry="92" fill="${a.radial([[0, '#FFFFFF', 0.95], [0.5, '#FFF6C8', 0.6], [1, '#FFF6C8', 0]])}"/>`);
  a.pill(92, 92, 16, 84, 'metal', { shade: 0.1 });
  a.solid('M58 196C58 172 78 164 100 164S142 172 142 196Z', 'turquoise', { shade: 0.1 });
  a.dot(100, 104, 44, 13, '#FFF9DC');
  a.solid('M72 30H128C134 30 138 33 140 39L162 96C164 103 160 107 153 107H47C40 107 36 103 38 96L60 39C62 33 66 30 72 30Z', 'coral', {
    shade: 0.09,
    inside: (b) => {
      for (const [x, y] of [[74, 82], [104, 58], [130, 86], [88, 46]]) b.dot(x, y, 7, 7, '#FFE9D6', 0.95);
    },
  });
  a.shine(68, 56, 6, 16, 20, 0.6);
});

const PLANT = thing('plant', (a) => {
  a.tube('M100 150V66', 9, 'forest', { gloss: false });
  const leaf = (x: number, y: number, turn: number, long: number) =>
    a.group(`translate(${x} ${y}) rotate(${turn})`, () => {
      a.solid(ellipse(0, -long, long * 0.52, long), 'leaf', { shade: 0.1 });
      a.line(`M0 -6V${-long * 1.55}`, '#2E9E5B', 4, 0.6);
    });
  leaf(100, 136, -62, 34);
  leaf(100, 132, 60, 34);
  leaf(100, 104, -38, 32);
  leaf(100, 100, 40, 30);
  leaf(100, 84, 2, 36);
  a.solid('M56 142H144L134 200H66Z', 'coral', { shade: 0.08 });
  a.pill(48, 132, 104, 22, 'coral', { shade: 0.1 });
});

const FISH = thing('fish', (a) => {
  const bowl = 'M52 58H148C174 76 186 102 180 132C176 166 152 186 128 188H72C48 186 24 166 20 132C14 102 26 76 52 58Z';
  a.solid(bowl, { light: '#F3FDFF', base: '#BFEBFF', deep: '#7CC4F2', shade: '#4F9BD6' }, {
    shade: 0.05,
    inside: (b) => {
      b.flat('M0 88Q50 78 100 88T200 88V200H0Z', '#4DB5F5', 0.85);
      b.dot(100, 192, 80, 20, '#FBDDA3');
      b.tube('M52 186C44 164 60 156 52 130', 7, 'leaf', { gloss: false });
      b.tube('M64 188C70 170 60 162 68 146', 6, 'leaf', { gloss: false });
      b.solid('M136 126L170 104C174 118 174 134 170 150Z', 'orange', { shade: 0.08 });
      b.ball(114, 126, 34, 25, 'orange');
      b.dot(98, 120, 6.5, 8, '#1E2A5A').dot(96, 117, 2.4, 2.8, '#FFFFFF');
      b.smile(88, 131, 13);
      for (const [x, y, r] of [[74, 104, 5], [66, 90, 3.4]]) b.dot(x, y, r, r, '#FFFFFF', 0.85);
    },
  });
  a.pill(44, 46, 112, 17, 'snow', { shade: 0.09 });
  a.shine(44, 104, 7, 22, 14, 0.75);
});

const BOOKS = thing('books', (a) => {
  a.pill(24, 62, 32, 134, 'blue', { r: 9 }).pill(58, 82, 26, 114, 'yellow', { r: 8 }).pill(86, 54, 36, 142, 'coral', { r: 9 });
  a.pill(130, 72, 30, 128, 'leaf', { r: 9, rotate: 13 });
  a.dot(40, 100, 7, 7, '#FFFFFF', 0.85).dot(71, 118, 6, 6, '#FFFFFF', 0.85).dot(104, 92, 8, 8, '#FFFFFF', 0.85);
  a.line('M33 170h14M65 172h12M95 168h18', '#FFFFFF', 5, 0.6);
});

const MOBILE = thing('mobile', (a) => {
  a.line('M100 0V40M42 56V92M100 60V118M160 56V78', '#C98A4B', 4);
  a.pill(30, 38, 142, 16, 'wood');
  a.solid(star(42, 114, 27, 14, 5, -90, 0.4), 'coral', { shade: 0.09 });
  a.solid('M110 116A36 36 0 1 0 128 176A40 40 0 0 1 110 116Z', 'yellow', { shade: 0.08 });
  a.ball(160, 102, 25, 25, 'turquoise');
});

const FRIENDS = [CAT, RABBIT, OWL, BEAR, FROG];
const THINGS = [LAMP, PLANT, FISH, BOOKS, MOBILE];
/** More friends than things, so that there is somebody behind most windows. */
export const ROOMS: readonly Room[] = [...FRIENDS, ...THINGS];

export const WALLPAPERS = 3;

/** One crescent for the hints, the sign and the paper. */
export const CRESCENT = 'M58 8A42 42 0 1 0 92 66A36 36 0 0 1 58 8Z';
/** What stands on a window that has to be pressed: a small piece of the sign, so that nobody takes a moon for "dark" at a party. */
export const HINTS = {
  sleep: draw('lights-crescent', (a) => a.solid(CRESCENT, 'yellow', { shade: 0.08 }), 100, 100),
  party: draw('lights-balloon', (a) => {
    a.line('M50 72Q58 84 50 98', '#F4E3C6', 6);
    a.solid(polygon([[40, 80], [60, 80], [50, 66]], 0.2), 'coral', { shade: 0 });
    a.ball(50, 38, 32, 36, 'coral');
  }, 100, 100),
} as const;
/** What everybody wants, on a round sign. */
export const SIGNS = {
  sleep: draw('lights-sign-sleep', (a) => {
    a.solid(ellipse(100, 100, 100, 100), { light: '#5E74DB', base: '#2D3F9E', deep: '#1E2A6E', shade: '#151D50' }, { shade: 0.05 });
    a.group('translate(24 32) scale(1.36)', () => a.solid(CRESCENT, 'yellow', { shade: 0.08 }));
    // It sleeps.
    a.line('M58 104q9 8 18 2M52 126q8 7 15 2', '#A86404', 5.5);
    a.solid(star(136, 62, 19, 9, 5, -90, 0.4), 'yellow', { shade: 0.08 }).solid(star(152, 108, 11, 5, 5, -70, 0.4), 'yellow', { shade: 0.08 });
  }, 200, 200),
  party: draw('lights-sign-party', (a) => {
    a.solid(ellipse(100, 100, 100, 100), { light: '#FFFFFF', base: '#FFF1B8', deep: '#FFC94F', shade: '#F08C1A' }, { shade: 0.05 });
    a.line('M64 108Q74 146 98 176M100 92V176M138 110Q126 148 102 176', '#A8693F', 4.5);
    balloon(a, 62, 80, 'blue');
    balloon(a, 140, 82, 'leaf');
    balloon(a, 100, 58, 'coral');
  }, 200, 200),
} as const;

function balloon(a: Art, x: number, y: number, paint: RampName) {
  a.solid(polygon([[x - 7, y + 40], [x + 7, y + 40], [x, y + 30]], 0.2), paint, { shade: 0 });
  a.ball(x, y, 27, 33, paint);
}
/** Three balloons on strings, for both sides of a house with a party. */
export const BALLOONS = draw('lights-balloons', (a) => {
  a.line('M46 86Q56 150 74 206M76 66Q74 140 76 206M108 92Q96 150 78 206', '#F4E3C6', 3.4);
  balloon(a, 42, 60, 'turquoise');
  balloon(a, 112, 66, 'pink');
  balloon(a, 76, 38, 'yellow');
}, 152, 210);

export const DOOR = draw('lights-door', (a) => {
  a.solid('M6 204V72a54 54 0 0 1 108 0v132Z', 'snow', { shade: 0.05 });
  a.solid('M17 204V73a43 43 0 0 1 86 0v131Z', 'wood', { shade: 0.07 });
  a.dot(60, 72, 23, 23, '#8E5A34').dot(60, 72, 18, 18, '#33459F').shine(54, 65, 6, 3.4, -30, 0.6);
  a.pill(28, 112, 64, 74, { light: '#F6CB8C', base: '#E3A860', deep: '#C98A4B', shade: '#8E5A34' }, { r: 16, shade: 0.04, gloss: false });
  a.ball(88, 142, 6.5, 6.5, 'yellow');
  a.solid(roundRect(-6, 194, 132, 18, 9), 'snow', { shade: 0.1 });
}, 120, 210);
