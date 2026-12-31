// The chess set: soft toys made of rounds and capsules. Light pieces carry a 0 on their foot and dark
// ones a 1, so nobody has to tell the colours apart. Each fills a square of 120.
import { Art, blob, draw, ellipse, INK, polygon, roundRect, type Paint } from '@zero1/art';
import type { Side } from '../kit/match/rules.ts';
import { KINDS, letterOf, type Kind } from './board.ts';

type Ramp = Exclude<Paint, string>;
/** The vinyl, the ornaments, the eyes and the sign. */
interface Look {
  body: Ramp;
  trim: Ramp;
  eye: string;
}
const LOOKS: Record<Side, Look> = {
  0: { body: { light: '#FFFFFF', base: '#FFF1D6', deep: '#F1C889', shade: '#B98346' }, trim: { light: '#FFE08A', base: '#FBBF24', deep: '#F08C1A', shade: '#C9620F' }, eye: INK },
  1: { body: { light: '#8C7DEB', base: '#4A3AAE', deep: '#31247F', shade: '#1E1657' }, trim: { light: '#A5F3E6', base: '#2DD4BF', deep: '#0E9F90', shade: '#0B6470' }, eye: '#FFFFFF' },
};

const MIDDLE = 60;
/** A body that is wide at the foot and narrow at the neck. */
const bell = (top: number, neck: number, foot = 27) =>
  `M${MIDDLE - foot} 96C${MIDDLE - foot + 3} 82 ${MIDDLE - neck} 78 ${MIDDLE - neck} ${top}L${MIDDLE + neck} ${top}C${MIDDLE + neck} 78 ${MIDDLE + foot - 3} 82 ${MIDDLE + foot} 96Z`;

function foot(a: Art, side: Side, { body, trim }: Look) {
  a.solid(roundRect(20, 87, 80, 27, 13), body, { shade: 0.13 });
  a.shine(33, 93.5, 7, 2, 0, side === 0 ? 0.9 : 0.5);
  if (side === 0) a.ring(MIDDLE, 100.5, 9, 9, 5, { light: '#93B8FF', base: '#2563EB', deep: '#1B46B8', shade: '#1E2F86' });
  else a.pill(MIDDLE - 3.6, 91.5, 7.2, 18, { light: '#FFE9A8', base: '#FBBF24', deep: '#F08C1A', shade: trim.shade }, { shade: 0.1, gloss: false });
}
const eyes = (a: Art, { eye }: Look, y: number, gap: number, r: number) => {
  for (const x of [MIDDLE - gap / 2 - 2, MIDDLE + gap / 2 - 2]) a.dot(x, y, r, r * 1.3, eye);
};
const collar = (a: Art, { trim }: Look, y: number, half: number) => a.pill(MIDDLE - half, y, half * 2, 9, trim, { shade: 0.12 });

const DRAWINGS: Record<Kind, (a: Art, look: Look) => void> = {
  pawn(a, look) {
    a.solid(bell(58, 11), look.body);
    a.ball(MIDDLE, 41, 21, 21, look.body);
    collar(a, look, 60, 17);
    eyes(a, look, 42, 15, 3);
  },
  knight(a, look) {
    // The mane lies behind the neck and looks out.
    a.tube('M66 22C84 27 93 46 92 84', 17, look.trim);
    a.solid('M36 96C35 79 52 73 56 61C49 65 43 69 35 69C24 69 18 59 23 50C27 42 37 39 40 30C42 24 46 20 51 18L54 7C62 10 66 15 68 21C84 30 89 50 85 96Z', look.body, { shade: 0.05 });
    a.dot(49, 35, 3.6, 4.7, look.eye);
    a.dot(29.5, 55, 2.3, 2.9, look.eye, 0.6);
    a.line('M27 63Q33 65 38 61', look.eye, 2.4, 0.45);
  },
  bishop(a, look) {
    a.solid(bell(62, 11), look.body);
    a.solid('M60 15C75 25 83 38 80 50C78 60 70 65 60 65C50 65 42 60 40 50C37 38 45 25 60 15Z', look.body);
    a.shine(50, 34, 4, 8, 28, look.eye === INK ? 0.9 : 0.4);
    a.tube('M71 27L61 42', 7, look.trim, { gloss: false });
    a.ball(MIDDLE, 13, 7, 7, look.trim);
    collar(a, look, 62, 19);
    eyes(a, look, 51, 15, 2.7);
  },
  rook(a, look) {
    a.solid('M34 96C38 86 39 70 39 48H81C81 70 82 86 86 96Z', look.body);
    for (const x of [28, 51, 74]) a.pill(x, 14, 18, 26, look.body, { r: 6, gloss: false });
    a.solid(roundRect(28, 27, 64, 23, 8), look.body, { shade: 0.12 });
    a.shine(39, 32.5, 7, 2, 0, look.eye === INK ? 0.9 : 0.45);
    collar(a, look, 47, 24);
    eyes(a, look, 67, 17, 3);
  },
  queen(a, look) {
    a.solid(bell(62, 12, 28), look.body);
    a.solid(polygon([[28, 24], [44, 38], [MIDDLE, 17], [76, 38], [92, 24], [81, 64], [39, 64]], 0.1), look.trim, { shade: 0.05 });
    for (const [x, y, r] of [[27, 20, 7], [93, 20, 7], [MIDDLE, 13, 8]] as const) a.ball(x, y, r, r, look.body, { shade: 0.1 });
    a.solid(roundRect(36, 47, 48, 21, 10), look.body, { shade: 0.1 });
    eyes(a, look, 57, 17, 2.8);
  },
  king(a, look) {
    a.solid(bell(64, 13, 29), look.body);
    a.pill(55.5, 1, 9, 27, look.trim, { gloss: false, shade: 0.12 });
    a.pill(47, 8, 26, 9, look.trim, { gloss: false, shade: 0.12 });
    a.solid(blob([[60, 25], [80, 22], [92, 36], [84, 56], [60, 62], [36, 56], [28, 36], [40, 22]], 0.9), look.trim, { shade: 0.05 });
    a.flat(ellipse(MIDDLE, 40, 4, 12), look.trim.shade, 0.22);
    a.solid(roundRect(35, 47, 50, 22, 10), look.body, { shade: 0.1 });
    eyes(a, look, 57.5, 17, 2.9);
  },
};

/** Every piece by its letter: capitals are light. */
export const PIECES: Record<string, string> = Object.fromEntries(
  ([0, 1] as const).flatMap((side) =>
    KINDS.map((kind) => [
      letterOf(kind, side),
      draw(
        `chess-${kind}-${side}`,
        (a) => {
          DRAWINGS[kind](a, LOOKS[side]);
          foot(a, side, LOOKS[side]);
        },
        120,
        120,
      ),
    ]),
  ),
);

export const STAR = draw(
  'chess-star',
  (a) => {
    const corners = Array.from({ length: 10 }, (_, i): [number, number] => {
      const [angle, r] = [((i * 36 - 90) * Math.PI) / 180, i % 2 === 0 ? 54 : 30];
      return [60 + Math.cos(angle) * r, 64 + Math.sin(angle) * r];
    });
    a.solid(polygon(corners, 0.32), 'yellow', { shade: 0.06 });
    a.shine(47, 42, 9, 4.5, -38, 0.85);
    a.dot(51, 64, 4, 5.4, INK).dot(69, 64, 4, 5.4, INK);
    a.line('M54 75Q60 80 66 75', INK, 3.4);
  },
  120,
  120,
);
export const ROCK = draw(
  'chess-rock',
  (a) => {
    const stone: Ramp = { light: '#F0F3FC', base: '#B9C4DE', deep: '#8794BC', shade: '#5B6791' };
    a.solid(blob([[14, 82], [22, 48], [48, 26], [80, 30], [103, 56], [107, 86], [88, 104], [36, 105]], 0.8), stone, { shade: 0.08 });
    a.shine(44, 45, 13, 6, -34, 0.75);
    a.dot(78, 68, 9, 7, stone.shade, 0.22, -12).dot(56, 86, 6, 4.4, stone.shade, 0.2, 10);
    a.solid(blob([[18, 104], [21, 92], [31, 88], [42, 93], [46, 104], [32, 109]], 0.8), 'leaf', { shade: 0.1 });
  },
  120,
  120,
);
