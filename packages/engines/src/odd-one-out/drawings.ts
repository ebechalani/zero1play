// Our own figures: little vinyl creatures. Every drawing is made once and kept, for the stage, paper and signs.
import { Art, blob, draw, ellipse, INK, polygon, RAMPS, roundRect, star, type RampName } from '@zero1/art/kit.ts';
import { cubesOf, type Color, type Figure, type Shape, type Turn } from './figures.ts';

const PAINTS: Record<Color, RampName> = { blue: 'blue', yellow: 'yellow', red: 'red', green: 'leaf', purple: 'purple', orange: 'orange', pink: 'pink' };
export const paintOf = (color: Color) => RAMPS[PAINTS[color]];
/** The same colour one step darker, for feet, fins and lower wings. */
const darker = (color: Color) => {
  const { base, deep, shade } = paintOf(color);
  return { light: base, base: deep, deep: shade, shade };
};

const around = (corners: readonly [number, number][], x: number, y: number, r: number, round: number) => polygon(corners.map(([dx, dy]): [number, number] => [x + dx * r, y + dy * r]), round);

/** A shape around a middle. All of them look equally big. */
export function outline(shape: Shape, x: number, y: number, r: number): string {
  switch (shape) {
    case 'circle': return ellipse(x, y, r, r);
    case 'square': return roundRect(x - r * 0.92, y - r * 0.92, r * 1.84, r * 1.84, r * 0.34);
    case 'triangle': return around([[0, -1.2], [1.24, 0.98], [-1.24, 0.98]], x, y, r, 0.16);
    case 'star': return star(x, y + r * 0.06, r * 1.26, r * 0.74, 5, -90, 0.42);
    case 'pentagon': return around([[0, -1.1], [1.08, -0.31], [0.67, 0.97], [-0.67, 0.97], [-1.08, -0.31]], x, y, r, 0.18);
    case 'hexagon': return around([[1.14, 0], [0.57, 0.98], [-0.57, 0.98], [-1.14, 0], [-0.57, -0.98], [0.57, -0.98]], x, y, r, 0.16);
    case 'heart': {
      const at = (dx: number, dy: number) => `${(x + dx * r).toFixed(1)} ${(y + dy * r).toFixed(1)}`;
      return `M${at(0, -0.52)}C${at(0.22, -1.08)} ${at(1.16, -1.16)} ${at(1.16, -0.28)}C${at(1.16, 0.36)} ${at(0.42, 0.78)} ${at(0.12, 1.06)}Q${at(0, 1.16)} ${at(-0.12, 1.06)}C${at(-0.42, 0.78)} ${at(-1.16, 0.36)} ${at(-1.16, -0.28)}C${at(-1.16, -1.16)} ${at(-0.22, -1.08)} ${at(0, -0.52)}Z`;
    }
  }
}

/** Where the face, the belly and the feet are, as shares of the size: a triangle is narrow above, a heart is narrow below. */
const BUILD: Record<Shape, { face: number; belly: number; feet: number }> = {
  circle: { face: -0.3, belly: 0.36, feet: 0.3 }, square: { face: -0.36, belly: 0.34, feet: 0.42 }, triangle: { face: -0.08, belly: 0.55, feet: 0.6 }, star: { face: -0.18, belly: 0.4, feet: 0.52 },
  heart: { face: -0.34, belly: 0.26, feet: 0.2 }, pentagon: { face: -0.28, belly: 0.36, feet: 0.4 }, hexagon: { face: -0.34, belly: 0.32, feet: 0.36 },
};

/** Dots in one or two rows. The same number always lies the same way. */
const ROWS: number[][] = [[], [1], [2], [3], [2, 2], [3, 2], [3, 3], [4, 3]];
function dots(a: Art, count: number, x: number, y: number, size: number) {
  const rows = ROWS[count];
  rows.forEach((inRow, row) => {
    for (let i = 0; i < inRow; i++) bead(a, x + (i - (inRow - 1) / 2) * size * 2.55, y + (row - (rows.length - 1) / 2) * size * 2.45, size);
  });
}
/** A white bead. */
function bead(a: Art, x: number, y: number, r: number) {
  a.dot(x + r * 0.08, y + r * 0.16, r * 1.08, r * 1.08, INK, 0.28);
  a.dot(x, y, r, r, '#FFFFFF');
  a.dot(x + r * 0.16, y + r * 0.2, r * 0.7, r * 0.68, '#E4EAFB');
  a.dot(x - r * 0.12, y - r * 0.14, r * 0.62, r * 0.6, '#FFFFFF');
}

function stripes(a: Art, x: number, y: number, r: number, light: string) {
  for (let i = -3; i <= 3; i++) a.line(`M${x + (i * 0.62 - 0.7) * r} ${y + r * 1.5}L${x + (i * 0.62 + 0.7) * r} ${y - r * 1.5}`, light, r * 0.2, 0.85);
}

function toy(a: Art, { shape, color, isSmall, isStriped, dots: count, inner }: Extract<Figure, { kind: 'toy' }>) {
  const [x, y, r] = [256, 250, 178];
  const paint = paintOf(color);
  const { face, belly, feet } = BUILD[shape];
  a.group(isSmall ? 'translate(97 97) scale(0.62)' : '', () => {
    for (const side of [-1, 1]) a.pill(x + side * r * feet - 38, y + r * 0.86, 76, 66, darker(color), { gloss: false });
    a.solid(outline(shape, x, y, r), paint, { inside: isStriped ? () => stripes(a, x, y, r, paint.light) : undefined });
    if (shape === 'triangle') a.shine(x - r * 0.42, y - r * 0.3, 17, 36, 30);
    else if (shape === 'star') a.shine(x - r * 0.1, y - r * 0.82, 12, 24, 24);
    else a.shine(x - r * (shape === 'heart' ? 0.74 : 0.52), y - r * (shape === 'heart' ? 0.62 : 0.66), 34, 17, -34, 0.75);
    const isBare = count === 0 && !inner;
    const [eye, eyeY] = [isBare ? 21 : 18, y + r * (face + (isBare ? 0.18 : 0))];
    a.eyes(x, eyeY, eye * 4.2, eye);
    a.cheeks(x, eyeY + eye * 1.7, eye * 7.2, eye * 0.85, 0.4);
    a.smile(x, eyeY + eye * 1.5, eye * 1.9);
    if (count > 0) dots(a, count, x, y + r * belly, count > 4 ? (shape === 'star' || shape === 'heart' ? 16.5 : 18.5) : shape === 'star' ? 21 : 24);
    if (inner) {
      a.flat(outline(inner, x, y + r * belly + 5, 47), paint.shade, 0.55);
      a.solid(outline(inner, x, y + r * belly, 47), 'cream');
    }
  });
}

/** Turns a point of a fish that looks to the right. The light stays where it is. */
const POINT: Record<Turn, (u: number, v: number) => [number, number]> = { right: (u, v) => [u, v], left: (u, v) => [-u, v], down: (u, v) => [v, u], up: (u, v) => [v, -u] };

function fish(a: Art, { color, turn, isSmall, isStriped }: Extract<Figure, { kind: 'fish' }>) {
  const paint = paintOf(color);
  const at = (u: number, v: number): [number, number] => {
    const [x, y] = POINT[turn](u, v);
    return [x + 256, y + 256];
  };
  const curve = (from: [number, number], over: [number, number], to: [number, number]) => `M${at(...from).join(' ')}Q${at(...over).join(' ')} ${at(...to).join(' ')}`;
  a.group(isSmall ? 'translate(97 97) scale(0.62)' : '', () => {
    a.solid(blob([at(-96, 0), at(-168, -92), at(-206, -96), at(-186, 0), at(-206, 96), at(-168, 92)], 0.9), darker(color));
    a.solid(blob([at(-40, -96), at(-10, -162), at(34, -158), at(66, -92)], 0.9), darker(color));
    const [x, y] = at(36, 0);
    const [rx, ry] = turn === 'left' || turn === 'right' ? [168, 128] : [128, 168];
    a.solid(ellipse(x, y, rx, ry), paint, { inside: () => isStriped && [-74, -18].forEach((u) => a.line(curve([u, -150], [u + 44, 0], [u, 150]), paint.light, 27, 0.9)) });
    a.shine(x - rx * 0.42, y - ry * 0.56, 34, 17, -32, 0.75);
    a.solid(blob([at(-26, 26), at(-76, 62), at(-62, 88), at(-6, 62)], 0.9), darker(color));
    const [ex, ey] = at(124, -32);
    a.dot(ex, ey, 21, 26, INK);
    a.dot(ex - 6, ey - 10, 7.5, 9, '#FFFFFF');
    a.line(curve([188, 22], [164, 46], [138, 40]), INK, 9);
    a.dot(...at(104, 26), 20, 15, '#FF6B6B', 0.4);
  });
}

function butterfly(a: Art, { color, left, right }: Extract<Figure, { kind: 'butterfly' }>) {
  for (const side of [-1, 1]) {
    a.ball(256 + side * 98, 356, 92, 86, darker(color), { gloss: false, rotate: side * 24 });
    a.ball(256 + side * 128, 200, 122, 116, paintOf(color), { rotate: side * -16, gloss: side < 0 });
    const [upper, lower] = side < 0 ? left : right;
    spots(a, upper, 256 + side * 138, 204, 25, side);
    spots(a, lower, 256 + side * 108, 360, 20, side);
    a.line(`M${256 + side * 10} 130Q${256 + side * 22} 84 ${256 + side * 54} 70`, INK, 10);
    a.dot(256 + side * 56, 68, 13, 13, INK);
  }
  a.pill(222, 168, 68, 270, { light: '#8A97D8', base: '#4A5AA8', deep: INK, shade: INK }, { gloss: false });
  a.ball(256, 158, 60, 58, 'cream');
  a.eyes(256, 156, 48, 11);
  a.cheeks(256, 176, 76, 10, 0.5);
  a.smile(256, 174, 22);
}
/** One, two in a row, or three in a triangle. Left and right are mirror images. */
const SPOTS: [number, number][][] = [[], [[0, 0]], [[-1.25, 0.5], [1.25, -0.5]], [[-1.2, 0.9], [1.25, 0.75], [0, -1.15]]];
function spots(a: Art, count: number, x: number, y: number, r: number, side: number) {
  for (const [dx, dy] of SPOTS[count]) bead(a, x + side * dx * r, y + dy * r, r);
}

function blocks(a: Art, figure: Extract<Figure, { kind: 'blocks' }>) {
  const cubes = cubesOf(figure);
  const [width, height] = [0, 1].map((axis) => Math.max(...cubes.map((cube) => cube[axis])) + 1);
  const size = 142;
  const paint = paintOf(figure.color);
  const place = (x: number, y: number): [number, number] => [256 + (x - width / 2) * size, 256 + (y - height / 2) * size];
  // They hold together with short Ones.
  for (const [x, y] of cubes) {
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      if (!cubes.some(([ox, oy]) => ox === x + dx && oy === y + dy)) continue;
      const [px, py] = place(x + 0.5, y + 0.5);
      a.flat(roundRect(px + dx * 30 - (dy ? 34 : 0), py + dy * 30 - (dx ? 34 : 0), dx ? 82 : 68, dy ? 82 : 68, 14), paint.shade);
    }
  }
  for (const cube of cubes) {
    const [x, y] = place(...cube);
    a.solid(roundRect(x + 5, y + 5, size - 10, size - 10, 38), paint, { shade: 0.1 });
    a.shine(x + 44, y + 36, 20, 10, -28, 0.8);
  }
}

function beetle(a: Art, { color, left, right }: Extract<Figure, { kind: 'beetle' }>) {
  for (const side of [-1, 1]) {
    for (const [y, tilt] of [[200, -24], [288, 0], [372, 24]]) a.line(`M${256 + side * 150} ${y}L${256 + side * 218} ${y + tilt}`, INK, 20);
    a.line(`M${256 + side * 30} 80Q${256 + side * 42} 40 ${256 + side * 74} 32`, INK, 11);
    a.dot(256 + side * 78, 32, 14, 14, INK);
  }
  a.ball(256, 128, 98, 82, { light: '#8A97D8', base: '#3B4A94', deep: INK, shade: INK }, { gloss: false });
  a.solid(ellipse(256, 296, 188, 186), paintOf(color));
  a.line('M256 122V478', INK, 11);
  a.shine(130, 178, 26, 12, -42, 0.75);
  for (const side of [-1, 1]) {
    a.dot(256 + side * 40, 98, 21, 23, '#FFFFFF');
    a.dot(256 + side * 38, 101, 12, 15, INK);
    a.dot(256 + side * 38 - 4, 95, 4.5, 5, '#FFFFFF');
    wingDots(a, side < 0 ? left : right, 256 + side * 92, 300);
  }
}
/** Black dots in pairs, and a last one alone. */
function wingDots(a: Art, count: number, x: number, y: number) {
  const rows = Math.ceil(count / 2);
  const step = rows > 4 ? 52 : 62;
  for (let i = 0; i < count; i++) {
    const isAlone = i === count - 1 && count % 2 === 1;
    a.dot(x + (isAlone ? 0 : i % 2 === 0 ? -33 : 33), y + (Math.floor(i / 2) - (rows - 1) / 2) * step, 21, 21, INK);
  }
}

function drawInto(a: Art, figure: Figure) {
  switch (figure.kind) {
    case 'toy': return toy(a, figure);
    case 'fish': return fish(a, figure);
    case 'butterfly': return butterfly(a, figure);
    case 'blocks': return blocks(a, figure);
    case 'beetle': return beetle(a, figure);
  }
}

const drawn = new Map<string, string>();
export function drawFigure(figure: Figure): string {
  const key = JSON.stringify(figure);
  const svg = drawn.get(key) ?? draw(`odd-figure-${drawn.size}`, (a) => drawInto(a, figure));
  drawn.set(key, svg);
  return svg;
}
