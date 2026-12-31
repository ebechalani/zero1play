// Hair, headscarves and a cap, around a grown-up head whose middle is (60, 58). The top of the head is at 29.
import { ellipse, RAMPS, type Art, type Ramp } from '@zero1/art/kit.ts';
import type { Style } from './looks.ts';

interface Cut {
  /** Behind the head and the shoulders. */
  back?(a: Art, paint: Ramp): void;
  /** In front of the forehead. */
  front?(a: Art, paint: Ramp): void;
  hidesEars?: boolean;
  /** Throws no shadow on the forehead. */
  isBare?: boolean;
}

/** Round locks beside each other. */
const locks = (a: Art, paint: Ramp, places: readonly (readonly [x: number, y: number, r: number])[]) => {
  for (const [x, y, r] of places) a.ball(x, y, r, r, paint, { gloss: false, shade: 0.1 });
};
const gloss = (a: Art, x = 47, y = 32, size = 1) => a.shine(x, y, 7.5 * size, 2.4 * size, -28, 0.42);

/** A cap of hair from ear to ear that leaves the forehead free. */
const CAP = 'M33.5 57C29 33 42 21 60 21C78 21 91 33 86.5 57C85 49 81 43.5 75 41C65 45.5 50 45 45 41.500C39 44 35 49 33.5 57Z';
const FRINGE = 'M33 58C28 32 42 20 60 20C78 20 92 32 87 58C85.5 52 84 49 81.5 47.500C74 50.5 67 50 62.5 47C56 51 44 51 38.5 47.500C36 49 34.5 53 33 58Z';
const CURTAINS = 'M61 27C55 41 44 47 36.5 49.500C34 53 33.5 60 33.5 66C28 50 30 21 60 20C90 21 92 50 86.5 66C86.5 60 86 53 83.5 49.500C76 47 65 41 61 27Z';
const SWEPT = 'M33.5 56C29 32 44 19 62 20C82 21 91 36 86.5 57C85 49 82 44.5 77.5 42.500C65 44 53 40.5 47 34C46 42 41 47 37 49C35 51 34 53 33.5 56Z';
const LONG = 'M29 60C24 30 42 17 60 17C78 17 96 30 91 60C93 78 98 88 93 101C82 108 38 108 27 101C22 88 27 78 29 60Z';
const BOB = 'M29 58C25 30 42 18 60 18C78 18 95 30 91 58C93 70 94 78 89 85C80 91 40 91 31 85C26 78 27 70 29 58Z';

const cap = (d: string) => (a: Art, paint: Ramp) => {
  a.solid(d, paint, { shade: 0.05 });
  gloss(a);
};
const behind = (d: string) => (a: Art, paint: Ramp) => void a.solid(d, paint, { shade: 0.05 });
const bow = (a: Art, x: number, y: number, paint: Ramp, size = 1) => {
  for (const side of [-1, 1]) a.ball(x + side * 5 * size, y, 5 * size, 3.8 * size, paint, { gloss: false, rotate: side * 18, shade: 0.14 });
  a.ball(x, y, 2.6 * size, 2.6 * size, paint, { gloss: false, shade: 0.2 });
};

const CLOUD = [[34, 50, 10], [35, 37, 11], [45, 27, 11], [60, 22, 12], [75, 27, 11], [85, 37, 11], [86, 50, 10]] as const;

/** The band around the face of a headscarf: everything but the face itself. */
const veil = (outside: string, faceTop: number) => `${outside} ${ellipse(60, 60.5 + faceTop, 21.5, 25)}`;
const VEIL = 'M60 19C82 19 92 37 90 58C89 72 84 82 76 88C70 92 50 92 44 88C36 82 31 72 30 58C28 37 38 19 60 19Z';

export const HAIR: Record<Style, Cut> = {
  /* ---------- Babies ---------- */
  curl: { front: (a, paint) => void a.tube('M55 31C53 22 62 17 66 22C69 27 62 30 61 26', 3.4, paint, { gloss: false }), isBare: true },
  tuft: { front: (a, paint) => void a.solid('M48 33C48 24 54 22 56 25C57 18 64 17 64 24C69 20 73 26 71 33C64 30 56 30 48 33Z', paint), isBare: true },
  bow: { front(a, paint) { a.solid('M47 34C49 23 71 23 73 34C64 30 56 30 47 34Z', paint); bow(a, 60, 25, RAMPS.coral, 1.25); }, isBare: true },

  /* ---------- Girls and women ---------- */
  pigtails: {
    back(a, paint) { for (const side of [-1, 1]) { a.ball(60 + side * 39, 66, 10, 15, paint, { rotate: side * -14, shade: 0.1 }); a.ball(60 + side * 31, 54, 4.5, 4.5, RAMPS.yellow, { gloss: false }); } },
    front(a, paint) { cap(FRINGE)(a, paint); },
  },
  long: { back: behind(LONG), front: cap(CURTAINS), hidesEars: true },
  puffs: {
    back(a, paint) { for (const side of [-1, 1]) { locks(a, paint, [[60 + side * 31, 27, 14], [60 + side * 38, 20, 8], [60 + side * 24, 17, 8], [60 + side * 41, 32, 7]]); } },
    front(a, paint) { a.solid(CAP, paint, { shade: 0.05 }); for (const side of [-1, 1]) a.ball(60 + side * 22, 32, 4, 4, RAMPS.pink, { gloss: false }); },
  },
  bob: { back: behind(BOB), front: cap(FRINGE), hidesEars: true },
  ponytail: {
    back(a, paint) { a.solid('M78 24C98 16 112 32 107 52C105 66 98 74 92 76C97 62 92 46 80 40Z', paint, { shade: 0.06 }); a.ball(82, 29, 5, 5, RAMPS.turquoise, { gloss: false }); },
    front: cap(SWEPT),
  },
  curls: {
    back: (a, paint) => locks(a, paint, [[31, 78, 11], [89, 78, 11], [26, 64, 12], [94, 64, 12], [27, 48, 12], [93, 48, 12], [34, 33, 13], [86, 33, 13], [47, 22, 13], [73, 22, 13], [60, 18, 13]]),
    front: (a, paint) => locks(a, paint, [[38, 41, 8], [82, 41, 8], [47, 34, 8.5], [73, 34, 8.5], [60, 31, 9]]),
    hidesEars: true,
  },
  braid: {
    back(a, paint) { a.solid(CAP, paint); },
    front(a, paint) { locks(a, paint, [[88, 70, 7.5], [91, 80, 7], [92, 90, 6.5], [92, 99, 5.5]]); a.ball(92, 104, 3.6, 3.6, RAMPS.coral, { gloss: false }); cap(SWEPT)(a, paint); },
  },
  waves: {
    back: (a, paint) => { a.solid(LONG, paint, { shade: 0.05 }); locks(a, paint, [[29, 72, 10], [91, 72, 10], [28, 88, 11], [92, 88, 11], [36, 99, 10], [84, 99, 10]]); },
    front: cap(SWEPT), hidesEars: true,
  },
  bun: { back(a, paint) { a.ball(60, 17, 13, 11.5, paint, { shade: 0.1 }); }, front: cap(CAP) },
  perm: { back: (a, paint) => locks(a, paint, [[29, 62, 9], [91, 62, 9], [60, 19, 13]]), front: (a, paint) => locks(a, paint, [...CLOUD, [49, 34, 8], [60, 32, 8], [71, 34, 8]]), hidesEars: true },

  /* ---------- Headscarves ---------- */
  scarf: {
    back: (a, paint) => void a.solid('M60 17C85 17 95 38 92 60C92 76 100 88 108 124H12C20 88 28 76 28 60C25 38 35 17 60 17Z', paint, { shade: 0.04 }),
    front(a, paint) {
      a.raw('<g fill-rule="evenodd" clip-rule="evenodd">');
      a.flat(veil(VEIL, 0), a.volume(paint));
      a.raw('</g>');
      a.line('M39.5 52C41 40 49 34 60 34C71 34 79 40 80.5 52', paint.deep, 1.8, 0.5);
      a.line('M36 78C48 98 72 100 90 84', paint.deep, 2.2, 0.55);
      a.line('M46 92C58 104 80 103 96 96', paint.deep, 2.2, 0.4);
      gloss(a, 46, 29);
    },
    hidesEars: true, isBare: true,
  },
  'scarf-round': {
    back: (a, paint) => void a.solid('M60 17C85 17 95 38 92 60C91 78 88 86 95 97C84 108 36 108 25 97C32 86 29 78 28 60C25 38 35 17 60 17Z', paint, { shade: 0.05 }),
    front(a, paint) {
      a.raw('<g fill-rule="evenodd" clip-rule="evenodd">');
      a.flat(veil(VEIL, 0), a.volume(paint));
      a.raw('</g>');
      a.solid('M40 80C50 94 70 94 80 80C88 90 86 100 60 102C34 100 32 90 40 80Z', paint, { shade: 0.08 });
      for (const [x, y] of [[41, 31], [54, 25], [68, 25], [80, 32], [86, 46], [34, 45], [47, 95], [60, 97], [73, 95]] as const) a.dot(x, y, 1.9, 1.9, '#FFFFFF', 0.85);
    },
    hidesEars: true, isBare: true,
  },

  /* ---------- Boys and men ---------- */
  short: { front: cap(CAP) },
  part: { front: cap(SWEPT) },
  fringe: { front: cap(FRINGE) },
  curly: { front: (a, paint) => { locks(a, paint, CLOUD); locks(a, paint, [[45, 36, 8], [56, 32, 8.5], [68, 33, 8], [77, 38, 7]]); } },
  spiky: { front: (a, paint) => { a.solid('M33.5 57C30 46 31 40 30 34L39 34L38 23L49 27L54 14L62 24L72 15L74 27L85 24L82 35L91 38C89 46 88 50 86.5 57C85 49 81 44 75 41.500L68 45L61 40L53 45L46 41C39 44 35 49 33.5 57Z', paint, { shade: 0.05 }); gloss(a, 50, 31, 0.8); } },
  quiff: { front: (a, paint) => { a.solid('M33.5 57C30 42 34 32 41 28C40 17 58 11 76 16C90 20 92 38 86.5 57C85 49 82 44 77 41C66 41 52 41 45 37C41 42 36 48 33.5 57Z', paint, { shade: 0.05 }); gloss(a, 55, 23, 1.1); } },
  buzz: { front: (a, paint) => { a.solid('M34.5 52C32 36 44 26.5 60 26.500C76 26.5 88 36 85.5 52C83 44 79 40 74 38.500C64 40.5 56 40.5 46 38.500C41 40 37 44 34.5 52Z', paint, { shade: 0.03 }); } },
  bald: { front(a) { a.shine(49, 37, 7, 3.4, -28, 0.55); }, isBare: true },
  crown: {
    back: (a, paint) => locks(a, paint, [[33, 56, 8.5], [87, 56, 8.5], [33, 45, 7.5], [87, 45, 7.5], [35, 66, 6], [85, 66, 6]]),
    front(a, paint) { locks(a, paint, [[36, 46, 5.5], [84, 46, 5.5]]); a.shine(50, 37, 7, 3.2, -28, 0.55); }, isBare: true,
  },
  cap: {
    back: (a, paint) => locks(a, paint, [[34, 56, 7.5], [86, 56, 7.5], [35, 65, 6], [85, 65, 6]]),
    front(a) {
      const tweed: Ramp = { light: '#C99B77', base: '#94694D', deep: '#6D4838', shade: '#4C302A' };
      a.solid('M32 43C28 22 48 14 64 15C84 16 94 28 90 42C72 36 50 36 32 43Z', tweed, { shade: 0.06 });
      a.solid('M30 44C44 33 78 33 92 43C94 47 90 49 86 48C70 42 50 42 35 48.500C31 50 28 47 30 44Z', { ...tweed, base: tweed.deep, light: tweed.base }, { shade: 0.1 });
      a.ball(62, 16, 3, 2, tweed, { gloss: false });
      gloss(a, 47, 26);
    },
  },
};
