// The drawing of a ring, calculated: a tube around a hole, seen a little from above.
import { SLOPE, type RingShape } from './layout.ts';

interface Tube {
  /** From the middle of the hole to the middle of the tube, half of its width, and half of its height. */
  radius: number;
  half: number;
  high: number;
}
export const tubeOf = ({ width, step, hole }: RingShape): Tube => ({ radius: width / 4 + hole / 2, half: width / 4 - hole / 2, high: step / 2 });

const round = (value: number) => Math.round(value * 100) / 100;
export type Spot = readonly [x: number, y: number];
const at = ([x, y]: Spot) => `${round(x)} ${round(y)}`;

const POINTS = 40;

/** The outline. Every tangent of the tube is known, so the curves between the points are exact. */
export function outlineOf(shape: RingShape): string {
  const { radius, half, high } = tubeOf(shape);
  const tangents = Array.from({ length: POINTS }, (_, i) => {
    const angle = (i / POINTS) * 2 * Math.PI;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const flat = Math.hypot(cos, SLOPE * sin);
    const flatter = (-cos * sin * (1 - SLOPE * SLOPE)) / flat;
    const tube = Math.hypot(half * flat, high * sin);
    const far = radius * flat + tube;
    const turn = radius * flatter + (half * half * flat * flatter + high * high * sin * cos) / tube;
    return { cos, sin, far, point: [far * cos - turn * sin, far * sin + turn * cos] as Spot };
  });
  const corner = (a: (typeof tangents)[number], b: (typeof tangents)[number]): Spot => {
    const cross = a.cos * b.sin - a.sin * b.cos;
    return [(a.far * b.sin - b.far * a.sin) / cross, (a.cos * b.far - b.cos * a.far) / cross];
  };
  return `M${at(tangents[0].point)}${tangents.map((one, i) => {
    const next = tangents[(i + 1) % POINTS];
    return `Q${at(corner(one, next))} ${at(next.point)}`;
  }).join('')}Z`;
}

/** The opening of the hole, as far as we can look into it. */
export function openingOf(shape: RingShape) {
  const { radius, half, high } = tubeOf(shape);
  const rx = radius - half * 0.7;
  return { cy: -high * 0.9, rx, ry: rx * SLOPE };
}

/** A point on the outside: `turn` in degrees from the middle, `rise` from -1 (lower edge) to 1 (upper edge). */
export function onRing(shape: RingShape, turn: number, rise: number): Spot {
  const { radius, half, high } = tubeOf(shape);
  const angle = (turn * Math.PI) / 180;
  const out = radius + half * Math.sqrt(1 - rise * rise);
  return [out * Math.sin(angle), out * SLOPE * Math.cos(angle) - high * rise];
}

/** An arc that lies on the outside of the ring. */
export function arcOn(shape: RingShape, from: number, to: number, rise: number): string {
  const steps = 8;
  return `M${Array.from({ length: steps + 1 }, (_, i) => at(onRing(shape, from + ((to - from) * i) / steps, rise))).join('L')}`;
}

export type Pattern = 'dots' | 'waves' | 'bars' | 'zigzag' | 'rings' | 'slants' | 'diamonds';
interface Vinyl {
  light: string;
  base: string;
  deep: string;
  shade: string;
  pattern: Pattern;
}
/** The rings by their numbers: each has a colour and marks of its own. */
export const RING_TOYS: readonly Vinyl[] = [
  { light: '#FFA59E', base: '#FF6464', deep: '#DE3F58', shade: '#A92B55', pattern: 'dots' },
  { light: '#FFC48A', base: '#FF9136', deep: '#E1601A', shade: '#A43D12', pattern: 'diamonds' },
  { light: '#FFE998', base: '#FFC928', deep: '#F0981C', shade: '#C9620F', pattern: 'bars' },
  { light: '#B5EC82', base: '#5CC45A', deep: '#2E9E5B', shade: '#1B7256', pattern: 'zigzag' },
  { light: '#8DF0E2', base: '#1CC3B2', deep: '#0E8F86', shade: '#0B6470', pattern: 'rings' },
  { light: '#94B9FF', base: '#3672F2', deep: '#1B46B8', shade: '#1E2F86', pattern: 'slants' },
  { light: '#D0BBFF', base: '#8F62F7', deep: '#6938D9', shade: '#47249E', pattern: 'waves' },
];

export interface Marks {
  /** Drawn as lines of this width, or filled. */
  line: number | null;
  path: string;
}

const line = (...spots: Spot[]) => `M${spots.map(at).join('L')}`;
const oval = ([x, y]: Spot, rx: number, ry: number) => `M${at([x - rx, y])}a${round(rx)} ${round(ry)} 0 1 0 ${round(2 * rx)} 0a${round(rx)} ${round(ry)} 0 1 0 ${round(-2 * rx)} 0Z`;

/** Leaves the middle free for the face. */
const SIDES = (from: number, gap: number, count: number) => Array.from({ length: count }, (_, i) => from + i * gap).flatMap((turn) => [-turn, turn]);

/** The marks of each ring, so that nobody has to tell colours apart. They become narrower towards the edges, as on a real ring. */
export function marksOf(shape: RingShape, pattern: Pattern): Marks {
  const { high } = tubeOf(shape);
  const on = (turn: number, rise: number) => onRing(shape, turn, rise);
  const slim = (turn: number) => Math.cos((turn * Math.PI) / 180);
  /** Marks are as big as the ring is high, but on a small ring there is room for less. */
  const size = Math.min(high, shape.width * 0.13);
  switch (pattern) {
    case 'dots':
      return { line: null, path: SIDES(33, 24, 3).map((turn) => oval(on(turn, -0.12), size * 0.4 * slim(turn), size * 0.4)).join('') };
    case 'rings':
      return { line: size * 0.24, path: SIDES(36, 28, 2).map((turn) => oval(on(turn, -0.12), size * 0.44 * slim(turn), size * 0.44)).join('') };
    case 'bars':
      return { line: size * 0.32, path: SIDES(28, 15, 4).map((turn) => line(on(turn, -0.66), on(turn, 0.3))).join('') };
    case 'slants':
      return { line: size * 0.34, path: SIDES(34, 19, 3).map((turn) => line(on(turn - 5, -0.72), on(turn + 5, 0.26))).join('') };
    case 'diamonds':
      return { line: null, path: SIDES(33, 24, 3).map((turn) => `${line(on(turn, 0.46), on(turn + 9, -0.12), on(turn, -0.7), on(turn - 9, -0.12))}Z`).join('') };
    case 'zigzag':
      return { line: size * 0.26, path: [-1, 1].map((side) => line(...Array.from({ length: 7 }, (_, i) => on(side * (26 + i * 9), i % 2 ? 0.34 : -0.56)))).join('') };
    case 'waves':
      return {
        line: size * 0.28,
        path: [-1, 1].map((side) => line(...Array.from({ length: 25 }, (_, i) => on(side * (25 + i * 2.4), -0.12 + 0.34 * Math.sin((i / 24) * Math.PI * 4))))).join(''),
      };
  }
}
