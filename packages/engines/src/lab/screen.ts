// How much of a scene a window shows, and how big. Pure, so that a test can look at every screen.
import type { Size } from '@zero1/engine-sdk';

export type Point = readonly [x: number, y: number];

/** What the window shows, in the units of the scene. `scale` is the number of pixels of one unit. */
export interface View {
  left: number;
  top: number;
  width: number;
  height: number;
  scale: number;
}

export interface Room {
  isWide: boolean;
  view: View;
}

/** Each scene is drawn twice: lying, and nearly square for phones and tables. */
export const WIDE: Size = { width: 168, height: 84 };
export const TALL: Size = { width: 100, height: 112 };

/** The bigger drawing wins. What is left over shows more sky, more land at the sides and more ground. */
export function roomOf({ width, height }: Size): Room {
  const scaleOf = (box: Size) => Math.min(width / box.width, height / box.height);
  const isWide = scaleOf(WIDE) > scaleOf(TALL);
  const box = isWide ? WIDE : TALL;
  const scale = Math.max(0.01, scaleOf(box));
  const [w, h] = [width / scale, height / scale];
  return { isWide, view: { left: (box.width - w) / 2, top: (box.height - h) * 0.72, width: w, height: h, scale } };
}
