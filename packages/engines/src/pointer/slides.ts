// Where things stand in the game with the two mouse buttons, on every stage.
import type { Side } from './plan.ts';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface SlidePlan {
  /** The thing that waits, and the round table below it. */
  thing: Box;
  plate: Box;
  tubs: Record<Side, Box>;
  mouse: Box;
  /** The slides from the table into the two tubs: a start, two points that pull, an end. */
  slides: Record<Side, [number, number][]>;
}

const TUB = 210 / 300;
const MOUSE = 200 / 256;

/** Side by side: tub, mouse, tub. On an upright phone the mouse gets a row of its own. */
export function planSlides(width: number, height: number, scale = 1): SlidePlan {
  const isTall = height > width * 1.12;
  const middle = width / 2;
  const mouseHigh = Math.min(height * (isTall ? 0.41 : 0.52), 460 * scale, (width * (isTall ? 0.62 : 0.34)) / MOUSE);
  const mouse = { x: middle - (mouseHigh * MOUSE) / 2, y: height - mouseHigh, width: mouseHigh * MOUSE, height: mouseHigh };
  const tubRoom = isTall ? width / 2 : (width - mouse.width) / 2;
  const tubWide = Math.min(tubRoom * 0.9, (height * (isTall ? 0.25 : 0.46)) / TUB, 430 * scale);
  const tubTop = isTall ? height * 0.585 - tubWide * TUB : height * 0.95 - tubWide * TUB;
  const side = (x: number): Box => ({ x: x - tubWide / 2, y: tubTop, width: tubWide, height: tubWide * TUB });
  // In a very wide hall the tubs come nearer, so that the slides do not get endless.
  const reach = Math.min(middle - tubRoom / 2, mouse.width / 2 + tubWide * 0.95);
  const tubs = isTall ? { left: side(tubRoom / 2), right: side(width - tubRoom / 2) } : { left: side(middle - reach), right: side(middle + reach) };

  const top = isTall ? height * 0.31 : height - mouseHigh;
  const size = Math.min(top * 0.8, width * 0.4, 320 * scale);
  const plateWide = size * 1.15;
  const plateY = top * 0.98 - plateWide * 0.2;
  const thing = { x: middle - size / 2, y: plateY - size * 0.9, width: size, height: size };
  const plate = { x: middle - plateWide / 2, y: plateY, width: plateWide, height: (plateWide * 110) / 300 };
  const slide = (tub: Box, way: -1 | 1): [number, number][] => {
    const start: [number, number] = [middle + way * plateWide * 0.3, plateY + plateWide * 0.13];
    const end: [number, number] = [tub.x + tub.width / 2, tub.y + tub.height * 0.2];
    const drop = Math.max(30, end[1] - start[1]);
    return [start, [start[0] + (end[0] - start[0]) * 0.55, start[1] + drop * 0.04], [end[0], start[1] + drop * 0.18], end];
  };
  return { thing, plate, tubs, mouse, slides: { left: slide(tubs.left, -1), right: slide(tubs.right, 1) } };
}

/** A point of a slide, from 0 at the table to 1 in the tub. */
export function alongSlide([a, b, c, d]: [number, number][], share: number): [number, number] {
  const rest = 1 - share;
  const mix = (i: 0 | 1) => rest ** 3 * a[i] + 3 * rest * rest * share * b[i] + 3 * rest * share * share * c[i] + share ** 3 * d[i];
  return [mix(0), mix(1)];
}
