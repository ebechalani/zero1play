/** Letters, numbers and playthings that the signs of the games are made of. */
import { bar, box, circle, cut, line, move, path, poly, polar, arc, scale, turn, type Point, type Shape } from './shape.ts';

/* ---------- letters and numbers ---------- */

/** A figure 9 wide and 16 tall. (x, y) is its upper left corner. They are made of several strokes, so they cannot be cut out. */
const FIGURES = {
  A: [...line([[-0.4, 14], [4.5, 2], [9.4, 14]], 4), ...bar(2.2, 10.2, 6.8, 10.2, 3.2)],
  B: [
    ...path('M2 0H5.2A4.5 4.5 0 0 1 8 8A4.6 4.6 0 0 1 5.4 16H2A2 2 0 0 1 0 14V2A2 2 0 0 1 2 0Z'),
    ...cut(bar(4.5, 4.7, 5, 4.7, 2.3), bar(4.5, 11.1, 5.2, 11.1, 2.5)),
  ],
  C: arc(5.6, 8, 5.4, -48, -312, 4),
  1: line([[2.2, 4.8], [6, 2], [6, 14]], 4),
  2: [...arc(4.6, 5.4, 3.4, 192, 398, 4), ...line([[7.3, 7.5], [2, 14], [8, 14]], 4, 0.4)],
  3: [...arc(4.4, 5.1, 3.1, 205, 450, 3.9), ...arc(4.4, 10.9, 3.1, -90, 155, 3.9)],
} satisfies Record<string, Shape>;

export const figure = (sign: keyof typeof FIGURES, x: number, y: number, k = 1): Shape => move(scale(FIGURES[sign], k, 0, 0), x, y);

/* ---------- playthings ---------- */

/** A ball or a marble with the light from the upper left. */
export const ball = (cx: number, cy: number, r: number): Shape => [...circle(cx, cy, r), ...cut(arc(cx, cy, r * 0.56, 190, 256, Math.max(r * 0.26, 2.2)))];

/** A football: one patch in the middle and five near the edge. */
export function football(cx: number, cy: number, r: number): Shape {
  const patch = (x: number, y: number, size: number, angle: number, sides: number): Shape =>
    poly(Array.from({ length: sides }, (_, i): Point => polar(x, y, size, angle + (360 / sides) * i)), 0.5);
  const edge = [0, 1, 2, 3, 4].flatMap((i) => patch(...polar(cx, cy, r * 0.68, i * 72 - 54), r * 0.25, i * 72 - 54, 3));
  return [...circle(cx, cy, r), ...cut(patch(cx, cy, r * 0.36, -90, 5), edge)];
}

/** A drop with its tip up. (cx, cy) is the middle of the round part. */
export const drop = (cx: number, cy: number, r: number, height = r * 2): Shape => bar(cx, cy, cx, cy - height + 1.6, r * 2, 3.2);

/** The knight of a chess set looks to the left. */
export const knight: Shape = [
  ...path(
    'M36.4 36.4C38.6 24 37.4 9.6 23.8 7.4L22.6 4.2Q21.4 2.6 20 4.2L18 8.2C13.8 10 12.2 13.2 10.4 16.8L7.2 21.2Q6 23 7.2 25L8.8 27.6Q10 29.2 12 28.6L16.2 27C18.6 26 20.6 26 22.8 25C22.2 29 14.4 30.4 13.4 36.4Z',
  ),
  ...cut(circle(18.8, 15.4, 2.1)),
];

/** A plane seen from above that flies to the upper right. */
export function plane(cx: number, cy: number, k = 1): Shape {
  const shape: Shape = [
    ...bar(0, -17, 0, 17, 8, 5),
    ...poly([[0, -8], [20.5, 5.6], [20.5, 11], [0, 5.4], [-20.5, 11], [-20.5, 5.6]], [2, 2.2, 2.2, 2, 2.2, 2.2]),
    ...poly([[0, 10.4], [8.6, 16.4], [8.6, 20.6], [0, 18.4], [-8.6, 20.6], [-8.6, 16.4]], [1, 1.6, 1.6, 1, 1.6, 1.6]),
  ];
  return move(turn(scale(shape, k, 0, 0), 45, 0, 0), cx, cy);
}

/** One quarter of a jigsaw picture. Turned by 90 degrees around the middle, it becomes the next one. */
export const quarter: Shape = path(
  'M9 3.5H23.2V10.35A5 5 0 1 1 23.2 16.35V23.2H19.5A6.6 6.6 0 1 0 7.2 23.2H3.5V9A5.5 5.5 0 0 1 9 3.5Z',
);

/** A map pin with a hole. (x, y) is its point, `r` the radius of its head. */
export const pin = (x: number, y: number, r: number): Shape => [...bar(x, y - r * 2, x, y - 1.2, r * 2, 2.4), ...cut(circle(x, y - r * 2, r * 0.42))];

/** A line that waves along the page. */
export function wave(from: number, to: number, y: number, height: number, length: number, width: number): Shape {
  const count = Math.ceil((to - from) / 1.5);
  return line(Array.from({ length: count + 1 }, (_, i): Point => {
    const x = from + ((to - from) * i) / count;
    return [x, waveAt(x - from, y, height, length)];
  }), width);
}
export const waveAt = (along: number, y: number, height: number, length: number) => y - Math.sin((along / length) * Math.PI * 2) * height;

/** A conical flask, half full. (cx, top) is the middle of its mouth. */
export function flask(cx: number, top: number, k = 1): Shape {
  const glass = poly([[-5.4, 2], [5.4, 2], [5.4, 13], [15.8, 31.6], [-15.8, 31.6], [-5.4, 13]], [1, 1, 3, 5, 5, 3]);
  const air = poly([[-1.9, 6.4], [1.9, 6.4], [1.9, 14], [5.6, 20.4], [-5.6, 20.4], [-1.9, 14]], [0.8, 0.8, 2, 0.8, 0.8, 2]);
  return move(scale([...glass, ...bar(-6.4, 2.2, 6.4, 2.2, 4.4), ...cut(air, circle(-3.4, 25.6, 1.8), circle(4, 26.4, 1.4))], k, 0, 0), cx, top);
}

/** A bulb that hangs upright. (cx, cy) is the middle of its glass. */
export const bulb = (cx: number, cy: number, r: number): Shape => [...circle(cx, cy, r), ...box(cx - r * 0.5, cy + r * 0.7, r, r * 0.95, r * 0.26)];

/** Three fruits in a bowl. (cx, y) is the middle of its rim. */
export const fruitBowl = (cx: number, y: number) => ({
  fruits: [...circle(cx - 5, y - 1.6, 4.7), ...circle(cx + 5, y - 1.6, 4.7), ...circle(cx, y - 10.2, 4.7)],
  bowl: path(`M${cx - 8.8} ${y}H${cx + 8.8}Q${cx + 10.6} ${y} ${cx + 10.4} ${y + 1.8}C${cx + 9.6} ${y + 9} ${cx + 5.6} ${y + 13} ${cx} ${y + 13}C${cx - 5.6} ${y + 13} ${cx - 9.6} ${y + 9} ${cx - 10.4} ${y + 1.8}Q${cx - 10.6} ${y} ${cx - 8.8} ${y}Z`),
});

/** A car seen from the side. (x, y) is its upper left corner; it is 28 wide and 17 tall. */
export const car = (x: number, y: number): Shape => [
  ...move(path('M7.6 1.6Q8.6 0 10.4 0H17.4Q19 0 20 1.4L23.2 6H24Q28 6 28 10V11.4Q28 13.6 25.8 13.6H2.2Q0 13.6 0 11.4V9Q0 6 3 6H4.8Z'), x, y),
  ...cut(move(poly([[9, 6.4], [10.6, 2.8], [12.6, 2.8], [12.6, 6.4]], 0.6), x, y), move(poly([[15.2, 6.4], [15.2, 2.8], [17.4, 2.8], [19.6, 6.4]], 0.6), x, y)),
  ...circle(x + 7.2, y + 13.4, 3.8),
  ...circle(x + 20.8, y + 13.4, 3.8),
];

/** A leaf with a rib. It points to the upper right, (cx, cy) is its middle. */
export const leaf = (cx: number, cy: number, k = 1): Shape =>
  move(scale([...path('M9 -9C10.4 2 6 8.6 -2 8.4C-7.6 8.2 -9.6 3.6 -8 -0.8C-5.6 -7 1 -8.6 9 -9Z'), ...cut(bar(-3.4, 3.6, 3.4, -3.4, 2.4))], k, 0, 0), cx, cy);

/** Tiles of one size in rows and columns, with their places counted from 0. */
export const tiles = (cells: readonly (readonly [col: number, row: number])[], x: number, y: number, size: number, pitch: number, r: number): Shape =>
  cells.flatMap(([col, row]) => box(x + col * pitch, y + row * pitch, size, size, r));
