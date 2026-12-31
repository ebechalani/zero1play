// How large everything is, on every stage. Pixels only, no DOM.
import { clamp } from '../kit/pictures.ts';
import { unitOf } from './scene.ts';

/** The drawing of the magnifying glass: where the middle of its lens is, and how wide that is, as shares of the drawing. */
export const GLASS_LENS = { middle: 100 / 260, width: 148 / 260 } as const;

/** Pictures between a square and a cinema: landscapes look good in all of them. */
const NARROWEST = 1;
const WIDEST = 1.78;

interface Room {
  width: number;
  height: number;
}
/** The largest picture for this room. */
function fit(width: number, height: number): Room {
  const [w, h] = [Math.max(1, width), Math.max(1, height)];
  return { width: Math.floor(Math.min(w, h * WIDEST)), height: Math.floor(Math.min(h, w / NARROWEST)) };
}
const worth = ({ width, height }: Room) => unitOf(width, height) * 1000 + Math.sqrt(width * height);

export interface Album {
  picture: Room;
  /** One above the other. */
  isTall: boolean;
  /** Around the pictures. */
  rim: number;
  /** Between them, with the holes for the pearls. */
  spine: number;
}

/** Two pictures in one frame, side by side or one above the other, whichever makes them larger. */
export function planAlbum({ width, height }: Room): Album {
  const short = Math.min(width, height);
  const rim = Math.round(clamp(short * 0.024, 6, 18));
  const spine = Math.round(clamp(short * 0.085, 30, 64));
  const beside = fit((width - 2 * rim - spine) / 2, height - 2 * rim);
  const above = fit(width - 2 * rim, (height - 2 * rim - spine) / 2);
  const isTall = worth(above) > worth(beside);
  return { picture: isTall ? above : beside, isTall, rim, spine };
}

interface Point {
  x: number;
  y: number;
}
export interface Bench {
  picture: Room;
  rim: number;
  /** The enlarged detail: how wide it is with its frame, and its upper left corner. */
  porthole: number;
  question: Point;
  /** The upper left corner of the frame around the picture. */
  album: Point;
  /** How wide the lens of the glass is, and where its middle rests until somebody takes it. */
  lens: number;
  home: Point;
}

/** The whole picture. Beside or above it are the enlarged detail and the magnifying glass. All places count from the corner of the stage. */
export function planBench({ width, height }: Room): Bench {
  const short = Math.min(width, height);
  const rim = Math.round(clamp(short * 0.024, 6, 18));
  const gap = Math.round(clamp(short * 0.035, 8, 28));
  const plan = (isTall: boolean): Bench => {
    const [long, across] = isTall ? [height, width] : [width, height];
    const porthole = Math.round(clamp(long * (isTall ? 0.3 : 0.27), 104, Math.max(104, Math.min(across * 0.72, isTall ? 300 : 340))));
    const rest = long - porthole - gap - 2 * rim;
    const picture = isTall ? fit(width - 2 * rim, rest) : fit(rest, height - 2 * rim);
    const lens = Math.round(clamp(unitOf(picture.width, picture.height) * 0.95, 56, 150));
    const glass = lens / GLASS_LENS.width;
    const frame = { width: picture.width + 2 * rim, height: picture.height + 2 * rim };
    const total = (isTall ? frame.height : frame.width) + gap + porthole;
    const start = Math.max(0, (long - total) / 2);
    // The detail and the glass share the other direction. When there is not enough room, the glass leans on the frame.
    const share = Math.min(across, porthole + glass);
    const before = (across - share) / 2;
    const [question, album, corner] = isTall
      ? [{ x: before, y: start }, { x: (width - frame.width) / 2, y: start + porthole + gap }, { x: before + share - glass, y: start + (porthole - glass) / 2 }]
      : [{ x: start, y: before }, { x: start + porthole + gap, y: (height - frame.height) / 2 }, { x: start + (porthole - glass) / 2, y: before + share - glass }];
    return { picture, rim, porthole, question, album, lens, home: { x: corner.x + glass * GLASS_LENS.middle, y: corner.y + glass * GLASS_LENS.middle } };
  };
  const [beside, above] = [plan(false), plan(true)];
  return worth(above.picture) > worth(beside.picture) ? above : beside;
}
