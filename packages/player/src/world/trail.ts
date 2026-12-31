// Where the stops of a world stand on the screen, the dotted line between them, and the way to the
// next part of a path that is too long for one screen. The portal shows worlds with the same sums.

export interface Point {
  x: number;
  y: number;
}

/** The box of a path. */
export interface TrailRoom {
  width: number;
  height: number;
  /** What is left between the path and the edges of the window: where lines of text begin, and where they end. */
  before: number;
  after: number;
  rtl?: boolean;
  /** Size of letters and buttons: more than 1 for somebody who wants them larger. */
  scale?: number;
  /** How far the companion, who stands below, reaches into the lower corner where lines of text begin. */
  friend?: number;
}

/** What is seen of a path at one time. */
export interface TrailPage {
  page: number;
  pages: number;
  /** The first stop of this part. */
  first: number;
  /** Middle of every stop. */
  points: Point[];
  /** Height of a stop. */
  size: number;
  /** Width of the name below it. */
  label: number;
  /** For the `d` of the dotted line. It goes on beyond the edge when there is more of the path. */
  line: string;
  /** Middle of the arrow that leads back, and of the one that leads on. */
  back: Point | null;
  on: Point | null;
  /** Middle of the row with a dot for every part, or null where it has no room: then the arrows are enough. */
  dots: number | null;
  /** Buttons that nothing may hide behind. */
  buttons: Obstacle[];
  /** The names of the stops, in two lines. */
  names: Obstacle[];
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Room for the name below a stop, in two lines, and the width that is enough for it. */
const LABEL = 48;
const NAME = 176;
/** Width of a stop, as a share of its height. */
const SLIM = 0.93;
/** Width of an arrow, width of a dot's button, and height of the row with the dots. */
const ARROW = 72;
const DOT = 64;
const DOTS = 44;
/** What a finger needs beside a name to touch what lies half behind it. */
const FINGER = 12;

const isWide = ({ width, height }: TrailRoom) => width >= height;

/** How many stops fit on one screen and are still easy to touch. */
export function partsOf(count: number, room: TrailRoom): { perPage: number; pages: number; foot: number } {
  const { width, height, scale = 1, friend = 0 } = room;
  const fit = (foot: number) => {
    if (isWide(room)) return clamp(Math.floor(width / (165 * scale)), width < 260 * scale ? 1 : 2, 8);
    const along = (height - foot) / scale;
    return clamp(Math.floor(along / 150), clamp(Math.floor(along / 95), 2, 3), 7);
  };
  const partsWith = (foot: number) => ({ perPage: fit(foot), pages: Math.ceil(count / fit(foot)), foot });
  if (count <= fit(0)) return { perPage: fit(0), pages: 1, foot: 0 };
  const withDots = partsWith(DOTS * scale);
  // A low window has room for the arrows only, and so has a narrow one when the path is very long.
  return height < 340 * scale || withDots.pages * DOT * scale > width - friend ? partsWith(0) : withDots;
}

/** A winding trail through a box: from start to end when it is wide, from top to bottom when it is tall. */
export function layPage(count: number, wantedPage: number, room: TrailRoom): TrailPage {
  const { width, height, before, after, rtl = false, scale = 1, friend = 0 } = room;
  const wide = isWide(room);
  const { perPage, pages, foot } = partsOf(count, room);
  const page = clamp(wantedPage, 0, pages - 1);
  const first = page * perPage;
  const shown = clamp(count - first, 0, perPage);
  const [hasBack, hasOn] = [page > 0, page < pages - 1];

  const words = LABEL * scale;
  const [along, across] = wide ? [width, height - foot] : [height - foot, width];
  const share = along / Math.max(shown, 3);
  const size = Math.round(wide ? clamp(Math.min(share * 0.94, (across - words) * 0.5), 88, 188) : clamp(Math.min(share - words - 6, across * 0.34), 72, 168));

  // An arrow stands beside the path, or as close to the edge of the window as it can. In a wide path
  // the first and the last stop make room for it, unless they would come too close to each other.
  const half = (ARROW * scale) / 2;
  const edgeOf = (margin: number) => Math.max(half + 8 - margin, -margin / 2);
  const inset = (hasArrow: boolean, margin: number) => Math.max(size * 0.62, hasArrow ? edgeOf(margin) + half + 8 + (SLIM * size) / 2 : 0);
  const spaced = (start: number, end: number) => (along - start - end) / Math.max(shown - 1, 1);
  let [start, end] = wide ? [inset(hasBack, before), inset(hasOn, after)] : [size / 2, size / 2 + words];
  const isBeside = !wide || spaced(start, end) > (shown > 1 ? size * 0.95 : 0);
  if (!isBeside) start = end = size * 0.62;
  const step = spaced(start, end);

  // A gentle wave, a little different at every stop, so that it looks walked and not drawn with a ruler.
  const waveAt = (i: number) => Math.cos(i * Math.PI * 0.88) * (i % 3 === 2 ? 0.8 : 1);
  // The companion stands below, where lines of text begin. The stop that comes closest keeps away.
  const turn = wide ? (shown > 1 ? -1 : 0) : waveAt(shown - 1) < 0 ? -1 : 1;
  const free = wide ? (across - size - words) / 2 : (across - size) / 2 - 8;
  const middle = wide ? size / 2 + free : across / 2;
  const points = Array.from({ length: shown }, (_, i): Point => {
    const main = shown === 1 ? (start + along - end) / 2 : start + step * i;
    const side = middle + turn * waveAt(i) * clamp(free, 0, wide ? size * 0.72 : across * 0.26);
    const [x, y] = wide ? [main, side] : [side, main];
    return { x: Math.round(rtl ? width - x : x), y: Math.round(y) };
  });

  // A name reaches neither the next stop nor the edge of the window.
  const next = wide && shown > 1 ? step - (SLIM * size) / 2 - 2 : Infinity;
  const [left, right] = (rtl ? [after, before] : [before, after]).map((margin) => Math.min(margin, 24) - 6);
  const outside = Math.min(...points.map(({ x }) => Math.min(x + left, width - x + right)));
  const label = Math.round(Math.max(size, Math.min(NAME * scale, 2 * next, 2 * outside)));

  const arrow = (stop: Point, isBack: boolean): Point => {
    const isLeft = wide ? isBack !== rtl : stop.x > width / 2;
    const edge = edgeOf(isLeft !== rtl ? before : after);
    const x = isLeft ? edge : width - edge;
    // On its way down it keeps away from the name of the stop above.
    if (!wide) return { x, y: isBack ? stop.y : stop.y + words / 2 };
    return { x, y: isBeside ? stop.y : stop.y - size / 2 > half * 1.5 ? half : height - half };
  };
  const [from, to] = [points[0], points[points.length - 1]];
  const [back, on] = [hasBack ? arrow(from, true) : null, hasOn ? arrow(to, false) : null];

  const beyond = ({ x, y }: Point, by: number): Point => (wide ? { x: x + (rtl ? -by : by), y } : { x, y: y + by });
  const line = curveThrough([...(hasBack ? [beyond(from, -400)] : []), ...points, ...(hasOn ? [beyond(to, 400)] : [])]);

  const buttons = [back, on].flatMap((at) => (at ? [{ left: at.x - half, top: at.y - half - 5, right: at.x + half, bottom: at.y + half + 5 }] : []));
  // The dots stand in the middle, or beside the companion where it would hide the first of them.
  const reach = (pages * DOT * scale) / 2;
  const besideFriend = Math.max(width / 2, friend + reach);
  const dots = foot === 0 ? null : rtl ? width - besideFriend : besideFriend;
  if (dots !== null) buttons.push({ left: dots - reach, top: height - foot, right: dots + reach, bottom: height });
  const names = points.map(({ x, y }): Obstacle => ({ left: x - label / 2, top: y + size / 2, right: x + label / 2, bottom: y + size / 2 + words, gap: FINGER }));
  return { page, pages, first, points, size, label, line, back, on, dots, buttons, names };
}

/** A smooth curve through all points, for the `d` of an SVG path. */
export function curveThrough(points: Point[]): string {
  if (points.length === 0) return '';
  const at = (i: number) => points[clamp(i, 0, points.length - 1)];
  const parts = [`M${points[0].x} ${points[0].y}`];
  for (let i = 0; i < points.length - 1; i++) {
    const [before, from, to, after] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = { x: from.x + (to.x - before.x) / 6, y: from.y + (to.y - before.y) / 6 };
    const c2 = { x: to.x - (after.x - from.x) / 6, y: to.y - (after.y - from.y) / 6 };
    parts.push(`C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${to.x} ${to.y}`);
  }
  return parts.join('');
}

/** Something that stands in the way, measured from the corner of the path. */
export interface Obstacle {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** How near to it the middle of a discovery may lie. Without it, as near as to the edge of the path. */
  gap?: number;
}

/**
 * Places small discoveries near where they belong without hiding them behind stops, names,
 * buttons or the companion: each one moves to the closest free spot. Where a small screen has no
 * room for that, they come closer to each other and to the rest, and a finger still finds them.
 */
export function freeSpots(wanted: Point[], taken: Point[], distance: number, width: number, height: number, margin: number, obstacles: readonly Obstacle[] = []): Point[] {
  const placed: Point[] = [];
  for (const spot of wanted) {
    const start = { x: clamp(spot.x, margin, width - margin), y: clamp(spot.y, margin, height - margin) };
    const isFree = (point: Point, share: number) =>
      point.x >= margin && point.x <= width - margin && point.y >= margin && point.y <= height - margin &&
      taken.every((other) => Math.hypot(other.x - point.x, other.y - point.y) >= distance * share) &&
      !obstacles.some(({ left, top, right, bottom, gap = margin }) => point.x > left - gap * share && point.x < right + gap * share && point.y > top - gap * share && point.y < bottom + gap * share) &&
      placed.every((other) => Math.hypot(other.x - point.x, other.y - point.y) >= margin * 2 * share);
    const closest = (share: number): Point | undefined => {
      if (isFree(start, share)) return start;
      for (let radius = 16; radius < Math.max(width, height); radius += 16) {
        for (let step = 0; step < 16; step++) {
          const angle = (step / 16) * Math.PI * 2;
          const point = { x: start.x + Math.cos(angle) * radius, y: start.y + Math.sin(angle) * radius };
          if (isFree(point, share)) return point;
        }
      }
    };
    placed.push(closest(1) ?? closest(0.6) ?? start);
  }
  return placed.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) }));
}

/** Where a spot of a picture is, when the picture covers a box and is centred in it. */
export function spotIn(box: { width: number; height: number }, picture: { width: number; height: number }, spot: Point): Point {
  const scale = Math.max(box.width / picture.width, box.height / picture.height);
  return {
    x: (box.width - picture.width * scale) / 2 + spot.x * picture.width * scale,
    y: (box.height - picture.height * scale) / 2 + spot.y * picture.height * scale,
  };
}
