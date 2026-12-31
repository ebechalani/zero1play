// Where everything in a world stands on the screens of children. The path itself is laid by the
// app, so that a discovery is shown here exactly where children find it.
import { freeSpots, layPage, partsOf, spotIn, type Obstacle, type Point, type TrailRoom } from '@zero1/player/world/trail.ts';

export type { Point };
interface Size {
  width: number;
  height: number;
}
export interface Box extends Size {
  left: number;
  top: number;
}

/** The devices children play on, from the most to the least room. */
export const SCREENS = {
  computer: { width: 1366, height: 768 },
  tablet: { width: 1024, height: 768 },
  phone: { width: 390, height: 844 },
} as const satisfies Record<string, Size>;
export type ScreenId = keyof typeof SCREENS;
export const SCREEN_IDS = Object.keys(SCREENS) as ScreenId[];

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Everything here is measured in the pixels of the screen, from its upper left corner. */
export interface Layout {
  screen: Size;
  isNarrow: boolean;
  head: number;
  path: Box;
  guide: Box;
  /** How far the companion stands from the edge. */
  inset: number;
  friend: Box;
  page: number;
  pages: number;
  /** The stops on this page. */
  first: number;
  points: Point[];
  stop: number;
  /** Width of the name below a stop. */
  label: number;
  /* All the rest is measured from the corner of the path. */
  /** For the `d` of the dotted line. */
  line: string;
  /** The arrows to the other parts of a long path, and the row with a dot for each part. */
  back: Point | null;
  on: Point | null;
  dots: number | null;
  buttons: Obstacle[];
  names: Obstacle[];
}

export const pagesOn = (screen: Size, games: number) => {
  return partsOf(games, roomOf(frameOf(screen, false), false)).pages;
};
const roomOf = ({ path: { left, top, width, height }, friend, inset }: Pick<Layout, 'path' | 'friend' | 'inset'>, rtl: boolean): TrailRoom => {
  const reach = friend.top < top + height ? Math.max(0, inset + friend.width - left) : 0;
  return { width, height, before: left, after: left, rtl, friend: reach };
};

/** The parts of the screen: the same sums as in world.css and screen-head.css of the app. */
function frameOf(screen: Size, rtl: boolean) {
  const { width, height } = screen;
  const isNarrow = width < 640;
  const head = isNarrow ? 148 : 90;
  const guide = clamp(height * 0.17, 104, 160);
  const margin = clamp(width * 0.07, 8, 112);
  const inset = clamp(width * 0.03, 12, 40);
  const tall = isNarrow ? Math.min(136, width * 0.34) : clamp(height * 0.27, 144, 272);
  const wide = tall * 0.8;
  return {
    screen, isNarrow, head, inset,
    // The app reads the size of its path in whole pixels.
    path: { left: margin, top: head, width: Math.round(width - 2 * margin), height: Math.round(height - head - guide) },
    guide: { left: 0, top: height - guide, width, height: guide },
    friend: { left: rtl ? width - inset - wide : inset, top: height - 8 - tall, width: wide, height: tall },
  };
}

export function layoutOf(screen: Size, games: number, page: number, rtl: boolean): Layout {
  const frame = frameOf(screen, rtl);
  const { left, top } = frame.path;
  const { points, size, ...part } = layPage(games, page, roomOf(frame, rtl));
  return { ...frame, ...part, stop: size, points: points.map(({ x, y }) => ({ x: x + left, y: y + top })) };
}

/** A discovery keeps this distance from the edges of the path. Two of them keep twice as much from each other. */
export const MARGIN = 40;
/** How near the middle of a discovery may come to the middle of a stop. */
export const reachOf = (layout: Layout) => layout.stop * 0.62 + 44;

/** Where a spot of the background is on the screen, and the other way round. */
export const onScreen = ({ screen }: Layout, picture: Size, spot: Point): Point => spotIn(screen, picture, spot);
export function onPicture({ screen }: Layout, picture: Size, { x, y }: Point): Point {
  const scale = Math.max(screen.width / picture.width, screen.height / picture.height);
  const [width, height] = [picture.width * scale, picture.height * scale];
  // Only what can be seen of the picture, so that nothing gets lost beyond the edge.
  const share = (at: number, whole: number, room: number) => clamp((clamp(at, 0, room) - (room - whole) / 2) / whole, 0, 1);
  return { x: round(share(x, width, screen.width)), y: round(share(y, height, screen.height)) };
}
const round = (share: number) => Math.round(share * 1000) / 1000;

/** Where the app shows the discoveries: each at the free place that is closest to its own. */
export function shownAt(layout: Layout, picture: Size, spots: readonly Point[]): Point[] {
  const { path, friend, points, buttons, names } = layout;
  const local = ({ x, y }: Point) => ({ x: x - path.left, y: y - path.top });
  const { x: left, y: top } = local({ x: friend.left, y: friend.top });
  const companion = { left, top, right: left + friend.width, bottom: top + friend.height };
  return freeSpots(spots.map((spot) => local(onScreen(layout, picture, spot))), points.map(local), reachOf(layout), path.width, path.height, MARGIN, [companion, ...buttons, ...names]).map(({ x, y }) => ({ x: x + path.left, y: y + path.top }));
}

/** Why a discovery cannot stay in its place. */
export type Reason = 'cut' | 'words' | 'game' | 'companion' | 'button' | 'near';
/** Nobody notices a smaller step. */
const STEP = 14;

/** What keeps a spot from being free. `before` are the discoveries that chose their place earlier. */
export function whatIsAt(layout: Layout, picture: Size, spot: Point, before: readonly Point[]): Reason | null {
  const { path, friend, points, buttons, names } = layout;
  const wanted = onScreen(layout, picture, spot);
  const x = clamp(wanted.x, path.left + MARGIN, path.left + path.width - MARGIN);
  const y = clamp(wanted.y, path.top + MARGIN, path.top + path.height - MARGIN);
  if (Math.abs(wanted.x - x) > STEP) return 'cut';
  if (points.some((point) => Math.hypot(point.x - x, point.y - y) < reachOf(layout) - STEP)) return 'game';
  if (x > friend.left - MARGIN + STEP && x < friend.left + friend.width + MARGIN - STEP && y > friend.top - MARGIN + STEP) return 'companion';
  const isOn = ({ left, top, right, bottom, gap = MARGIN }: Obstacle) => {
    const reach = gap - STEP;
    return x > path.left + left - reach && x < path.left + right + reach && y > path.top + top - reach && y < path.top + bottom + reach;
  };
  if (buttons.some(isOn)) return 'button';
  if (names.some(isOn)) return 'game';
  if (Math.abs(wanted.y - y) > STEP) return 'words';
  return before.some((other) => Math.hypot(...minus(onScreen(layout, picture, other), { x, y })) < MARGIN * 2 - STEP) ? 'near' : null;
}
const minus = (a: Point, b: Point) => [a.x - b.x, a.y - b.y] as const;

/** Every page of the path on a screen, for both directions of reading. */
const layoutsOn = (id: ScreenId, games: number): Layout[] =>
  [false, true].flatMap((rtl) => Array.from({ length: pagesOn(SCREENS[id], games) }, (_, page) => layoutOf(SCREENS[id], games, page, rtl)));

export type Trouble = Partial<Record<ScreenId, Reason>>;

/** The screens on which a discovery has to give way, and to what. */
export function troubleWith(spots: readonly Point[], index: number, games: number, picture: Size, screens: readonly ScreenId[] = SCREEN_IDS): Trouble {
  const trouble: Trouble = {};
  for (const id of screens) {
    for (const layout of layoutsOn(id, games)) trouble[id] ??= whatIsAt(layout, picture, spots[index], spots.slice(0, index)) ?? undefined;
    if (!trouble[id]) delete trouble[id];
  }
  return trouble;
}

const GRID = 48;
/** As much further as this, in widths of the picture, a place may be that is free on phones as well. */
const DETOUR = 0.12;
/** The nearest place that is free on the large screens, and on phones too when there is one close by. */
export function freePlace(from: Point, others: readonly Point[], games: number, picture: Size): Point {
  const away = (spot: Point, other: Point) => Math.hypot((spot.x - other.x) * picture.width, (spot.y - other.y) * picture.height);
  const places = Array.from({ length: (GRID + 1) ** 2 }, (_, i): Point => ({ x: round((i % (GRID + 1)) / GRID), y: round(Math.floor(i / (GRID + 1)) / GRID) })).sort((a, b) => away(a, from) - away(b, from));
  const [computer, tablet, phone] = SCREEN_IDS.map((id) => layoutsOn(id, games));
  const isFreeOn = (layouts: readonly Layout[]) => (spot: Point) => layouts.every((layout) => !whatIsAt(layout, picture, spot, others));
  for (const layouts of [[...computer, ...tablet], computer, computer.slice(0, 1)]) {
    const free = places.filter(isFreeOn(layouts));
    if (free.length === 0) continue;
    const best = free.find(isFreeOn(phone));
    return best && away(best, from) - away(free[0], from) < DETOUR * picture.width ? best : free[0];
  }
  // The picture is full. The best that is left is far from all others, and the app makes room.
  const nearest = (spot: Point) => Math.min(...others.map((other) => away(spot, other)));
  return places.reduce((best, spot) => (nearest(spot) > nearest(best) ? spot : best));
}
