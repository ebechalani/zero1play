// The pegs: round vinyl toys, each with a colour and a sign of its own.
import { draw, Drawing, star, type Art, type RampName } from '@zero1/art';
import type { Mark } from './lock.ts';
import { S } from './strings.ts';

interface Look {
  name: (typeof S)[keyof typeof S];
  paint: RampName;
  /** Drawn in white, in a box of 100. */
  sign: string;
  /** Behind the sign, a little lower. */
  shade: string;
}
const petals = Array.from({ length: 5 }, (_, i) => {
  const angle = ((i * 72 - 90) * Math.PI) / 180;
  const [x, y] = [50 + Math.cos(angle) * 14.5, 50 + Math.sin(angle) * 14.5];
  return `M${(x - 10.5).toFixed(1)} ${y.toFixed(1)}a10.5 10.5 0 1 0 21 0a10.5 10.5 0 1 0 -21 0Z`;
}).join('');

export const PEGS: readonly Look[] = [
  { name: S.star, paint: 'yellow', sign: star(50, 52, 29, 14.5), shade: '#C9620F' },
  { name: S.heart, paint: 'red', sign: 'M50 75C34 63 23 53 23 41C23 31 30 26 37 26C43 26 48 29.500 50 35C52 29.500 57 26 63 26C70 26 77 31 77 41C77 53 66 63 50 75Z', shade: '#8E1F4C' },
  { name: S.drop, paint: 'blue', sign: 'M50 21C57 33 70 45 70 57.500A20 20 0 0 1 30 57.500C30 45 43 33 50 21Z', shade: '#1E2F86' },
  { name: S.leaf, paint: 'leaf', sign: 'M27 73C22 46 38 26 74 26C76 60 58 78 35 72L46 56L31 68Z', shade: '#1B7256' },
  { name: S.moon, paint: 'purple', sign: 'M59 23A28 28 0 1 0 76 61A24 24 0 0 1 59 23Z', shade: '#47249E' },
  { name: S.bolt, paint: 'orange', sign: 'M56 19L29 55H46L41 81L71 43H53Z', shade: '#B0441A' },
  { name: S.ring, paint: 'turquoise', sign: 'M50 24A26 26 0 1 0 50 76A26 26 0 1 0 50 24ZM50 38A12 12 0 1 1 50 62A12 12 0 1 1 50 38Z', shade: '#0B6470' },
  { name: S.flower, paint: 'pink', sign: `${petals}M43 50a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z`, shade: '#A93A7C' },
];

/** One peg, seen from above: a thick rim, and the sign raised in the middle. */
export function peg(a: Art, sign: number) {
  const { paint, sign: path, shade } = PEGS[sign]!;
  a.ball(50, 50, 48, 48, paint, { gloss: false, shade: 0.08 });
  a.raw(`<circle cx="50" cy="50" r="40" fill="none" stroke="${shade}" stroke-opacity=".28" stroke-width="2.500"/>`);
  a.raw(`<circle cx="50.8" cy="51.200" r="40" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.600"/>`);
  a.raw(`<path d="${path}" transform="translate(1.500 3.500)" fill="${shade}" fill-opacity=".6" fill-rule="evenodd" stroke="${shade}" stroke-opacity=".6" stroke-width="4" stroke-linejoin="round"/>`);
  a.raw(`<path d="${path}" fill="#fff" fill-rule="evenodd" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`);
  a.shine(27, 19, 9, 4.2, -38, 0.75);
}
const DRAWN = PEGS.map((_, sign) => draw(`sc-peg-${sign}`, (a) => peg(a, sign), 100, 100));

export const Peg = ({ sign, className = '' }: { sign: number; className?: string }) => (
  <span className={`sc-peg ${className}`} data-sign={sign}>
    <Drawing svg={DRAWN[sign]!} />
  </span>
);

/** What the lock says: a tick, two arrows for another place, or a dash. Each has its colour and its shape. */
const MARKS: Record<Mark, { d: string }> = {
  here: { d: 'M13 25.500L20.500 33L35.500 16' },
  near: { d: 'M12 18H35M29 11.500L35.500 18L29 24.500M36 31H13M19 24.500L12.500 31L19 37.500' },
  out: { d: 'M15 24H33' },
};
export const MarkSign = ({ mark }: { mark: Mark }) => (
  <svg className="sc-mark" data-mark={mark} viewBox="0 0 48 48" aria-hidden="true">
    <circle className="sc-mark-disc" cx="24" cy="24" r="23" />
    <path d={MARKS[mark].d} />
  </svg>
);
