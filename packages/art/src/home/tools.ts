/** Small tools for the drawings of the home screen. They keep the markup short: this is the first picture anybody waits for. */
import { ellipse, mix, type Art, type Paint, type Ramp } from '../kit.ts';
import { rampFor, TILT } from '../islands/diorama.ts';

export type Point = [x: number, y: number];

/** A piece of a place. Pieces lie on top of each other in their order, and those with a name can move on their own. */
interface Piece {
  /** Where it is on the canvas of the place. */
  box: [x: number, y: number, w: number, h: number];
  /** What `home.css` calls it. A piece without a name never moves. */
  name?: string;
  /** The point that stays still while it moves. Default: the middle of the box. */
  pivot?: Point;
  /** Drawn in the units of the place. */
  draw(a: Art): void;
}

export interface PlaceDrawing {
  width: number;
  height: number;
  pieces: Piece[];
}

const f = (value: number) => String(Math.round(value * 10) / 10);

/** Whole numbers are precise enough for big shapes. */
export const neat = (d: string) => d.replace(/-?\d+\.\d+/g, (value) => String(Math.round(Number(value))));

export const WALL: Ramp = { light: '#FFFFFF', base: '#FFF1D8', deep: '#F6D2A0', shade: '#D9A673' };
export const TIMBER: Ramp = { light: '#FFDDAE', base: '#E3A566', deep: '#BA7646', shade: '#84502F' };
export const GOLD: Ramp = { light: '#FFEBA6', base: '#FBBF24', deep: '#EE8E1C', shade: '#C9620F' };

/** A small round thing with volume, for berries, knobs and dots. A third of the markup of `Art.ball`. */
export function bead(a: Art, x: number, y: number, r: number, paint: Paint, ry = r): void {
  const p = rampFor(paint);
  a.dot(x, y, r, ry, p.deep);
  a.dot(x - r * 0.07, y - ry * 0.09, r * 0.88, ry * 0.88, a.volume(p));
}

/** A flat shape with a darker copy below it: cheap thickness for small things. */
export function plate(a: Art, d: string, paint: Paint, drop = 3): void {
  const p = rampFor(paint);
  a.group(`translate(0 ${drop})`, () => a.flat(d, p.deep));
  a.flat(d, a.volume(p));
}

/** A round knoll of grass. Its foot melts into whatever meadow it stands on. */
export function knoll(a: Art, cx: number, cy: number, rx: number, h: number, inside?: () => void): void {
  const ry = rx * TILT;
  a.dot(cx + 10, cy + h * 0.9, rx * 1.02, ry + h * 0.35, a.radial([[0, '#17664F', 0.34], [0.7, '#17664F', 0.2], [1, '#17664F', 0]]));
  const side = `M${f(cx - rx)} ${f(cy)}C${f(cx - rx * 1.02)} ${f(cy + ry * 0.8 + h * 0.7)} ${f(cx - rx * 0.5)} ${f(cy + ry + h)} ${f(cx)} ${f(cy + ry + h)}S${f(cx + rx * 1.02)} ${f(cy + ry * 0.8 + h * 0.7)} ${f(cx + rx)} ${f(cy)}Z`;
  a.flat(side, a.linear([[0, '#6CCB66'], [0.55, '#45B25C'], [1, '#45B25C', 0]]));
  const top = ellipse(cx, cy, rx, ry);
  a.flat(top, a.linear([[0, '#D9F5A4'], [0.5, '#A5E17A'], [1, '#79CF69']], 62));
  a.clip(top, () => {
    inside?.();
    a.line(`M${f(cx - rx + 3)} ${f(cy - 2)}A${f(rx - 3)} ${f(ry - 2)} 0 0 0 ${f(cx + rx * 0.55)} ${f(cy + ry * 0.82)}`, '#F0FBC8', 5, 0.75);
  });
}

/** A soft shadow on the ground, stretched away from the sun. */
export function cast(a: Art, cx: number, cy: number, r: number, opacity = 0.3): void {
  a.dot(cx + r * 0.1, cy + r * 0.04, r, r * TILT, a.radial([[0, '#0B4A3A', opacity], [0.6, '#0B4A3A', opacity * 0.7], [1, '#0B4A3A', 0]]));
}

/** Tufts of grass in one path. Points are `[x, y, size]`. */
export function tufts(a: Art, points: readonly (readonly [number, number, number])[], color: string, opacity = 1): void {
  const d = points.map(([x, y, s]) =>
    `M${f(x - 9 * s)} ${y}c0 ${f(-8 * s)} ${f(-4 * s)} ${f(-14 * s)} ${f(-11 * s)} ${f(-18 * s)}c${f(9 * s)} 0 ${f(16 * s)} ${f(8 * s)} ${f(17 * s)} ${f(18 * s)}Z` +
    `M${f(x - 4 * s)} ${y}c0 ${f(-12 * s)} ${f(s)} ${f(-21 * s)} ${f(5 * s)} ${f(-30 * s)}c${f(4 * s)} ${f(9 * s)} ${f(5 * s)} ${f(19 * s)} ${f(4 * s)} ${f(30 * s)}Z` +
    `M${f(x + 4 * s)} ${y}c0 ${f(-9 * s)} ${f(6 * s)} ${f(-17 * s)} ${f(15 * s)} ${f(-21 * s)}c${f(-4 * s)} ${f(6 * s)} ${f(-6 * s)} ${f(14 * s)} ${f(-6 * s)} ${f(21 * s)}Z`);
  a.flat(d.join(''), color, opacity);
}

/** Many round dots in one path: petals, pollen, far flowers, light on the water. */
export function specks(a: Art, points: Point[], size: number, color: string, opacity = 1): void {
  a.line(points.map(([x, y]) => `M${f(x)} ${f(y)}h.1`).join(''), color, size, opacity);
}

/** A bunch of flowers with round petals. Points are `[x, y, height]`, `size` 1 gives a flower 42 units wide. */
export function blooms(a: Art, points: readonly (readonly [number, number, number])[], size: number, petal: string, heart = '#FBBF24'): void {
  a.line(points.map(([x, y, h]) => `M${x} ${y}q${f(-3 * size)} ${f(-h * 0.5)} 0 ${-h}`).join(''), '#2E9E5B', 5 * size);
  a.flat(points.map(([x, y, h], i) => {
    const s = size * (i % 2 === 0 ? 1 : -1);
    return `M${x} ${f(y - h * 0.24)}c${f(6 * s)} ${f(-15 * size)} ${f(18 * s)} ${f(-16 * size)} ${f(24 * s)} ${f(-14 * size)}c${f(-3 * s)} ${f(12 * size)} ${f(-14 * s)} ${f(18 * size)} ${f(-24 * s)} ${f(14 * size)}Z`;
  }).join(''), '#5CC45A');
  const petals = (dx: number, dy: number) => points.flatMap(([x, y, h]) => [0, 1, 2, 3, 4].map((i): Point => [x + (Math.sin(i * 1.2566) * 10.5 + dx) * size, y - h - (Math.cos(i * 1.2566) * 10.5 - dy) * size]));
  specks(a, petals(1.3, 1.8), 16.5 * size, mix(petal, '#8B2F7C', 0.25));
  specks(a, petals(0, 0), 16 * size, petal);
  specks(a, points.map(([x, y, h]): Point => [x, y - h]), 13 * size, heart);
}
