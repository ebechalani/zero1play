// Animals and flowers that ride on the wagons.
import { ellipse, INK, star, type Art } from '@zero1/art/kit.ts';

const CARGO = {
  giraffe(a: Art) {
    a.solid('M50 66Q52 40 48 26H70Q70 44 74 66Z', 'yellow', {
      shade: 0.1,
      inside: () => {
        for (const [x, y, r] of [[55, 38, 4], [65, 44, 4.6], [57, 53, 4.4], [68, 57, 4]] as const) a.dot(x, y, r, r * 1.15, '#A8693F');
      },
    });
    a.line('M50 13V4M62 12V3', '#C98A4B', 4).ball(50, 4.6, 3.4, 3.4, 'bark', { gloss: false }).ball(62, 3.8, 3.4, 3.4, 'bark', { gloss: false });
    a.ball(74, 18, 8, 4, 'yellow', { rotate: -22, gloss: false });
    a.ball(56, 22, 17, 13.5, 'yellow').ball(46, 29, 12, 8.6, 'cream', { gloss: false });
    a.dot(42, 28, 1.4, 1.8, '#A8693F').dot(49, 28, 1.4, 1.8, '#A8693F').eyes(55, 18, 13, 2.7).smile(46, 32.4, 7);
  },
  elephant(a: Art) {
    for (const [x, tilt] of [[31, -8], [89, 8]] as const) a.ball(x, 34, 19, 22, 'metal', { rotate: tilt, gloss: false }).ball(x, 35, 12, 15, 'pink', { rotate: tilt, gloss: false, shade: 0 });
    a.ball(60, 34, 25, 25, 'metal', { shade: 0.09 }).eyes(60, 30, 25, 3.8).cheeks(60, 40, 38, 4.6);
  },
  /** Hangs over the edge of the wagon, so it is drawn after it. */
  trunk(a: Art) {
    a.tube('M60 40Q60 58 60 62Q60 72 50 71', 12, 'metal', { gloss: false }).line('M55.5 50H64.5M55.5 57H64.5', '#8593C4', 2);
  },
  /** Flowers stand around the middle of the drawing. */
  tulip(a: Art) {
    a.solid('M-11 -9Q-6 -6 -4.4 -12Q0 -17 4.4 -12Q6 -6 11 -9Q15 10 0 13Q-15 10 -11 -9Z', 'red', { shade: 0.09 }).line('M0 -11Q-5 0 0 10', '#C62C4B', 2, 0.6).shine(-6, -1, 1.8, 4, 12, 0.6);
  },
  sunflower(a: Art) {
    a.solid(star(0, 0, 17, 10.5, 11), 'yellow', { shade: 0.06 }).ball(0, 0, 8, 8, 'bark', { gloss: false }).dot(-2.6, -2.8, 1.4, 1.4, '#D9A06E').dot(2, -1, 1.4, 1.4, '#D9A06E').dot(-1, 2.6, 1.4, 1.4, '#D9A06E');
  },
  fish(a: Art) {
    a.solid('M74 54L93 42Q89 54 93 67Z', 'orange', { shade: 0.08 }).ball(57, 54, 23, 15.5, 'orange');
    a.clip(ellipse(57, 54, 23, 15.5), () => a.line('M61 36Q55 54 61 72M71 38Q65 54 71 70', '#FFFFFF', 5, 0.9)).dot(44, 51, 3, 3.8, INK).dot(43, 49.4, 1.1, 1.3, '#FFFFFF').smile(38.6, 57.6, 7);
    for (const [x, y, r] of [[28, 45, 2.6], [32, 37, 1.9]] as const) a.dot(x, y, r, r, '#FFFFFF', 0.85);
  },
  octopus(a: Art) {
    a.tube('M44 58Q36 64 32 74M53 62Q50 70 46 77M67 62Q70 70 74 77M76 58Q84 64 88 74', 8, 'purple', { gloss: false });
    a.ball(60, 49, 21, 18, 'purple').eyes(60, 49, 16, 3.6).cheeks(60, 57, 29, 4).smile(60, 55.6, 8);
  },
} satisfies Record<string, (a: Art) => void>;

export type CargoName = keyof typeof CARGO;
export const cargo = (a: Art, name: CargoName) => CARGO[name](a);
