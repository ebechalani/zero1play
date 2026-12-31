// What the three worlds share: which buttons are held, and how a flight goes. No screen in here.
import { STEP } from '@zero1/engine-sdk/shared/loop.ts';

export const CONTROLS = ['up', 'down', 'left', 'right', 'rudder'] as const;
export type Control = (typeof CONTROLS)[number];
/** The buttons that are held at this moment. */
export type Held = Partial<Record<Control, boolean>>;
export const NOTHING: Held = {};
export const isHeld = (held: Held) => CONTROLS.some((control) => held[control]);

/** y grows downwards, as on the screen. */
export interface Point {
  x: number;
  y: number;
}

export interface Flight {
  /** Nothing moves until the first button is touched. */
  phase: 'waiting' | 'flying' | 'arrived';
  /** Seconds since the first touch. */
  time: number;
  /** How often it was too fast, beside the place or against something. */
  bumps: number;
  /** Seconds in which everybody still laughs about the last bump. */
  laugh: number;
}
export const READY: Flight = { phase: 'waiting', time: 0, bumps: 0, laugh: 0 };
export const LAUGH = 1.4;

export const DT = STEP;
export const towards = (value: number, goal: number, most: number) => value + Math.min(most, Math.max(-most, goal - value));

/** The height of a line of hills at `x`. Beyond its ends it goes on level. */
export function heightAt(line: readonly Point[], x: number): number {
  if (x <= line[0].x) return line[0].y;
  for (let i = 1; i < line.length; i++) {
    const [from, to] = [line[i - 1], line[i]];
    if (x <= to.x) return from.y + ((to.y - from.y) * (x - from.x)) / Math.max(0.001, to.x - from.x);
  }
  return line[line.length - 1].y;
}

/** Gentle hills through the given points, one point for every step. What is drawn is exactly what is touched. */
export function smooth(points: readonly Point[], step = 2): Point[] {
  const line: Point[] = [];
  for (let i = 1; i < points.length; i++) {
    const [from, to] = [points[i - 1], points[i]];
    const parts = Math.max(1, Math.round((to.x - from.x) / step));
    for (let k = i === 1 ? 0 : 1; k <= parts; k++) {
      const share = k / parts;
      line.push({ x: from.x + (to.x - from.x) * share, y: from.y + ((to.y - from.y) * (1 - Math.cos(Math.PI * share))) / 2 });
    }
  }
  return line;
}
