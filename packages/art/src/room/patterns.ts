/**
 * What is printed on the five wallpapers. The rolls among the rewards show the prints in
 * strong colours, the walls of the room in pale ones, because furniture stands before them.
 * Every motif is flat, as ink on paper is, and drawn around (0, 0).
 */
import { ellipse, roundRect, star, type Art } from '../kit.ts';
import { limb, outline, twin } from '../avatars/shapes.ts';

/** Two tones of one ink. */
export interface Ink {
  base: string;
  shade: string;
}

/** Where a motif is printed. */
export interface Spot {
  x: number;
  y: number;
  s?: number;
  turn?: number;
  flip?: boolean;
}

/** Prints one motif at many places. It is drawn once and then repeated. */
export function scatter(a: Art, spots: Spot[], motif: () => void) {
  const id = a.def(() => '');
  spots.forEach(({ x, y, s = 1, turn = 0, flip = false }, i) => {
    const place = `translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${s === 1 && !flip ? '' : ` scale(${flip ? -s : s} ${s})`}`;
    if (i > 0) {
      a.raw(`<use href="#${id}" transform="${place}"/>`);
      return;
    }
    a.raw(`<g transform="${place}"><g id="${id}">`);
    motif();
    a.raw('</g></g>');
  });
}

/* ---------- sky ---------- */

const CLOUD = 'M-66 0C-104 0 -106 -48 -70 -50C-70 -92 -14 -104 4 -74C24 -94 66 -82 64 -48C102 -48 104 0 66 0Z';
/** 190 wide, stands on y 0. */
export function cloud(a: Art, { base, shade }: Ink) {
  a.flat(CLOUD, shade);
  a.group('translate(-4 -7) scale(.94 .9)', () => a.flat(CLOUD, base));
}

/** A Zero with eight little Ones around it. */
export function sun(a: Art, { base, shade }: Ink) {
  a.flat([0, 45, 90, 135, 180, 225, 270, 315].map((turn) => limb([[ray(turn, 46)[0], ray(turn, 46)[1], 5], [ray(turn, 60)[0], ray(turn, 60)[1], 5]])).join(''), base);
  a.dot(0, 0, 34, 34, shade);
  a.dot(-2, -3, 31, 30, base);
}
const ray = (degrees: number, r: number): [number, number] => [Math.round(Math.cos((degrees * Math.PI) / 180) * r), Math.round(Math.sin((degrees * Math.PI) / 180) * r)];

export const bird = (a: Art, color: string) => a.line('M-22 2C-18 -10 -6 -10 0 2C6 -10 18 -10 22 2', color, 6);

/* ---------- night ---------- */

export const starlet = (a: Art, color: string, r = 20) => a.flat(star(0, 0, r, r * 0.54, 5, -90, 0.42), color);
export const sparkle = (a: Art, color: string, r = 14) => a.flat(star(0, 0, r, r * 0.3, 4, -90, 0.25), color);
export const moon = (a: Art, { base, shade }: Ink) => {
  a.flat('M14 -38A40 40 0 1 0 38 20A34 34 0 0 1 14 -38Z', base);
  a.dot(-18, -6, 6, 6, shade);
  a.dot(-6, 20, 4.5, 4.5, shade);
};
/** A planet with a ring, the biggest Zero of all. */
export function planet(a: Art, { base, shade }: Ink, ring: string) {
  a.group('rotate(-18)', () => {
    a.line('M-46 0A46 13 0 0 1 46 0', ring, 7);
    a.dot(0, 0, 27, 27, shade);
    a.dot(-3, -3, 24, 24, base);
    a.line('M-46 0A46 13 0 0 0 46 0', ring, 7);
  });
}

/* ---------- forest: everything stands on y 0 ---------- */

/** A Zero on a One. */
export function tree(a: Art, { base, shade }: Ink, trunk: string) {
  a.flat(roundRect(-8, -70, 16, 72, 6), trunk);
  a.line('M0 -44L18 -64', trunk, 7);
  a.dot(0, -108, 52, 54, shade);
  a.dot(-5, -113, 46, 47, base);
}
const PINE = twin([[0, -168, 0.25], [16, -138], [34, -112, 0.3], [20, -106, 0], [34, -80], [50, -62, 0.3], [30, -56, 0], [44, -36], [62, -16, 0.3], [30, -10], [0, -8]]);
export function pine(a: Art, { base, shade }: Ink, trunk: string) {
  a.flat(roundRect(-8, -30, 16, 32, 5), trunk);
  a.flat(PINE, shade);
  a.group('translate(-4 -5) scale(.9 .93)', () => a.flat(PINE, base));
}
export function mushroom(a: Art, cap: Ink, stem: string, dots: string) {
  a.flat('M-9 0C-11 -14 -9 -26 -7 -32H7C9 -26 11 -14 9 0Z', stem);
  a.flat('M-30 -28C-32 -62 32 -62 30 -28C20 -22 -20 -22 -30 -28Z', cap.shade);
  a.flat('M-29 -30C-29 -60 26 -61 27 -33C18 -27 -20 -26 -29 -30Z', cap.base);
  a.flat(ellipse(-11, -41, 5, 4) + ellipse(8, -46, 4.5, 3.6) + ellipse(16, -35, 3.5, 2.8), dots);
}
/** A leaf that points up to the right. */
export const leaf = (a: Art, { base, shade }: Ink) => {
  a.flat('M-16 14C-20 -10 0 -24 22 -22C24 0 8 20 -16 14Z', base);
  a.line('M-22 20L8 -10', shade, 3.5);
};

/* ---------- sea ---------- */

/** The upper edge of a band of waves from x 0 to `width`, closed far below. */
export function waves(width: number, y: number, length: number, height: number, shift = 0): string {
  const half = length / 2;
  let d = `M${-shift} ${y}q${half / 2} ${-height} ${half} 0`;
  for (let x = half - shift; x < width; x += half) d += `t${half} 0`;
  return d;
}
const FISH = 'M-46 2C-34 -28 10 -32 32 -6C40 -18 54 -26 62 -24C58 -8 58 10 64 24C54 26 40 18 32 8C12 32 -32 30 -46 2Z';
export function fish(a: Art, { base, shade }: Ink, eye: string) {
  a.flat(FISH, base);
  a.flat('M-4 -25C6 -40 22 -38 24 -26C18 -20 8 -21 -4 -25Z', shade);
  a.line('M4 -14C10 -4 10 8 4 18M18 -8C22 0 22 6 18 12', shade, 5);
  a.dot(-24, -5, 5, 6, eye);
}
export const bubble = (a: Art, color: string, r = 9) => a.raw(`<circle r="${r}" fill="none" stroke="${color}" stroke-width="${r * 0.42}"/>`);
export function shell(a: Art, { base, shade }: Ink) {
  a.flat('M-15 16H15L11 28H-11Z', shade);
  a.flat('M-7 22C-24 14 -36 2 -36 -8A9 9 0 0 1 -25 -20A10 10 0 0 1 -9 -28A10 10 0 0 1 9 -28A10 10 0 0 1 25 -20A9 9 0 0 1 36 -8C36 2 24 14 7 22Z', base);
  a.line('M-5 16L-22 -9M-2 16L-8 -18M2 16L8 -18M5 16L22 -9', shade, 3.5);
}

/* ---------- sweets ---------- */

/** A Zero on a One again. */
export function lolly(a: Art, { base, shade }: Ink, stick: string) {
  a.flat(roundRect(-4.5, 20, 9, 76, 4.5), stick);
  a.dot(0, 0, 34, 34, shade);
  a.dot(-2, -2, 32, 32, base);
  a.line('M2 2C-6 2 -8 -8 0 -11C12 -15 19 -4 15 7C10 20 -10 21 -18 8C-24 -4 -18 -20 -4 -24', shade, 6);
}
export function sweet(a: Art, { base, shade }: Ink) {
  const wrap = outline([[20, 0, 0.3], [44, -20, 0.4], [40, 0], [44, 20, 0.4]]);
  a.flat(wrap, shade);
  a.group('scale(-1 1)', () => a.flat(wrap, shade));
  a.dot(0, 0, 25, 23, base);
  a.line('M-8 -20C-2 -8 -2 8 -8 20M8 -20C14 -8 14 8 8 20', shade, 5);
}
