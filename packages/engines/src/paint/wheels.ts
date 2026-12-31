// Wheels with teeth that roll around inside of a ring. A pen in one of their holes draws a curve.
import type { ColorId } from './palette.ts';

const TURN = 2 * Math.PI;
/** Teeth of the ring. */
export const RING = 72;
/** Each makes a different flower. A game with few wheels takes the first ones. */
const WHEELS = [27, 48, 16, 42, 30, 40, 20, 52];
/** Lies in the ring at the beginning: a flower with eight leaves. */
export const FIRST = WHEELS[0];
export const wheelsFor = (count: number): number[] => WHEELS.slice(0, count).sort((a, b) => a - b);
/** How far the holes are from the middle of a wheel, as a share of its size. */
const HOLES = [[0.86, 0.5], [0.86, 0.64, 0.4], [0.88, 0.74, 0.6, 0.45, 0.3]];
export const holesFor = (level: number): number[] => HOLES[Math.min(level, HOLES.length) - 1];

const common = (a: number, b: number): number => (b === 0 ? a : common(b, a % b));
/** So many leaves the flower gets. */
export const petalsOf = (wheel: number) => RING / common(RING, wheel);
/** How far a wheel rolls until its line comes back to where it began. */
export const wholeWay = (wheel: number) => (wheel / common(RING, wheel)) * TURN;

export interface Stroke {
  color: ColorId;
  /** From where to where the wheel has rolled, as angles. */
  from: number;
  to: number;
}
export interface Curve {
  wheel: number;
  hole: number;
  /** The wheel was set down so many teeth further. */
  shift: number;
  strokes: Stroke[];
}
export interface Place {
  x: number;
  y: number;
}

/** Rolling starts at the top. */
const start = (shift: number) => (shift / RING) * TURN - TURN / 4;
/** Where the wheel is, and how far it has turned. The ring has the size 1. */
export function wheelAt({ wheel, shift }: Curve, angle: number): Place & { turn: number } {
  const far = 1 - wheel / RING;
  const at = start(shift) + angle;
  return { x: far * Math.cos(at), y: far * Math.sin(at), turn: start(shift) - ((RING - wheel) / wheel) * angle };
}
export function penAt(curve: Curve, angle: number): Place {
  const { x, y, turn } = wheelAt(curve, angle);
  const arm = (curve.wheel / RING) * curve.hole;
  return { x: x + arm * Math.cos(turn), y: y + arm * Math.sin(turn) };
}

/** The same flower once more is set down a little further, so that both can be seen. */
export function shiftFor(curves: readonly Curve[], wheel: number, hole: number): number {
  const before = curves.filter((curve) => curve.wheel === wheel && curve.hole === hole && curve.strokes.length > 0).length;
  const petal = RING / petalsOf(wheel);
  return (before * Math.max(1, Math.round(petal / 3))) % RING;
}

/** Seconds for a whole flower: long ones are drawn faster, or nobody would wait for them. */
export const secondsFor = (wheel: number) => Math.min(14, 3 + (wholeWay(wheel) / TURN) * 1.1);

/** The outline of teeth around a circle. Those of the ring point to its middle and leave room for those of a wheel. */
export function teeth(radius: number, count: number, height: number): string {
  // From gap to tooth and back. Slanted sides let two wheels roll into each other.
  const steps = [[0.06, 1], [0.2, 1], [0.32, -1], [0.68, -1], [0.8, 1], [0.94, 1]];
  const points = Array.from({ length: count }, (_, i) =>
    steps.map(([share, side]) => {
      const angle = ((i + share) / count) * TURN;
      const far = radius + side * height;
      return `${(Math.cos(angle) * far).toFixed(2)} ${(Math.sin(angle) * far).toFixed(2)}`;
    }),
  ).flat();
  return `M${points.join('L')}Z`;
}
