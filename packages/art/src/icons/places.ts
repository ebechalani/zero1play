/** The world of the child: worlds, people, rewards and lessons. */
import { bubble, circling, cross, heart, icon, pencil, person, question, slice, star, tick } from './parts.ts';
import { arc, around, bar, box, circle, cut, flip, line, move, path, poly, ring, scale, turn, type Point, type Shape } from './shape.ts';

/** A planet with a ring. The front of the ring runs between the two halves of the ball. */
function planet(cx: number, cy: number, k = 1): { ball: Shape; hoop: Shape } {
  const place = (shape: Shape) => move(scale(turn(shape, -22, 0, 0), k, 0, 0), cx, cy);
  return {
    ball: place(path('M-13.22 2.73A13.5 13.5 0 1 1 13.22 2.73A17.4 4.2 0 0 1 -13.22 2.73ZM-11.52 7.05A22.5 8.2 0 0 0 11.52 7.05A13.5 13.5 0 0 1 -11.52 7.05Z')),
    hoop: place([...circle(0, 0, 22.5, 8.2), ...cut(circle(0, 0, 17.4, 4.2))]),
  };
}
const world = planet(24, 25);
const mine = planet(22.8, 30.2, 0.92);

const jigsaw = path(
  'M10.4 14.4H17A5.6 5.6 0 1 1 23.6 14.4H30A4.4 4.4 0 0 1 34.4 18.8V25.2A5.6 5.6 0 1 1 34.4 31.8V38.6A4.4 4.4 0 0 1 30 43H23.6A5.6 5.6 0 1 0 17 43H10.4A4.4 4.4 0 0 1 6 38.6V31.8A5.6 5.6 0 1 0 6 25.2V18.8A4.4 4.4 0 0 1 10.4 14.4Z',
);

/** A player seen from the front, with room for a number on the shirt. */
const player = (cx: number): Shape => [...circle(cx, 10.6, 6.6), ...box(cx - 9.9, 19.6, 19.8, 24.4, [9.2, 9.2, 4.4, 4.4])];

const leaf = path('M22.5 13.4C18 9.2 11.6 7.6 5.6 8.2Q3.5 8.4 3.5 10.6V35Q3.5 37.2 5.6 37C11.8 36.6 17.6 38 22.5 41.8Z');

/** The chequered flag: a 4 by 3 board that ripples in the wind. */
const board = (() => {
  const [left, top, size] = [10.4, 7.6, 8.4];
  const lift = (x: number) => Math.sin(((x - left) / (size * 4)) * Math.PI * 2) * -1.8;
  const at = (col: number, row: number): Point => [left + col * size, top + row * size + lift(left + col * size)];
  const dark: Shape[] = [];
  const edge: Point[] = [];
  for (let col = 0; col < 4; col++) {
    for (let row = col % 2; row < 3; row += 2) dark.push(poly([at(col, row), at(col + 0.5, row), at(col + 1, row), at(col + 1, row + 1), at(col + 0.5, row + 1), at(col, row + 1)], 0.5));
  }
  for (let col = 0; col <= 4; col += 0.5) edge.push(at(col, 0));
  for (let col = 4; col >= 0; col -= 0.5) edge.push(at(col, 3));
  return { dark, cloth: poly(edge, 1.2) };
})();

export const places = {
  worlds: () => icon([world.ball, circle(40.6, 7.8, 3.6)], [world.hoop, circle(7.4, 41.4, 2.8)]),
  'my-world': () => icon([mine.ball, heart(36.8, 11.4, 0.4)], [mine.hoop]),
  create: () => icon([pencil(13.6, 43.4, 41.4).main, cross(12.6, 13.8, 8.8, 5.6)], [pencil(13.6, 43.4, 41.4).soft]),
  activities: () => icon([move(jigsaw, -1.2, 0.4)]),
  packs: () => icon(
    [box(7.5, 21.5, 33, 22, [1.5, 1.5, 7, 7]), star(24, 10.8, 7)],
    [poly([[7.5, 23], [24, 23], [17, 11.5], [2, 11.5]], [1, 1, 2, 2.5]), poly([[40.5, 23], [24, 23], [31, 11.5], [46, 11.5]], [1, 1, 2, 2.5])],
  ),
  trophy: () => icon(
    [path('M14.5 4.5H33.5Q36 4.5 36 7V17C36 25 31 30.5 24 30.5C17 30.5 12 25 12 17V7Q12 4.5 14.5 4.5Z'), bar(24, 28, 24, 38, 6.4), box(14, 37, 20, 7, 3.5), cut(bar(18.4, 11.4, 18.4, 17.6, 3.6))],
    [arc(12.6, 15.6, 7.2, -90, -270, 4.6), arc(35.4, 15.6, 7.2, -90, 90, 4.6)],
  ),
  badge: () => icon(
    [circle(24, 18.2, 13.4), around(circle(24, 6.4, 3.4), 12, 24, 18.2), cut(star(24, 18.4, 7.4))],
    [poly([[12, 24], [26, 30], [21.5, 45.6], [16.6, 40.4], [8.4, 41.6]], [1, 1, 2, 1, 2]), poly([[36, 24], [22, 30], [26.5, 45.6], [31.4, 40.4], [39.6, 41.6]], [1, 1, 2, 1, 2])],
  ),
  certificate: () => icon(
    [bar(11, 15.2, 30, 15.2, 4.4), bar(11, 24, 20.6, 24, 4.4), circle(33.6, 28, 8.2), poly([[28.8, 32], [38.4, 32], [38.8, 45.4], [33.6, 41.4], [28.4, 45.4]], [1, 1, 1.6, 1, 1.6]), cut(circle(33.6, 28, 3.3))],
    [box(3.5, 6, 41, 30.5, 7)],
  ),
  profile: () => icon([circle(24, 18, 7.8), path('M10.62 38.87A14 14 0 0 1 37.38 38.87A20 20 0 0 1 10.62 38.87Z')], [circle(24, 24, 20)]),
  profiles: () => icon([person(18.4, 7.4, 0.93)], [person(33, 4.4, 0.76)]),
  guest: () => icon([circle(24, 15.6, 11.8), cut(question(24, 15.3, 0.56))], [box(7, 29.6, 34, 14.4, [13.5, 13.5, 5.5, 5.5])]),
  avatar: () => icon(
    [path('M7 24C7 12 14 5.5 24 5.5C34 5.5 41 12 41 24C36 23.4 31.4 20.6 28.6 16.2C24.6 21 15.8 24.4 7 24Z'), circle(17.4, 29.6, 2.6, 3.3), circle(30.6, 29.6, 2.6, 3.3), arc(24, 32.4, 5, 150, 30, 3.4)],
    [circle(24, 26, 17)],
  ),
  room: () => icon(
    [box(8, 10, 22, 29, [9.5, 9.5, 1, 1]), box(3, 21, 9, 19, 4.5), box(26, 21, 9, 19, 4.5), cut(box(12.6, 25.6, 12.8, 8.6, 3)), bar(8.2, 38, 8.2, 42, 4.2), bar(29.8, 38, 29.8, 42, 4.2)],
    [box(11, 24, 16, 12, 1), bar(40, 12, 40, 42, 4), poly([[36.6, 4], [43.4, 4], [45.6, 14.6], [34.4, 14.6]], 2.2)],
  ),
  passport: () => icon(
    [box(8.5, 4, 31, 40, 7), cut(circle(24, 19, 9.4)), ring(24, 19, 5, 2.8, 10), box(13.6, 17.5, 20.8, 3, 0), cut(bar(17.6, 36, 30.4, 36, 4))],
    [circle(24, 19, 10)],
  ),
  language: () => icon(
    [ring(24, 22, 18, 5), ring(24, 22, 9.6, 4.6, 17), box(8, 19.7, 32, 4.6, 0), poly([[9.4, 29], [21, 38], [8, 44.8]], [1, 1, 2.6])],
    [circle(24, 22, 15)],
  ),
  accessibility: () => icon(
    [circle(24, 12, 4.2), line([[12.8, 18.4], [20.6, 20.8], [27.4, 20.8], [35.2, 18.4]], 4.6), box(20.2, 19.4, 7.6, 12, 2), bar(22.6, 29, 18.8, 37.8, 4.8), bar(25.4, 29, 29.2, 37.8, 4.8)],
    [circle(24, 24, 20)],
  ),
  teams: () => icon([player(13), cut(circle(13, 31.4, 5, 6.7)), circle(13, 31.4, 1.4, 3), line([[31.9, 28], [35.5, 26.2], [35.5, 36.8]], 4)], [player(35)]),
  turns: () => icon([person(12.2, 21.6, 0.57), circling(24, 21.6, 13.8, -152, -22, 5.4, 16, 10.4)], [person(35.8, 21.6, 0.57)]),
  score: () => icon(
    [box(3.5, 5.3, 41, 30.5, 8), cut(circle(14.4, 20.5, 6.2, 8.6)), circle(14.4, 20.5, 2, 4.4), cut(line([[30, 15.6], [34.4, 13.7], [34.4, 27.4]], 4.4)), cut(circle(24.6, 16.8, 2.1)), cut(circle(24.6, 24.2, 2.1))],
    [bar(13, 32.8, 13, 40.4, 5), bar(35, 32.8, 35, 40.4, 5)],
  ),
  lesson: () => icon([leaf, cut(turn(bar(9.4, 17, 16.6, 17, 3.6), 14, 13, 17)), cut(turn(bar(9.4, 25.6, 16.6, 25.6, 3.6), 14, 13, 25.6))], [flip(leaf)]),
  finish: () => icon([bar(7, 6.6, 7, 41.6, 5.4), ...board.dark], [board.cloth]),
  hint: () => icon(
    [circle(24, 22, 12.6), poly([[15.4, 29], [32.6, 29], [29.8, 36.8], [18.2, 36.8]], [1, 1, 2, 2]), cut(arc(24, 22, 7.3, 190, 252, 3.5))],
    [box(18.2, 34.6, 11.6, 6.4, 3), bar(22.2, 43, 25.8, 43, 3.4), bar(24, 5, 24, 5.6, 4), bar(9.8, 9.4, 10.8, 10.4, 4), bar(38.2, 9.4, 37.2, 10.4, 4), bar(5.6, 22, 7, 22, 4), bar(42.4, 22, 41, 22, 4)],
  ),
  answer: () => icon([bubble(4, 6.2, 40, 30, 12), cut(tick(24, 20.5, 9.2, 5.8))]),
  timer: () => icon(
    [circle(24, 27.4, 16.6), cut(slice(25.2, 26.2, 11.6, -90, 0)), bar(20.8, 5.6, 27.2, 5.6, 5), bar(24, 7, 24, 13, 4.8), bar(38.2, 13.2, 39.4, 12, 5)],
    [circle(24, 27.4, 14)],
  ),
  gift: () => icon(
    [box(4, 15, 40, 10.4, 4), box(20.4, 18, 7.2, 26, [0, 0, 1, 1]), turn(ring(16.2, 9.6, 7.4, 4, 5.8), 24, 16.2, 9.6), turn(ring(31.8, 9.6, 7.4, 4, 5.8), -24, 31.8, 9.6)],
    [box(7, 22, 34, 22, [0, 0, 6.5, 6.5])],
  ),
  collection: () => icon([box(4.5, 17, 39, 26.5, 7.5), cut(star(24, 30.8, 8.4))], [bar(11.4, 12, 36.6, 12, 4.6), bar(16.4, 5.6, 31.6, 5.6, 4.4)]),
  character: () => icon(
    [circle(24, 25.6, 16.4, 15.8), circle(10.8, 11.6, 6.8), circle(37.2, 11.6, 6.8), cut(circle(24, 31.4, 7.8, 6)), circle(24, 29.2, 2.9, 2.2), cut(circle(17, 21.8, 2.1, 2.7)), cut(circle(31, 21.8, 2.1, 2.7))],
    [circle(24, 31.4, 8.4, 6.6)],
  ),
};
