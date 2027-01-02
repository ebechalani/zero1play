// Where everything lies on the board. The picture is as big as possible, and no dot ever touches another one.
import { readDots, type Dot } from './outline.ts';
import type { DotPicture } from './pictures/define.ts';

interface Sign {
  x: number;
  y: number;
  grow: number;
}
export interface Layout {
  width: number;
  height: number;
  /** The picture: its corner, and pixels for one unit of its drawing. */
  x: number;
  y: number;
  zoom: number;
  /** The middle of every dot in pixels. */
  dots: Dot[];
  /** How big a dot is, and how near a finger has to come. */
  size: number;
  reach: number;
  /** A finger that draws has to come a little nearer than one that taps. */
  grab: number;
  /** The width of the line. */
  cord: number;
  /** The middle of the sign that tells how to count, where no dot lies below it, and how many times its size it has. */
  sign: Sign;
}

export const SIGN = { width: 76, height: 48 };
/** Air around the outermost dots. A big dot has a big glow, which needs a little more. */
const EDGE = 8;
const airOf = (size: number) => Math.max(EDGE, size * 0.3);
/** Dots cover at most this share of the way to their neighbours, or the picture would be a chain of pearls. */
const FULL = 0.88;

function nearest(dots: readonly Dot[]): number {
  let least = Infinity;
  dots.forEach((a, i) => {
    for (const b of dots.slice(i + 1)) least = Math.min(least, Math.hypot(a.x - b.x, a.y - b.y));
  });
  return least;
}

export function planBoard({ width, height, scale }: { width: number; height: number; scale: number }, picture: Pick<DotPicture, 'width' | 'height' | 'dots'>, hasSign: boolean): Layout {
  const drawn = readDots(picture.dots);
  const between = nearest(drawn);
  const at = (zoom: number): Layout => {
    const [x, y] = [(width - picture.width * zoom) / 2, (height - picture.height * zoom) / 2];
    const gap = between * zoom;
    const size = Math.min(FULL * gap, (30 + gap * 0.28) * Math.max(1, scale * 0.9), 88 * scale);
    const dots = drawn.map((dot) => ({ ...dot, x: x + dot.x * zoom, y: y + dot.y * zoom }));
    return { width, height, x, y, zoom, dots, size, reach: Math.max(size / 2 + 8, Math.min(44, gap * 0.8)), grab: Math.max(size / 2 + 4, Math.min(34, gap * 0.6)), cord: Math.max(6, Math.min(size * 0.32, 22)), sign: { x: 0, y: 0, grow: 1 } };
  };
  const isInside = ({ dots, size }: Layout) => {
    const rim = size / 2 + airOf(size);
    return dots.every(({ x, y }) => x >= rim && y >= rim && x <= width - rim && y <= height - rim);
  };
  // On a big screen the class at the back wants to read the sign too.
  const signs = [Math.max(1, Math.min(1.7, Math.min(width, height) / 420)), 1].flatMap((grow): Sign[] => {
    const [w, h] = [(SIGN.width / 2) * grow + 10, (SIGN.height / 2) * grow + 10];
    return [{ x: w, y: h, grow }, { x: width - w, y: h, grow }, { x: w, y: height - h, grow }, { x: width - w, y: height - h, grow }];
  });
  const isFree = ({ dots, size }: Layout, sign: Sign) =>
    dots.every(({ x, y }) => Math.hypot(Math.max(0, Math.abs(x - sign.x) - (SIGN.width / 2) * sign.grow), Math.max(0, Math.abs(y - sign.y) - (SIGN.height / 2) * sign.grow)) > size / 2 + 3);

  let zoom = Math.min((width - EDGE * 2) / picture.width, (height - EDGE * 2) / picture.height);
  for (let i = 0; i < 40; i++, zoom *= 0.98) {
    const plan = at(zoom);
    if (!isInside(plan)) continue;
    const sign = signs.find((sign) => isFree(plan, sign));
    if (sign || !hasSign) return { ...plan, sign: sign ?? signs[0] };
  }
  return at(zoom);
}

/** The size of what is written on a dot, so that the longest label fits into the circle. Small dots are filled better. */
export function lettersOn(size: number, labels: readonly string[]): number {
  const longest = Math.min(3, Math.max(1, ...labels.map((label) => label.length)));
  return size * ((size < 34 ? [0, 0.7, 0.66, 0.47] : [0, 0.66, 0.6, 0.44])[longest]);
}

/**
 * The dot under a finger, or nothing. A finger that comes down between two dots means the one whose turn it is,
 * and only a finger on another dot means that one.
 */
export function dotAt({ dots, size, reach }: Pick<Layout, 'dots' | 'size' | 'reach'>, { x, y }: { x: number; y: number }, turn: number): number | null {
  const isOn = (away: number) => away <= size / 2;
  const wanted = dots[turn];
  const isOther = dots.some((dot, i) => i !== turn && isOn(Math.hypot(dot.x - x, dot.y - y)));
  if (wanted && !isOther && Math.hypot(wanted.x - x, wanted.y - y) <= reach) return turn;
  let best: number | null = null;
  let least = reach;
  dots.forEach((dot, i) => {
    const away = Math.hypot(dot.x - x, dot.y - y);
    if (away <= least) [best, least] = [i, away];
  });
  return best;
}

/** How near a stroke of the finger comes to a dot. */
export function passes(from: { x: number; y: number }, to: { x: number; y: number }, dot: Dot): number {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const long = dx * dx + dy * dy;
  const t = long === 0 ? 0 : Math.max(0, Math.min(1, ((dot.x - from.x) * dx + (dot.y - from.y) * dy) / long));
  return Math.hypot(from.x + dx * t - dot.x, from.y + dy * t - dot.y);
}

/** The questions of a round: one for every five dots or so. Counts from zero. */
export function questionOf(dot: number, count: number): number {
  const questions = Math.max(1, Math.round(count / 5));
  return Math.floor((dot * questions) / count);
}

/** A scale that ends on its home note with the last dot. */
export function noteOf(dot: number, count: number): number {
  const down = count - 1 - dot;
  const top = count <= 8 ? 72 : count <= 15 ? 84 : 96;
  return top - Math.floor(down / 7) * 12 - [0, 1, 3, 5, 7, 8, 10][down % 7];
}

/** The dot that lies next in the direction of an arrow key. */
export function neighbour(dots: readonly Dot[], from: number, [dx, dy]: readonly [number, number], isFree: (dot: number) => boolean): number {
  let best = from;
  let least = Infinity;
  dots.forEach((dot, i) => {
    const [x, y] = [dot.x - dots[from].x, dot.y - dots[from].y];
    const ahead = x * dx + y * dy;
    if (i === from || ahead <= 1 || !isFree(i)) return;
    const cost = ahead + Math.abs(x * dy - y * dx) * 2;
    if (cost < least) [best, least] = [i, cost];
  });
  return best;
}
