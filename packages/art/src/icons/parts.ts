/** Pieces that several icons share, so that a person, a page or an arrow always looks the same. */
import { arc, bar, box, chain, circle, cut, inset, line, move, pen, poly, polar, scale, toPath, turn, type Point, type Shape } from './shape.ts';

/** A finished icon: the main shape, and an optional second tone that lies behind it. */
export interface Drawing {
  main: string;
  soft?: string;
}

export function icon(main: Shape[], soft: Shape[] = []): Drawing {
  return { main: toPath(main.flat()), ...(soft.length > 0 && { soft: toPath(soft.flat()) }) };
}

const degrees = (radians: number) => (radians * 180) / Math.PI;

/* ---------- arrows ---------- */

/** A solid arrow head: a triangle with round corners. (x, y) is the middle of its base. */
export function head(x: number, y: number, angle: number, width = 21, length = 13, r = 2.7): Shape {
  const wing = width / 2 - r;
  const slope = degrees(Math.atan2(wing, length - 2 * r));
  const outline = chain([
    [r, -wing, r, 180, 270 + slope],
    [length - r, 0, r, slope - 90, 90 - slope],
    [r, wing, r, 90 - slope, 180],
  ]);
  return turn(move(outline, x, y), angle, x, y);
}

/** A straight arrow from its very end to its very tip. */
export function arrow(x1: number, y1: number, x2: number, y2: number, width = 7, wings = width * 3, length = wings * 0.6): Shape {
  const angle = degrees(Math.atan2(y2 - y1, x2 - x1));
  const [sx, sy] = polar(x1, y1, width / 2, angle);
  const [hx, hy] = polar(x2, y2, -length, angle);
  const [ex, ey] = polar(hx, hy, 1, angle);
  return [...bar(sx, sy, ex, ey, width), ...head(hx, hy, angle, wings, length, Math.min(3.4, width * 0.4))];
}

/** An arrow that follows a circle until its tip reaches the angle `to`. */
export function circling(cx: number, cy: number, r: number, from: number, to: number, width = 6, wings = width * 3.2, length = wings * 0.62): Shape {
  const way = Math.sign(to - from);
  const span = degrees(length / r);
  const base = to - way * span;
  const [x, y] = polar(cx, cy, r, base);
  return [...arc(cx, cy, r, from, base, width), ...head(x, y, base + way * (90 + span / 2), wings, length, width * 0.42)];
}

/** Back in time: a circle that runs backwards, with room for a sign in the middle. */
export const rewind = circling(26.7, 24, 15.2, 137, -198, 5.8, 18, 12);

/* ---------- signs ---------- */

/** A plus with round ends. `reach` is the length of an arm. */
export function cross(cx: number, cy: number, reach: number, width: number): Shape {
  const h = width / 2;
  const quarter: Point[] = [[-h, -h], [-h, -reach], [h, -reach]];
  const corners = [0, 90, 180, 270].flatMap((angle) => quarter.map(([x, y]) => spin(x, y, angle, cx, cy)));
  return poly(corners, corners.map((_, i) => (i % 3 === 0 ? 0.8 : h)));
}
const spin = (x: number, y: number, angle: number, cx: number, cy: number) => polar(cx, cy, Math.hypot(x, y), degrees(Math.atan2(y, x)) + angle);

export const tick = (cx: number, cy: number, size: number, width: number): Shape =>
  line([[cx - size * 0.92, cy + size * 0.06], [cx - size * 0.26, cy + size * 0.72], [cx + size * 0.94, cy - size * 0.68]], width);

/** A question mark: a hook and, below it, a small Zero. */
export const question = (cx: number, cy: number, k = 1): Shape =>
  move(scale([...pen(18, 17.6, -90, [[6, 225], 4.34, [4, -45], 0.8], 5.8), ...circle(24, 36.4, 3.5)], k), cx - 24, cy - 24);

/** A four-pointed sparkle. */
export function sparkle(cx: number, cy: number, r: number): Shape {
  const points = Array.from({ length: 8 }, (_, i) => polar(cx, cy, i % 2 ? r * 0.38 : r * 1.14, i * 45 - 90));
  return poly(points, points.map((_, i) => (i % 2 ? r * 0.32 : r * 0.15)));
}

/* ---------- star and heart ---------- */

const starPoints = (cx: number, cy: number, r: number): Point[] =>
  Array.from({ length: 10 }, (_, i) => polar(cx, cy, i % 2 ? r * 0.69 : r * 1.26, i * 36 - 90));

/** The plump star of the Zero1 world. `r` is about half its width. */
export function star(cx: number, cy: number, r: number): Shape {
  const points = starPoints(cx, cy, r);
  return poly(points, points.map((_, i) => (i % 2 ? r * 0.16 : r * 0.23)));
}

/** The hole that turns a star into an outline. */
export function starHole(cx: number, cy: number, r: number, width: number): Shape {
  const points = inset(starPoints(cx, cy, r), width);
  return cut(poly(points, points.map((_, i) => (i % 2 ? r * 0.16 + width * 0.4 : Math.max(r * 0.23 - width, r * 0.07)))));
}

/** Two Ones that lean together make a heart. `by` moves the edge inwards. */
export function heart(cx: number, cy: number, k = 1, by = 0): Shape {
  const [lobe, tip, x, y, tipY] = [10.4, 4.2, 14.4, 17.4, 37];
  // Directions, seen from the left lobe: where the straight side touches, and where the lobes meet.
  const side = degrees(Math.atan2(tipY - y, 24 - x) + Math.acos((lobe - tip) / Math.hypot(24 - x, tipY - y)));
  const notch = degrees(Math.acos((24 - x) / lobe));
  const notchY = y - Math.sqrt(lobe ** 2 - (24 - x) ** 2);
  const r = Math.max(tip - by, 1);
  const outline = chain([
    [24, tipY - (by + r - tip) / Math.sin((side * Math.PI) / 180), r, 180 - side, side],
    [x, y, lobe - by, side, 360 - notch],
    ...(by > 0 ? [[24, notchY, by, 180 - notch, notch] as [number, number, number, number, number]] : []),
    [48 - x, y, lobe - by, 180 + notch, 540 - side],
  ]);
  return move(scale(outline, k), cx - 24, cy - 24);
}

/** A slice of a Zero with soft corners, like the red part of a classroom timer. */
export function slice(cx: number, cy: number, r: number, from: number, to: number, corner = 1.4): Shape {
  const edge = degrees(Math.asin(corner / (r - corner)));
  const [ax, ay] = polar(cx, cy, r - corner, from + edge);
  const [bx, by] = polar(cx, cy, r - corner, to - edge);
  const [mx, my] = polar(cx, cy, corner / Math.sin(((to - from) * Math.PI) / 360), (from + to) / 2);
  return chain([
    [mx, my, corner, to + 90, from + 270],
    [ax, ay, corner, from - 90, from + edge],
    [cx, cy, r, from + edge, to - edge],
    [bx, by, corner, to - edge, to + 90],
  ]);
}

/* ---------- people ---------- */

/** Head and shoulders. (cx, top) is the crown of the head, `k` the size: 32 wide and 39 tall. */
export function person(cx: number, top: number, k = 1): Shape {
  return [...circle(cx, top + 9 * k, 9 * k), ...box(cx - 16 * k, top + 21 * k, 32 * k, 18 * k, [15 * k, 15 * k, 6 * k, 6 * k])];
}

/** A pointing hand. The finger tip is at (x, y); it is 36 k tall. */
export function hand(x: number, y: number, k = 1): Shape {
  const shape: Shape = [
    ...bar(4, 4, 4, 22, 8),
    ...bar(11.4, 15, 11.4, 22, 7.6),
    ...bar(18.6, 16.6, 18.6, 24, 7.4),
    ...bar(25.4, 19, 25.4, 25, 7),
    ...box(0, 17, 28.9, 19, [2, 2, 9.5, 9.5]),
    // The thumb runs smoothly into the heel of the hand.
    ...chain([[9.5, 26.5, 9.5, 90, 130], [-6.6, 20.6, 3.7, 130, 306], [4.4, 29, 4.5, 306, 306]]),
  ];
  return move(scale(shape, k, 4, 0), x - 4, y);
}

/* ---------- paper and tools ---------- */

/** A sheet of paper with its top right corner folded over. `solid` leaves out the corner, `flap` is the corner. */
export function page(x: number, y: number, w: number, h: number, fold = 12, r = 6.5) {
  const [right, bottom] = [x + w, y + h];
  return {
    sheet: poly([[x, y], [right - fold, y], [right, y + fold], [right, bottom], [x, bottom]], [r, 2, 2, r, r]),
    solid: poly([[x, y], [right - fold, y], [right - fold, y + fold], [right, y + fold], [right, bottom], [x, bottom]], [r, 1, 3.4, 1, r, r]),
    flap: poly([[right - fold + 1.6, y + 0.6], [right - 0.6, y + fold - 1.6], [right - fold + 1.6, y + fold - 1.6]], [1.4, 1.4, 2]),
  };
}

/** A pencil that writes at its lower left. (x, y) is the point of the lead. */
export function pencil(x: number, y: number, length: number, width = 11) {
  const h = width / 2;
  const tip = width * 1.12;
  const top = y - length;
  const tilted = (...shapes: Shape[]) => turn(shapes.flat(), 45, x, y);
  return {
    main: tilted(
      box(x - h, top + width * 0.78, width, length - tip - width * 0.78, 1),
      poly([[x - h * 0.42, y - tip * 0.42], [x + h * 0.42, y - tip * 0.42], [x, y]], [0.6, 0.6, 1.2]),
    ),
    soft: tilted(
      box(x - h, top, width, width * 0.6, [h * 0.8, h * 0.8, 0.6, 0.6]),
      poly([[x - h, y - tip - 1], [x + h, y - tip - 1], [x, y + 0.4]], [0.4, 0.4, 1.4]),
    ),
  };
}

/** A speech bubble with its tail at the lower left. */
export function bubble(x: number, y: number, w: number, h: number, r = 10, tail = 0.3): Shape {
  const tx = x + w * tail;
  return [...box(x, y, w, h, r), ...poly([[tx - 5, y + h - 6], [tx + 9, y + h - 6], [tx - 3.5, y + h + 8.5]], [1, 1, 2.4])];
}

/** A loudspeaker that faces right. */
export const speaker = (x: number): Shape =>
  poly([[x, 16.5], [x + 8, 16.5], [x + 19.5, 6], [x + 19.5, 42], [x + 8, 31.5], [x, 31.5]], [4, 1.5, 3.4, 3.4, 1.5, 4]);

/** A cloud is a cluster of Zeros on a One. */
export const cloud = (x: number, y: number, k = 1): Shape =>
  move(scale([...bar(9.5, 21, 30.5, 21, 18), ...circle(16, 13.5, 11.5), ...circle(27.5, 16.5, 8.6)], k, 0, 0), x, y);
