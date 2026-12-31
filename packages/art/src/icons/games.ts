/** One sign for every kind of game that has a board, a machine or a tool of its own. */
import { cloud, cross, icon, pencil, person, question, slice, star } from './parts.ts';
import { arc, around, bar, box, circle, cut, flip, inset, line, move, path, pen, poly, polar, ring, scale, turn, type Point, type Shape } from './shape.ts';
import { ball, bulb, car, drop, figure, flask, football, fruitBowl, knight, leaf, pin, plane, quarter, tiles, wave, waveAt } from './toys.ts';

type Cell = readonly [col: number, row: number];
/** The places of a board where a drawing in text has a certain letter. */
const cells = (rows: string[], sign: string): Cell[] => rows.flatMap((row, y) => [...row].flatMap((letter, x) => (letter === sign ? [[x, y] as const] : [])));

const four = [0, 1, 2, 3].flatMap((row) => [0, 1, 2, 3].map((col): Cell => [col, row]));
const slot = ([col, row]: Cell, r: number): Shape => circle(9.6 + col * 9.6, 9.6 + row * 9.6, r);

/** A pencil stands where the solid line ends. */
const traced = { x: 23.6, y: waveAt(19, 36, 5, 21) };

/** The same number for you and for me. */
const [left, right] = [fruitBowl(13, 27.4), fruitBowl(35, 27.4)];

const starDots = Array.from({ length: 10 }, (_, i): Point => polar(24, 26, i % 2 ? 9.4 : 19, i * 36 - 90));

/** The seven pieces of a tangram on a board of 4 x 4. */
const tangram = (
  [[[0, 0], [2, 2], [0, 4]], [[0, 0], [4, 0], [2, 2]], [[4, 0], [4, 2], [3, 1]], [[2, 2], [3, 1], [4, 2], [3, 3]], [[4, 4], [2, 4], [4, 2]], [[2, 2], [3, 3], [1, 3]], [[0, 4], [1, 3], [3, 3], [2, 4]]] as Point[][]
).map((points) => poly(inset(points.map(([x, y]): Point => [3 + x * 10.5, 3 + y * 10.5]), 0.9), 0.9));

/** The lower part of both pictures that differ in one thing. */
const hills = path('M2 34.6L7.6 27.4Q9 25.6 10.6 27.4L14.6 32L16.4 30Q18 28.4 19.4 30L23 34V37Q23 42 18 42H7Q2 42 2 37Z');

const pixels = ['.#.#.', '#####', '#####', '.###.', '..#..'];
const gear: Shape = [...circle(0, 0, 10.4), ...around(box(-3, -14, 6, 8, [2, 2, 0, 0]), 8, 0, 0), ...cut(circle(0, 0, 4))];

/** Half of a balance: a pan on two cords. */
const pan = { bowl: path('M2.6 29.4H19.4Q20.6 29.4 20.4 30.6C19.6 35.2 15.8 38 11 38C6.2 38 2.4 35.2 1.6 30.6Q1.4 29.4 2.6 29.4Z'), cords: [...bar(11, 12, 4.4, 30, 2.8), ...bar(11, 12, 17.6, 30, 2.8)] };

export const games = {
  'line-up': () => icon(
    [0, 1, 2, 3].map((i) => slot([i, 3 - i], 4.2)),
    [box(3.5, 3.5, 41, 41, 9), ...four.filter(([col, row]) => col + row !== 3).map((cell) => cut(slot(cell, 3.3)))],
  ),
  'last-marble': () => icon([ball(33, 32.4, 11.6)], [ball(11, 11.4, 7.4), ball(28, 10.6, 7.4), ball(11, 28.6, 7.4)]),
  mill: () => icon(
    [circle(8, 8, 6), circle(24, 8, 6), circle(40, 8, 6), circle(8, 40, 4.4), circle(40, 40, 4.4), circle(24, 31, 4.4)],
    [box(6, 6, 36, 36, 2), cut(box(10, 10, 28, 28, 1)), box(15, 15, 18, 18, 1.5), cut(box(19, 19, 10, 10, 0.6)), bar(24, 8, 24, 16, 4), bar(24, 32, 24, 40, 4), bar(8, 24, 16, 24, 4), bar(32, 24, 40, 24, 4)],
  ),
  mancala: () => icon(
    [box(2, 9, 44, 30, 13), cut(bar(8.8, 20, 8.8, 28, 6.8)), cut(bar(39.2, 20, 39.2, 28, 6.8)), ...[17.2, 24, 30.8].flatMap((x) => [18.4, 29.6].map((y) => cut(circle(x, y, 2.9))))],
    [box(4, 14, 9, 20, 3), box(35, 14, 9, 20, 3)],
  ),
  draughts: () => icon(
    [circle(30, 30, 14), cut(ring(30, 30, 9.6, 2.8))],
    [box(2.6, 2.6, 41.6, 41.6, 6), ...four.filter(([col, row]) => (col + row) % 2 === 1).map(([col, row]) => cut(box(4.6 + col * 9.6, 4.6 + row * 9.6, 9, 9, 1.4)))],
  ),
  chess: () => icon([knight], [box(9.4, 34, 29.2, 10.4, 4.6)]),
  football: () => icon(
    [pen(5.4, 38.6, -90, [27, [4, 90], 29.2, [4, 90], 27], 5), football(24, 31.6, 11.8)],
    [...[14.4, 24, 33.6].map((x) => bar(x, 9, x, 37, 2.4)), ...[17, 26, 35].map((y) => bar(6, y, 42, y, 2.4))],
  ),
  balance: () => icon(
    [ball(15.4, 14.4, 9.6), poly([[2.6, 28.4], [45.4, 36], [45.4, 42.6], [2.6, 35]], 2.8)],
    [poly([[10, 11.4], [39.6, 16.6], [45.4, 37], [2.6, 29.4]], 2.4), cut(circle(33, 25.4, 6.4, 4))],
  ),
  typing: () => icon([box(3.5, 3.5, 41, 41, 10), cut(box(9, 6.5, 30, 28, 7)), figure('A', 17, 10, 1.3)], [box(8, 5.5, 32, 30, 7)]),
  pointer: () => icon(
    [poly([[17, 18], [44.6, 29.4], [33, 33.4], [28.8, 45.4]], [2.6, 2.6, 1.4, 2.6])],
    [-180, -135, -90, -225, -45].map((angle) => bar(...polar(16, 17, 7.8, angle), ...polar(16, 17, 12.4, angle), 4.2)),
  ),
  trace: () => icon(
    [wave(4.6, traced.x, 36, 5, 21, 5), pencil(traced.x, traced.y, 27, 10).main],
    [pencil(traced.x, traced.y, 27, 10).soft, circle(31.4, 41.4, 2.8), circle(38.4, 41, 2.8), circle(43.6, 36, 2.8)],
  ),
  letters: () => icon(
    [figure('A', 8.4, 5.4, 0.98), figure('B', 30.8, 5.4, 0.98), figure('C', 8, 27.8, 0.98)],
    [box(3, 3, 20, 20, 5.5), box(25, 3, 20, 20, 5.5), box(3, 25, 20, 20, 5.5), box(25, 25, 20, 20, 5.5), cut(box(28.4, 28.4, 13.2, 13.2, 2.6))],
  ),
  order: () => icon(
    [circle(7.6, 34, 4), circle(19.4, 24.4, 5.8), bar(19.4, 26, 19.4, 38, 4), circle(35.4, 13.4, 9.8), bar(35.4, 20, 35.4, 38, 4.8)],
    [bar(5, 41, 43, 41, 5.4)],
  ),
  flight: () => icon([plane(27, 20.4, 0.94)], [cloud(3, 24.6, 0.64)]),
  quiz: () => icon([box(4.5, 3.5, 39, 26, 8), cut(question(24, 16, 0.58)), box(4.5, 33, 18, 11.5, 5.7)], [box(25.5, 33, 18, 11.5, 5.7)]),
  dots: () => icon(starDots.map(([x, y], i) => circle(x, y, i % 2 ? 3.2 : 4)), [line([...starDots.slice(2), starDots[0]], 3)]),
  sums: () => icon([box(3.5, 9, 20, 30, 7), cut(cross(13.5, 24, 6.8, 4.6)), bar(30.4, 19.6, 38.6, 19.6, 4.6), bar(30.4, 28.4, 38.6, 28.4, 4.6)], [box(25, 9, 19.5, 30, 7)]),
  columns: () => icon([figure(1, 17, 3, 0.95), figure(2, 31, 3, 0.95), figure(3, 31, 21, 0.95), bar(6, 42.4, 42, 42.4, 4.8)], [cross(12, 28.6, 6.6, 4.6)]),
  'number-hunt': () => icon(
    [turn([...ring(17.6, 15.6, 14, 4, 5.8), ...bar(30, 15.6, 43.4, 15.6, 5)], -24, 17.6, 15.6), figure(3, 16.4, 24, 1.08)],
    [turn(path('M4.6 15.6H30.6C31.4 28 29 44.6 17.6 44.6C6.2 44.6 3.8 28 4.6 15.6Z'), -13, 17.6, 15.6)],
  ),
  reach: () => icon(
    [bar(36, 6, 36, 22, 4), poly([[34.6, 4], [20, 9], [34.6, 14.6]], [1, 2, 1]), circle(9.4, 26, 5)],
    [path('M4 36.4Q4 33.4 7 33.4H16V29.4Q16 26.4 19 26.4H29V24Q29 21 32 21H41Q44 21 44 24V40Q44 44 40 44H8Q4 44 4 40Z')],
  ),
  fractions: () => icon([slice(22, 26, 18.4, 2, 88), slice(22, 26, 18.4, 92, 178), slice(22, 26, 18.4, 182, 268)], [slice(26, 22, 18.4, -88, -2)]),
  share: () => icon([left.fruits, right.fruits, bar(8.6, 42, 17.4, 42, 4.6), bar(30.6, 42, 39.4, 42, 4.6)], [left.bowl, right.bowl]),
  compare: () => icon([line([[18.4, 12.6], [30, 24], [18.4, 35.4]], 6.8)], [...[11, 24, 37].map((y) => circle(8, y, 5.4)), circle(40.2, 24, 5.4)]),
  'number-line': () => icon([bar(4.6, 37, 43.4, 37, 5.2), pin(35, 31, 8.4)], [9, 22, 35].map((x) => bar(x, 31.6, x, 42.4, 5))),
  jigsaw: () => icon([quarter], [90, 180, 270].map((angle) => turn(quarter, angle))),
  tangram: () => icon([tangram[0], tangram[2], tangram[4], tangram[5]], [tangram[1], tangram[3], tangram[6]]),
  differences: () => icon(
    [circle(8.8, 15, 3.8), hills, ring(33.4, 15.6, 7.6, 3.4), move(hills, 23, 0)],
    [box(2, 6, 21, 36, 5), box(25, 6, 21, 36, 5)],
  ),
  traffic: () => icon([car(4, 15.4)], [box(36, 4, 8.8, 27, 3.6), box(4, 3.4, 28, 8.8, 3.6), box(4, 36.4, 40.8, 8.8, 3.6)]),
  sudoku: () => icon(
    [circle(10.4, 10.4, 4.2), star(24, 24.4, 4.4), circle(37.6, 24, 4.2), box(20, 6.6, 8, 8, 1.6), box(6.6, 33.6, 8, 8, 1.6), star(37.6, 38, 4.4)],
    [tiles([0, 1, 2].flatMap((row) => [0, 1, 2].map((col): Cell => [col, row])), 3.5, 3.5, 12.8, 14.1, 3.4)],
  ),
  tower: () => icon([bar(19, 14.4, 29, 14.4, 8), bar(14, 24, 34, 24, 8), bar(9, 33.6, 39, 33.6, 8)], [bar(24, 5.4, 24, 38, 5), bar(5.4, 42, 42.6, 42, 5)]),
  lights: () => icon(
    [bulb(13, 13.2, 5.6), bulb(35, 36, 5.6), ...[[13, 13.2], [35, 36]].flatMap(([x, y]) => [-180, -135, -90, -45, 0].map((angle) => bar(...polar(x, y, 8.6, angle), ...polar(x, y, 10, angle), 2.5)))],
    [bulb(35, 13.2, 5.6), bulb(13, 36, 5.6)],
  ),
  'map-colors': () => icon(
    [path('M4 11Q4 7 8 7.4L20 5L21.4 13.4L18.4 21.4L4 23.4Z'), path('M22 24.4L31 22.6L42 26L40.4 35L43 41.4Q41 44 37 43L27 41.4L28 33Z')],
    [path('M23 5.4L31 8.4L41 4.4Q44.6 4.4 44.4 8.4L42 15L44 23.2L31.4 19.4L22 21.4L24.8 13.4Z'), path('M4.4 26.6L19 24.6L24.6 33.4L23.6 40.6L14 43.6L10 41L6.4 41.4Q3 39 5.4 34.6Z')],
  ),
  train: () => icon(
    [box(17, 20, 27, 14, 5), box(17, 9, 13, 20, 3.6), cut(box(20.6, 12.6, 5.8, 6.4, 1.6)), bar(37.4, 13.4, 37.4, 22, 5.4, 4), circle(23, 37.4, 5.6), circle(37.6, 37.4, 5.6), circle(8, 38.4, 4.4)],
    [box(2.6, 20, 12, 15, 3.4), bar(12, 32, 20, 32, 3)],
  ),
  'odd-one-out': () => icon([star(34.8, 35.4, 9.6)], [circle(13.2, 13.2, 8.8), circle(34.8, 13.2, 8.8), circle(13.2, 34.8, 8.8)]),
  maze: () => icon([
    line([[15, 24], [15, 6], [42, 6], [42, 42], [33, 42], [33, 24]], 4.6),
    line([[24, 42], [6, 42], [6, 6]], 4.6),
    line([[15, 33], [24, 33], [24, 15], [33, 15]], 4.6),
  ]),
  mix: () => icon([path('M24 17.1L27.39 23A12 12 0 0 1 24 38.75A12 12 0 0 1 20.61 23Z')], [drop(17, 29, 12, 24), drop(31, 29, 12, 24)]),
  lab: () => icon([flask(17.4, 10.8, 1.02)], [move(scale(gear, 0.92, 0, 0), 33.4, 15)]),
  pilot: () => icon(
    [path('M10 23C10 13 16 5 24 5C32 5 38 13 38 23Q38 28 33 28H15Q10 28 10 23Z'), cut(circle(24, 16, 5)), bar(4.4, 42, 12, 42, 4.6), bar(36, 42, 43.6, 42, 4.6)],
    [bar(14, 26, 8.4, 41, 4.4), bar(34, 26, 39.6, 41, 4.4), turn(drop(24, 33, 5, 12), 180, 24, 33), circle(24, 16, 5)],
  ),
  scales: () => icon([bar(9, 10.4, 39, 10.4, 5), bar(24, 8, 24, 40, 5), circle(24, 8, 4.4), bar(15, 41.6, 33, 41.6, 5.6), pan.bowl, flip(pan.bowl)], [pan.cords, flip(pan.cords)]),
  paint: () => icon([turn([...bar(24, 2, 24, 18, 6, 8.6), ...path('M17 23H31C33 31 28.6 34.6 24 41C19.4 34.6 15 31 17 23Z')], 45, 24, 24)], [wave(6, 42, 40, 3, 20, 7)]),
  'grid-paint': () => icon([tiles(cells(pixels, '#'), 3.4, 3.4, 7.4, 8.45, 1.8)], [tiles(cells(pixels, '.'), 3.4, 3.4, 7.4, 8.45, 1.8)]),
  map: () => icon(
    [poly([[3, 9.4], [15.6, 4.6], [15.6, 38.6], [3, 43.4]], 2.4), poly([[32.4, 9.4], [45, 4.6], [45, 38.6], [32.4, 43.4]], 2.4), pin(24, 33, 5.6)],
    [poly([[17, 4.6], [31, 9.4], [31, 43.4], [17, 38.6]], 1)],
  ),
  treasure: () => icon(
    [box(4, 6, 40, 16, [13, 13, 1.5, 1.5]), box(19, 17.6, 10, 12.4, 4), cut(circle(24, 23.6, 2.2))],
    [box(4, 24, 40, 19, [1.5, 1.5, 6, 6])],
  ),
  discover: () => icon([ring(28, 19.6, 17.2, 4.8), bar(13.4, 34.2, 7.8, 39.8, 8.4), leaf(27.8, 19.8, 0.86)], [circle(28, 19.6, 13)]),
  clock: () => icon(
    [ring(24, 24, 21, 4.8), line([[24, 14.6], [24, 24], [30.4, 28]], 4.6), around(bar(24, 6, 24, 9, 2.8), 4)],
    [circle(24, 24, 17)],
  ),
  shop: () => icon(
    [path('M5.6 19H42.4Q45 19 44.4 21.6L40.4 39.6Q39.4 44 35 44H13Q8.6 44 7.6 39.6L3.6 21.6Q3 19 5.6 19Z'), ...[15, 24, 33].map((x) => cut(bar(x, 27, x + (24 - x) * 0.12, 36, 4)))],
    [arc(24, 19, 13.4, -180, 0, 5)],
  ),
  family: () => icon([person(11.6, 3, 0.52), person(36.4, 3, 0.52), person(24, 25.4, 0.48)], [bar(14, 16, 34, 16, 4), bar(24, 16, 24, 28, 4)]),
  where: () => icon(
    [box(2.6, 20.4, 28.6, 7.6, 2.6), box(5, 25, 23.8, 19, [0, 0, 5, 5]), cut(bar(13.4, 35.4, 20.4, 35.4, 3.6)), ball(38.4, 36.4, 7.6)],
    [circle(16.9, 15.4, 9.4)],
  ),
  circuit: () => icon(
    [box(11.6, 30.4, 23, 14, 4.4), cut(cross(23, 37.4, 3.8, 2.8)), bar(35.6, 37.4, 36.6, 37.4, 5.4), bulb(24, 11.6, 8.6), ...[8.6, 38].map((x) => bar(x, 11.6, x + 1.4, 11.6, 3.6))],
    [line([[24, 23.4], [6, 23.4], [6, 37.4], [14, 37.4]], 4.2), line([[24, 23.4], [43, 23.4], [43, 37.4], [35, 37.4]], 4.2)],
  ),
  crane: () => icon(
    [bar(12.4, 5.6, 12.4, 41, 6), bar(5, 13.6, 42.6, 13.6, 5.6), line([[12.4, 5], [36, 12.4]], 3), bar(5, 42, 20, 42, 5.4), box(27, 28.4, 17, 15.6, 4)],
    [bar(35.5, 13, 35.5, 23, 3), line([[29.6, 30], [35.5, 23], [41.4, 30]], 3)],
  ),
  codes: () => icon(
    [circle(10.6, 13, 4.4), bar(23.6, 13, 37.4, 13, 8.8), bar(10.6, 35, 16.6, 35, 8.8), circle(27.4, 35, 4.4), circle(37.4, 35, 4.4)],
    [box(2, 4, 44, 18, 6), box(2, 26, 44, 18, 6)],
  ),
  'secret-code': () => icon([box(4, 20, 40, 24, 8.5), ...[13, 24, 35].map((x) => cut(circle(x, 32, 4)))], [pen(14.6, 24, -90, [6.5, [9.4, 180], 6.5], 6.2), circle(24, 32, 4.4)]),
};
