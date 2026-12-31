// What lies on the table: crayons, pots of paint, tools and stamps, drawn with the kit of the house.
import { Art, draw, ellipse, polygon, roundRect, star, type Ramp } from '@zero1/art';
import type { ToolId } from './logic.ts';
import { INKS } from './inks.ts';
import type { ColorId } from './palette.ts';
import { HEART, OUTLINES, type ShapeId } from './shapes.ts';

/** Crayons stand upright, with their tip up. */
export const CRAYON = { width: 72, height: 128 };

export const crayonSvg = (color: ColorId): string =>
  draw(`pt-crayon-${color}`, (a) => {
    const ink = INKS[color];
    // On a white crayon, only a coloured wrapper can be seen.
    const wrap: Ramp = color === 'white' ? INKS.sky : { ...ink, base: ink.deep, light: ink.base, deep: ink.shade };
    a.solid(polygon([[27, 6], [45, 6], [57, 46], [15, 46]], 0.22), ink, { shade: 0.12 });
    a.solid(roundRect(9, 38, 54, 104, 11), ink, { shade: 0.13 });
    a.solid(roundRect(9, 60, 54, 82, 2), wrap, { shade: 0.13 });
    a.flat(roundRect(9, 67, 54, 5, 1), ink.light, 0.75);
    // The Zero on its wrapper.
    a.raw(`<circle cx="36" cy="100" r="12" fill="none" stroke="${ink.light}" stroke-width="6" opacity=".9"/>`);
    a.shine(23, 52, 3, 7, 6, 0.8);
    a.shine(18.5, 100, 2.4, 22, 0, 0.42);
  }, CRAYON.width, CRAYON.height);

/** A Zero full of paint, for the smallest hands. */
export const potSvg = (color: ColorId): string =>
  draw(`pt-pot-${color}`, (a) => {
    const ink = INKS[color];
    a.ball(64, 66, 60, 58, 'snow', { gloss: false, shade: 0.1 });
    a.dot(64, 63, 47, 45, ink.shade);
    a.dot(64, 66, 47, 43, ink.deep);
    a.solid(ellipse(63, 68, 44, 39), ink, { shade: 0.06 });
    // The paint is thick: a wave stands on it.
    a.line('M40 78C48 92 74 94 86 78', ink.deep, 5, 0.45);
    a.line('M41 75C49 88 73 90 85 75', ink.light, 4, 0.7);
    a.shine(45, 50, 13, 6.5, -32, 0.85);
    a.shine(63, 41, 4, 3, -20, 0.8);
  }, 128, 128);

/** Something long, lying as a right hand would hold it. Its tip is at the lower left. */
const held = (a: Art, content: (a: Art) => void) => a.group('rotate(38 64 64)', content);
const GOLD: Ramp = { light: '#FFF0B8', base: '#FFD35C', deep: '#E9A02B', shade: '#B86E12' };

const TOOLS: Record<Exclude<ToolId, 'shapes'>, (a: Art, ink: Ramp) => void> = {
  paint: (a, ink) =>
    held(a, () => {
      a.pill(52, -4, 24, 62, 'blue');
      a.solid(roundRect(44, 50, 40, 20, 5), 'metal', { shade: 0.16 });
      a.solid('M42 68H86C92 88 84 106 64 128C44 106 36 88 42 68Z', ink, { shade: 0.1 });
      a.line('M56 78C54 90 56 98 60 106M70 78C71 88 70 96 67 104', ink.deep, 4, 0.5);
      a.shine(51, 84, 4, 11, 8, 0.75);
    }),
  crayon: (a, ink) =>
    held(a, () => {
      a.solid(roundRect(42, -6, 44, 98, 10), ink, { shade: 0.13 });
      a.solid(roundRect(42, 4, 44, 66, 3), { ...ink, base: ink.deep, light: ink.base, deep: ink.shade }, { shade: 0.13 });
      a.solid(polygon([[43, 90], [85, 90], [72, 124], [56, 124]], 0.2), ink, { shade: 0.13 });
      a.flat(roundRect(42, 58, 44, 5, 1), ink.light, 0.8);
      a.shine(51, 34, 2.6, 18, 0, 0.55);
    }),
  spray: (a, ink) => {
    a.group('rotate(9 72 70)', () => {
      a.solid(roundRect(45, 42, 56, 82, 14), ink, { shade: 0.1 });
      a.flat(roundRect(45, 70, 56, 28, 0), '#FFFFFF', 0.92);
      a.raw(`<circle cx="73" cy="84" r="8" fill="none" stroke="${ink.deep}" stroke-width="5.5"/>`);
      a.solid('M50 44C50 32 60 27 73 27C86 27 96 32 96 44Z', 'metal', { shade: 0.14 });
      a.solid(roundRect(60, 10, 26, 19, 7), 'snow', { shade: 0.14 });
      a.shine(55, 58, 3.4, 8, 0, 0.8);
    });
    for (const [x, y, r] of [[43, 18, 6], [30, 9, 4.5], [27, 25, 6.5], [14, 15, 4], [12, 33, 5], [36, 36, 3.6], [21, 44, 3.4], [8, 50, 2.6]]) a.ball(x, y, r, r, ink, { gloss: r > 5 });
  },
  rainbow: (a) =>
    held(a, () => {
      a.pill(52, -4, 24, 56, 'purple');
      a.solid(roundRect(34, 46, 60, 20, 6), GOLD, { shade: 0.16 });
      const bands = [INKS.red, INKS.orange, INKS.yellow, INKS.green, INKS.sky, INKS.purple];
      a.clip('M34 64H94C99 84 92 104 64 122C36 104 29 84 34 64Z', () => {
        bands.forEach((ink, i) => a.flat(roundRect(30 + i * 11.4, 60, 12, 70, 0), ink.base));
        a.flat('M34 64H94V71H34Z', '#1E2A5A', 0.14);
      });
      a.shine(43, 82, 4, 10, 6, 0.7);
    }),
  fill: (a, ink) => {
    a.solid('M22 78C10 92 10 112 22 116C36 118 38 104 32 92C30 86 26 82 22 78Z', ink, { shade: 0.1 });
    a.group('rotate(-24 68 66)', () => {
      a.raw(`<path d="M34 40C34 -8 104 -8 104 40" fill="none" stroke="#8593C4" stroke-width="7" stroke-linecap="round"/>`);
      a.solid('M28 42H110L100 106C99 113 94 116 88 116H50C44 116 39 113 38 106Z', 'metal', { shade: 0.1 });
      a.dot(69, 42, 41, 15, '#8593C4');
      a.solid(ellipse(69, 44, 35, 11), ink, { shade: 0.05 });
      a.shine(46, 78, 4, 17, -8, 0.8);
    });
    a.solid('M14 62C20 50 34 50 40 60C36 78 34 92 24 98C12 92 12 76 14 62Z', ink, { shade: 0.08 });
    a.shine(21, 68, 3, 8, 6, 0.75);
  },
  stamps: (a, ink) => {
    a.ball(64, 26, 24, 23, 'wood');
    a.solid('M52 42H76C74 56 78 66 88 74H40C50 66 54 56 52 42Z', 'wood', { shade: 0.1 });
    a.solid(roundRect(22, 72, 84, 28, 11), 'wood', { shade: 0.12 });
    a.solid(roundRect(28, 98, 72, 15, 6), ink, { shade: 0.16 });
    a.dot(64, 119, 42, 5, ink.base, 0.35);
    a.shine(36, 80, 9, 3, 0, 0.6);
  },
  eraser: (a) =>
    held(a, () => {
      a.solid(roundRect(36, 6, 56, 112, 16), 'pink', { shade: 0.1 });
      a.solid(roundRect(34, 4, 60, 60, 12), 'blue', { shade: 0.1 });
      a.flat(roundRect(34, 46, 60, 7, 1), '#FFFFFF', 0.85);
      a.shine(47, 24, 4, 11, 0, 0.7);
      a.shine(46, 84, 3.4, 10, 0, 0.7);
    }),
};

const colorful = new Set<ToolId>(['paint', 'crayon', 'spray', 'fill', 'stamps', 'shapes']);

/** A tool. It carries the colour that is chosen, so everybody sees what comes out of it. */
export const toolSvg = (tool: ToolId, color: ColorId, shape: ShapeId): string =>
  draw(`pt-${tool}-${colorful.has(tool) ? color : ''}-${tool === 'shapes' ? shape : ''}`, (a) => {
    const ink = INKS[color];
    if (tool !== 'shapes') return TOOLS[tool](a, ink);
    a.group('translate(64 64) scale(.53)', () => {
      a.solid(OUTLINES[shape], ink, { shade: 0.06 });
      if (shape !== 'triangle' && shape !== 'star') a.shine(-42, -52, 20, 10, -34, 0.75);
    });
  }, 128, 128);

/* ---------- Stamps that belong to the game ---------- */

const flower = (a: Art) => {
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    a.ball(128 + Math.cos(angle) * 66, 128 + Math.sin(angle) * 66, 46, 46, 'pink', { gloss: false });
  }
  a.ball(128, 128, 44, 44, 'yellow');
};
const sun = (a: Art) => {
  a.solid(star(128, 128, 122, 84, 12, -90, 0.3), 'orange');
  a.ball(128, 128, 78, 78, 'yellow');
  a.eyes(128, 122, 56, 9).cheeks(128, 142, 84, 11).smile(128, 140, 34);
};
const balloon = (a: Art) => {
  a.line('M128 186C116 206 144 222 128 250', '#8593C4', 5);
  a.solid(polygon([[128, 176], [144, 196], [112, 196]], 0.2), 'coral');
  a.ball(128, 98, 78, 90, 'coral');
};

export const STAMPS = {
  star: (a: Art) => a.solid(star(128, 138, 126, 64, 5, -90, 0.26), 'yellow').eyes(128, 134, 52, 9).cheeks(128, 154, 80, 11).smile(128, 152, 30),
  heart: (a: Art) => a.group('translate(128 130) scale(1.14)', () => a.solid(HEART, 'red').shine(-52, -56, 20, 10, -36, 0.8)),
  flower,
  sun,
  balloon,
} as const;
export type StampId = keyof typeof STAMPS;

export const stampSvg = (id: StampId): string => draw(`pt-stamp-${id}`, STAMPS[id], 256, 256);
