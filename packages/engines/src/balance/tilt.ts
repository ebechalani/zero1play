// What a tilted tablet means for the board. Pure functions; the listening is in `useTilt.ts`.
import type { Point } from './board.ts';

/** A direction in the device: x to its right edge, y to its upper edge, z out of the screen. */
export interface Direction {
  x: number;
  y: number;
  z: number;
}

const RADIANS = Math.PI / 180;
/** So far a tablet has to be tilted for the full lean, and below the smaller angle it lies still. */
const FULL = Math.sin(20 * RADIANS);
const STILL = 0.07;

/** Where down is for a device that is held like this. The angles are those of `DeviceOrientationEvent`. */
export function downIn(beta: number, gamma: number): Direction {
  const [b, g] = [beta * RADIANS, gamma * RADIANS];
  return { x: Math.cos(b) * Math.sin(g), y: -Math.sin(b), z: -Math.cos(b) * Math.cos(g) };
}

/**
 * How the board leans, measured from the position in which the tablet was when it began. That can be flat
 * on a table or almost upright in two hands. `angle` is `screen.orientation.angle`.
 */
export function leanOf(zero: Direction, now: Direction, angle: number): Point {
  // Two directions across the first "down": to the right edge of the device, and to its upper edge.
  const length = Math.hypot(zero.y, zero.z) || 1;
  const up = { x: 0, y: -zero.z / length, z: zero.y / length };
  const right = { x: length, y: (-zero.x * zero.y) / length, z: (-zero.x * zero.z) / length };
  const across = right.x * now.x + right.y * now.y + right.z * now.z;
  const ahead = up.y * now.y + up.z * now.z;
  const turn = -angle * RADIANS;
  const [cos, sin] = [Math.round(Math.cos(turn)), Math.round(Math.sin(turn))];
  const lean = { x: (cos * across + sin * ahead) / FULL, y: (sin * across - cos * ahead) / FULL };
  const size = Math.hypot(lean.x, lean.y);
  if (size < STILL) return { x: 0, y: 0 };
  return size > 1 ? { x: lean.x / size, y: lean.y / size } : lean;
}
