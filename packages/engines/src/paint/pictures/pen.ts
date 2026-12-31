// A small language for pictures to colour in. Every field is a closed shape with a thick line around
// it. Later parts cover earlier ones, so nothing has to be cut to fit.
import type { ColorId } from '../palette.ts';

export interface Part {
  /** `field` can be coloured. The others are drawn on top: lines, dark places such as eyes, and lights. */
  kind: 'field' | 'line' | 'ink' | 'light';
  d: string;
  /** For fields: how the example is coloured. */
  color: ColorId;
  /** Only what lies inside of this shape can be seen, such as a stripe on a fish. */
  inside?: string;
  /** Thickness of a line. */
  width?: number;
}
export interface Picture {
  width: number;
  height: number;
  parts: Part[];
}

type Point = [x: number, y: number];
const n = (value: number) => Math.round(value * 10) / 10;

export const field = (color: ColorId, d: string, inside?: string): Part => ({ kind: 'field', d, color, inside });
export const line = (d: string, width = 4): Part => ({ kind: 'line', d, color: 'black', width });
export const ink = (d: string): Part => ({ kind: 'ink', d, color: 'black' });
export const light = (d: string): Part => ({ kind: 'light', d, color: 'white' });

/* ---------- Shapes. They only use absolute points, so that they can be turned and mirrored. ---------- */

const ROUND = 0.5523;
/** The Zero, leaning by some degrees. */
export function oval(cx: number, cy: number, rx: number, ry: number, lean = 0): string {
  const [kx, ky] = [rx * ROUND, ry * ROUND];
  const d = `M${-rx} 0C${-rx} ${-ky} ${-kx} ${-ry} 0 ${-ry}C${kx} ${-ry} ${rx} ${-ky} ${rx} 0C${rx} ${ky} ${kx} ${ry} 0 ${ry}C${-kx} ${ry} ${-rx} ${ky} ${-rx} 0Z`;
  return move(spin(d, lean), cx, cy);
}
export const circle = (cx: number, cy: number, r: number) => oval(cx, cy, r, r);

/** The One, or any other box with round corners. */
export function box(x: number, y: number, w: number, h: number, r = 8): string {
  const c = Math.min(r, w / 2, h / 2);
  const [right, bottom] = [x + w, y + h];
  return `M${x + c} ${y}L${right - c} ${y}Q${right} ${y} ${right} ${y + c}L${right} ${bottom - c}Q${right} ${bottom} ${right - c} ${bottom}L${x + c} ${bottom}Q${x} ${bottom} ${x} ${bottom - c}L${x} ${y + c}Q${x} ${y} ${x + c} ${y}Z`;
}

/** Straight sides with a little softness at the corners. */
export function shape(points: Point[], soft = 6): string {
  const count = points.length;
  const toward = ([x, y]: Point, [tx, ty]: Point): Point => {
    const share = Math.min(0.45, soft / Math.hypot(tx - x, ty - y));
    return [n(x + (tx - x) * share), n(y + (ty - y) * share)];
  };
  return `${points.map((at, i) => `${i ? 'L' : 'M'}${toward(at, points[(i + count - 1) % count]).join(' ')}Q${at.join(' ')} ${toward(at, points[(i + 1) % count]).join(' ')}`).join('')}Z`;
}

export function star(cx: number, cy: number, r: number, points = 5, depth = 0.5, soft = 4): string {
  return shape(
    Array.from({ length: points * 2 }, (_, i): Point => {
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const far = i % 2 ? r * depth : r;
      return [n(cx + Math.cos(angle) * far), n(cy + Math.sin(angle) * far)];
    }),
    soft,
  );
}

function eachPoint(d: string, change: (x: number, y: number) => Point): string {
  return d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, x: string, y: string) => change(Number(x), Number(y)).map(n).join(' '));
}
export const move = (d: string, dx: number, dy: number) => eachPoint(d, (x, y) => [x + dx, y + dy]);
export const grow = (d: string, scale: number) => eachPoint(d, (x, y) => [x * scale, y * scale]);
/** Turned around a point, by degrees. */
export function spin(d: string, degrees: number, cx = 0, cy = 0): string {
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  return eachPoint(d, (x, y) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]);
}
/** The same shape on the other side of an upright line. */
export const flip = (d: string, axis: number) => eachPoint(d, (x, y) => [2 * axis - x, y]);

/* ---------- Pictures ---------- */

type Parts = Part | Parts[];
const flat = (parts: Parts): Part[] => (Array.isArray(parts) ? parts.flatMap(flat) : [parts]);

/** A group of parts at another place. */
export const shift = (parts: Parts[], dx: number, dy: number): Part[] => flat(parts).map((part) => ({ ...part, d: move(part.d, dx, dy), inside: part.inside && move(part.inside, dx, dy) }));

/** A friendly eye: ink with a light on it. */
export const eye = (x: number, y: number, r: number): Part[] => [ink(oval(x, y, r, r * 1.25)), light(circle(x - r * 0.3, y - r * 0.45, r * 0.38))];
export const smile = (x: number, y: number, width: number): Part => line(`M${x - width / 2} ${y}Q${x} ${y + width * 0.55} ${x + width / 2} ${y}`, 5);

export const picture = (parts: Parts[], width = 400, height = 400): Picture => ({ width, height, parts: flat(parts) });
