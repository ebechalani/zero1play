// The rolling stock: twenty wagons with a load, open wagons for pictures, a covered one, and the locomotive.
// Every wagon is 120 × 112. Its wheels are drawn on their own, because they turn.
import { Art, ellipse, INK, polygon, roundRect, star, type Paint } from '@zero1/art/kit.ts';
import { cargo, type CargoName } from './cargo.ts';
import type { Load } from './loads.ts';

const cache = new Map<string, string>();
const once = (name: string, width: number, height: number, paint: (a: Art) => void) => {
  let svg = cache.get(name);
  if (!svg) {
    const art = new Art(`train-${name}`, width, height);
    paint(art);
    svg = art.toSvg();
    cache.set(name, svg);
  }
  return svg;
};

export const WAGON = { width: 120, height: 112 };
/** Where the axles are: the middle and the radius of each wheel. */
export const WHEELS = [
  [30, 97, 13],
  [90, 97, 13],
] as const;

const chassis = (a: Art) => a.pill(5, 79, 110, 12, 'ink', { r: 6, gloss: false });

/** A box on wheels, open at the top. `top` is its upper edge. */
function box(a: Art, paint: Paint, top: number, inside?: (a: Art) => void) {
  a.solid(roundRect(10, top, 100, 84 - top, 8), paint, { inside });
  a.pill(6, top - 4, 108, 10, paint, { r: 5 });
}
const ribs = (color: string, top: number) => (a: Art) => {
  for (const x of [32, 60, 88]) a.line(`M${x} ${top + 10}V80`, color, 3.4, 0.55);
};

const DROP = 'M60 41C66 49 70 54 70 59.5A10 10 0 0 1 50 59.5C50 54 54 49 60 41Z';
const HEART = (x: number, y: number, s: number) =>
  `M${x} ${y + 17 * s}C${x - 26 * s} ${y + 1 * s} ${x - 17 * s} ${y - 18 * s} ${x} ${y - 7 * s}C${x + 17 * s} ${y - 18 * s} ${x + 26 * s} ${y + 1 * s} ${x} ${y + 17 * s}Z`;

function tank(a: Art, paint: Paint, emblem: (a: Art) => void) {
  a.pill(46, 17, 28, 18, paint, { r: 7, gloss: false }).pill(42, 14, 36, 8, 'ink', { gloss: false });
  a.pill(6, 28, 108, 54, paint, {
    shade: 0.1, gloss: false,
    inside: () => {
      for (const x of [27, 86]) a.flat(roundRect(x, 20, 7, 70, 0), INK, 0.24);
    },
  });
  a.shine(38, 37, 15, 3, 0, 0.75).dot(60, 56, 19, 19, '#FFFFFF');
  emblem(a);
}

/** The arm with whatever hangs on it. */
function crane(a: Art, paint: Paint, load: (a: Art) => void) {
  a.pill(8, 70, 104, 13, 'metal', { r: 6, gloss: false });
  a.tube('M44 58L94 14', 10, paint).line('M54 58L88 28', INK, 2.4, 0.3);
  a.line('M95 15V42', INK, 2.6).ball(95, 14, 7, 7, 'ink', { gloss: false });
  load(a);
  a.solid(roundRect(12, 30, 42, 43, 10), paint).solid(roundRect(19, 37, 25, 18, 5), 'sky', { shade: 0.05 }).pill(16, 60, 28, 6, 'ink', { gloss: false });
}

function logs(a: Art, bark: Paint, marks: boolean) {
  a.pill(6, 74, 108, 11, 'metal', { r: 5, gloss: false });
  for (const [x, y, width] of [[9, 56, 102], [13, 37, 94], [22, 18, 76]] as const) {
    a.pill(x, y, width, 20, bark, { shade: 0.12 });
    if (marks) for (const at of [0.2, 0.42, 0.66]) a.pill(x + width * at, y + (at === 0.42 ? 11 : 5), 11, 3.2, 'ink', { gloss: false });
    else a.line(`M${x + 16} ${y + 12}H${x + width * 0.42}M${x + width * 0.52} ${y + 8}H${x + width * 0.74}`, '#57312B', 2, 0.45);
    a.solid(ellipse(x + width - 9, y + 10, 8, 10), 'wood', { shade: 0.08 }).line(ellipse(x + width - 9, y + 10, 3.6, 5), '#A8693F', 1.8);
  }
  for (const x of [24, 86]) a.pill(x, 26, 7, 58, 'ink', { gloss: false });
}

function coach(a: Art, paint: Paint, windows: (a: Art) => void) {
  a.solid(roundRect(6, 24, 108, 60, 14), paint, { shade: 0.06 }).pill(1, 17, 118, 14, 'cream', { r: 7 });
  a.pill(6, 68, 108, 7, 'yellow', { r: 0, gloss: false });
  windows(a);
}
/** Somebody who looks out of the window. */
const guest = (a: Art, x: number, skin: Paint, hair: string) => {
  a.dot(x, 47, 8.4, 9, hair).solid(ellipse(x, 51, 7.4, 8), skin, { shade: 0.04 }).dot(x - 2.7, 50, 1.2, 1.6, INK).dot(x + 2.7, 50, 1.2, 1.6, INK);
};
const pane = (a: Art, x: number, who: () => void) => {
  a.solid(roundRect(x, 38, 25, 24, 6), 'cream', { shade: 0 });
  a.clip(roundRect(x + 2.4, 40.4, 20.2, 19.2, 4), () => {
    a.flat(roundRect(x, 38, 25, 24, 0), '#BFE6FF');
    who();
  });
};

function tent(a: Art, stripe: string, deep: string, top: (a: Art) => void) {
  const roof = polygon([[60, 14], [113, 48], [7, 48]], 0.08);
  a.solid(roundRect(15, 42, 90, 42, 5), 'cream', {
    inside: () => {
      for (const x of [15, 45, 75]) a.flat(roundRect(x, 40, 15, 46, 0), stripe);
      a.flat('M60 54Q71 66 73 86H47Q49 66 60 54Z', deep);
    },
  });
  a.solid(roof, 'cream', {
    inside: () => {
      for (const x of [7, 49.4, 91.8]) a.flat(`M60 12L${x} 50H${x + 21.2}Z`, stripe);
    },
  });
  for (let i = 0; i < 6; i++) a.ball(15.8 + i * 17.7, 49, 8.9, 6.5, i % 2 ? 'cream' : { light: stripe, base: stripe, deep, shade: deep }, { gloss: false });
  top(a);
}

function bunch(a: Art, balloon: (x: number, y: number, paint: Paint) => void) {
  a.line('M34 44Q40 58 54 62M60 34V62M86 44Q80 58 66 62', INK, 1.8, 0.55);
  balloon(33, 30, 'coral');
  balloon(87, 30, 'blue');
  balloon(60, 20, 'yellow');
  box(a, 'leaf', 60, ribs('#1B7256', 56));
}

/** An aquarium. */
function sea(a: Art, floor: string, creature: (a: Art) => void) {
  const glass = roundRect(10, 24, 100, 60, 10);
  a.solid(glass, { light: '#D9F6FF', base: '#8FDDF2', deep: '#3FA9D6', shade: '#2F7DCB' }, {
    shade: 0.05,
    inside: () => {
      a.flat(roundRect(10, 20, 100, 13, 0), '#FFFFFF', 0.65);
      a.flat('M6 76Q30 68 56 75T116 72V90H6Z', floor);
      a.line('M25 78Q20 68 26 60T25 48M97 78Q102 70 97 62', '#2E9E5B', 5);
    },
  });
  creature(a);
  a.line('M20 38L34 30M20 48L28 43', '#FFFFFF', 3.4, 0.75).pill(6, 17, 108, 10, 'metal', { r: 5 });
}

const DRAW: Record<Load, (a: Art) => void> = {
  water: (a) => tank(a, 'metal', () => a.solid(DROP, 'blue')),
  juice: (a) =>
    tank(a, 'orange', () => {
      a.ball(60, 56, 14, 14, 'orange', { gloss: false }).dot(60, 56, 11, 11, '#FFE08A');
      for (let i = 0; i < 6; i++) a.group(`rotate(${i * 60} 60 56)`, () => a.flat('M60 54.4L56.4 47.4Q60 45 63.6 47.4Z', '#FF9640'));
    }),
  'yellow-crane': (a) => crane(a, 'yellow', () => a.solid(roundRect(80, 41, 30, 25, 4), 'wood').line('M82 49.5H108M82 57.5H108', '#A8693F', 2)),
  'red-crane': (a) =>
    crane(a, 'red', () => {
      a.tube('M83 62V54A12 12 0 0 1 107 54V62', 9, 'blue', { gloss: false }).flat(roundRect(78.5, 58, 9, 8, 2), '#F1F5FF').flat(roundRect(102.5, 58, 9, 8, 2), '#F1F5FF');
    }),
  'brown-logs': (a) => logs(a, 'bark', false),
  'white-logs': (a) => logs(a, 'snow', true),
  'blue-coach': (a) =>
    coach(a, 'blue', () => {
      pane(a, 14, () => guest(a, 26.5, 'skinLight', '#A8693F'));
      pane(a, 47.5, () => guest(a, 60, 'skinDeep', '#1E2A5A'));
      pane(a, 81, () => guest(a, 93.5, 'skinTan', '#7F4A33'));
    }),
  'pink-coach': (a) =>
    coach(a, 'pink', () => {
      for (const x of [23, 47.6, 72.4, 97]) a.ball(x, 50, 10.4, 10.4, 'cream', { gloss: false, shade: 0 }).ball(x, 50, 7.8, 7.8, 'sky', { gloss: false }).shine(x - 2.6, 46.6, 2.4, 1.3);
    }),
  coal: (a) => {
    for (const [x, y, r] of [[28, 47, 13], [92, 47, 13], [45, 37, 14], [76, 36, 14], [60, 27, 13], [60, 46, 14]] as const) {
      a.solid(polygon([[x - r, y + 2], [x - r * 0.5, y - r], [x + r * 0.6, y - r * 0.85], [x + r, y + 3], [x + r * 0.3, y + r], [x - r * 0.6, y + r * 0.9]], 0.2), 'ink', { shade: 0.12 }).shine(x - r * 0.35, y - r * 0.5, 3.4, 1.6, -30, 0.45);
    }
    box(a, 'purple', 52, ribs('#47249E', 48));
  },
  sand: (a) => {
    a.solid('M14 56Q30 40 44 32Q60 20 74 31Q92 42 106 56Z', 'sand', { shade: 0.1 });
    for (const [x, y] of [[48, 42], [66, 35], [80, 48], [36, 50], [60, 50]] as const) a.dot(x, y, 1.6, 1.3, '#C98A4B', 0.7);
    a.line('M80 36L90 12', '#A8693F', 4).tube('M84 11L97 15', 5, 'red', { gloss: false }).solid('M73 32L87 37Q85 50 75 49Q69 44 73 32Z', 'red', { shade: 0.08 });
    box(a, 'turquoise', 52, ribs('#0B6470', 48));
  },
  'giraffe-wagon': (a) => {
    cargo(a, 'giraffe');
    box(a, 'leaf', 58, slats('#1B7256'));
  },
  'elephant-wagon': (a) => {
    cargo(a, 'elephant');
    box(a, 'orange', 58, slats('#B0441A'));
    cargo(a, 'trunk');
  },
  tulips: (a) => flowers(a, 'tulip', 'blue'),
  sunflowers: (a) => flowers(a, 'sunflower', 'coral'),
  'red-tent': (a) => tent(a, '#EF4A4A', '#A92B55', () => a.line('M60 16V2', INK, 2.6).flat('M61 2L79 7.5L61 13Z', '#FBBF24')),
  'blue-tent': (a) => tent(a, '#2563EB', '#1E2F86', () => a.solid(star(60, 11, 11, 5.4), 'yellow')),
  balloons: (a) => bunch(a, (x, y, paint) => a.ball(x, y, 15.5, 17.5, paint).flat(`M${x - 3} ${y + 20.5}L${x} ${y + 16}L${x + 3} ${y + 20.5}Z`, INK, 0.5)),
  hearts: (a) => bunch(a, (x, y, paint) => a.solid(HEART(x, y, 1), paint === 'blue' ? 'purple' : paint === 'yellow' ? 'red' : 'pink', { shade: 0.08 }).shine(x - 8, y - 6, 3.4, 2)),
  'fish-tank': (a) => sea(a, '#FBDDA3', () => cargo(a, 'fish')),
  'octopus-tank': (a) => sea(a, '#FFC9DF', () => cargo(a, 'octopus')),
};

const slats = (color: string) => (a: Art) => a.line('M12 71H108', color, 3.4, 0.55).line('M34 64V84M86 64V84', color, 3.4, 0.4);

function flowers(a: Art, kind: CargoName, paint: Paint) {
  a.line('M28 60V38M60 60V26M92 60V38M44 60V48M76 60V48', '#2E9E5B', 4.4);
  for (const [x, y] of [[36, 54], [52, 52], [68, 52], [84, 54]] as const) a.group(`rotate(${x < 60 ? -36 : 36} ${x} ${y})`, () => a.ball(x, y, 4, 9, 'leaf', { gloss: false }));
  for (const [x, y] of [[28, 32], [92, 32], [60, 19]] as const) a.group(`translate(${x} ${y})`, () => cargo(a, kind));
  box(a, paint, 62, ribs('#FFFFFF', 58));
}

export const loadOf = (load: Load) =>
  once(load, WAGON.width, WAGON.height, (a) => {
    chassis(a);
    DRAW[load](a);
  });

/** Open wagons for pictures. Their colours do not repeat within a train of up to seven. */
const OPEN: readonly Paint[] = ['turquoise', 'coral', 'yellow', 'blue', 'leaf', 'purple', 'orange', 'pink', 'red', 'metal'];
export const openWagon = (paint: number) =>
  once(`open-${paint}`, WAGON.width, WAGON.height, (a) => {
    const color = OPEN[paint % OPEN.length];
    chassis(a);
    a.pill(3, 40, 11, 42, color, { r: 5 }).pill(106, 40, 11, 42, color, { r: 5 }).pill(2, 70, 116, 16, color, { r: 7 });
    for (const x of [24, 60, 96]) a.dot(x, 78, 2.6, 2.6, '#FFFFFF', 0.75);
  });

/** Nobody knows what is under the sheet. */
export const coveredWagon = () =>
  once('covered', WAGON.width, WAGON.height, (a) => {
    chassis(a);
    a.solid('M9 84Q8 48 18 34Q28 22 60 22T102 34Q112 48 111 84Q103 78 94 84Q86 78 77 84Q69 78 60 84Q51 78 43 84Q34 78 26 84Q17 78 9 84Z', 'wood', {
      inside: () => {
        a.line('M30 28Q24 52 26 82M60 24V82M90 28Q96 52 94 82', '#C98A4B', 3, 0.55);
        a.flat(roundRect(66, 38, 20, 17, 4), '#FF8FBC').line('M68 42L64 38M84 42L88 38M68 52L64 55M84 52L88 55', '#FFFFFF', 1.8);
      },
    });
    a.line('M12 62Q60 72 108 62', '#8E5A34', 3.4).shine(34, 34, 9, 3.4, -18, 0.6);
  });

export const wheel = () =>
  once('wheel', 40, 40, (a) => {
    a.ball(20, 20, 19.5, 19.5, 'ink', { gloss: false }).ball(20, 20, 13.5, 13.5, 'metal', { gloss: false });
    a.line('M20 9.5V30.5M9.5 20H30.5', '#8593C4', 3.4).ball(20, 20, 5, 5, 'yellow', { gloss: false });
  });

export const ENGINE = { width: 156, height: 112 };
/** Where the friend looks out, and the wheels, as the locomotive is drawn: to the left. */
export const WINDOW = { x: 99, y: 19, width: 43, height: 41 };
export const ENGINE_WHEELS = [
  [30, 99, 11],
  [58, 99, 11],
  [118, 95, 15],
] as const;

export const locomotive = () =>
  once('engine', ENGINE.width, ENGINE.height, (a) => {
    a.solid('M8 86L-4 108H26L30 84Z', 'yellow', { shade: 0.06 });
    a.pill(6, 80, 146, 13, 'ink', { r: 6, gloss: false });
    a.solid(roundRect(28, 10, 20, 34, 5), 'ink').pill(21, 6, 34, 12, 'yellow', { r: 6, gloss: false });
    a.ball(74, 34, 11, 10, 'yellow', { gloss: false });
    a.solid(roundRect(8, 34, 96, 50, 24), 'blue', { inside: () => a.flat(roundRect(78, 30, 8, 60, 0), '#FBBF24') });
    a.solid(roundRect(90, 8, 60, 76, 11), 'coral').pill(83, 3, 72, 13, 'yellow', { r: 6, gloss: false });
    a.solid(roundRect(WINDOW.x - 4, WINDOW.y - 4, WINDOW.width + 8, WINDOW.height + 8, 12), 'cream', { shade: 0 });
    a.flat(roundRect(WINDOW.x, WINDOW.y, WINDOW.width, WINDOW.height, 9), '#BFE6FF');
    a.ball(9, 58, 7, 7, 'yellow', { gloss: false }).shine(33, 42, 12, 3, -6, 0.7);
    a.eyes(38, 55, 22, 5).cheeks(38, 66, 40, 5).smile(38, 64, 13);
  });
