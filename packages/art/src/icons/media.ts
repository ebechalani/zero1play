/** Playing, listening and recording. */
import { bubble, cross, icon, rewind, speaker } from './parts.ts';
import { arc, bar, box, circle, cut, flip, line, pen, poly, ring, turn } from './shape.ts';

/** Three Ones, each higher than the one before. As many as the level are filled. */
const level = (n: 1 | 2 | 3) => () => {
  const ones = [bar(8.4, 34, 8.4, 39, 10.4), bar(24, 21.6, 24, 39, 10.4), bar(39.6, 9.2, 39.6, 39, 10.4)];
  return n === 3 ? icon(ones) : icon(ones.slice(0, n), ones.slice(n));
};

export const media = {
  play: () => icon([poly([[10.5, 2.5], [47, 24], [10.5, 45.5]], 6)]),
  pause: () => icon([bar(15.5, 12, 15.5, 36, 11), bar(32.5, 12, 32.5, 36, 11)]),
  stop: () => icon([box(8, 8, 32, 32, 8.5)]),
  restart: () => icon([rewind], [poly([[23.6, 16.6], [37, 24], [23.6, 31.4]], 2.2)]),
  skip: () => icon([poly([[4.5, 5.5], [35.5, 24], [4.5, 42.5]], 5)], [bar(39, 11.5, 39, 36.5, 7.4)]),
  sound: () => icon([speaker(4), arc(21.5, 24, 10.5, -42, 42, 5.4)], [arc(21.5, 24, 19.5, -42, 42, 5.4)]),
  'sound-off': () => icon([speaker(4), turn(cross(36.5, 24, 9.7, 5.4), 45, 36.5, 24)]),
  music: () => icon([circle(12, 37.4, 7.6, 6.6), circle(34.8, 33, 7.6, 6.6), line([[17, 37.4], [17, 12], [39.8, 7.6], [39.8, 33]], 5.2)], [poly([[15, 13], [41.8, 7.8], [41.8, 20], [15, 25.2]], 1)]),
  microphone: () => icon([bar(24, 12, 24, 22, 15)], [pen(11, 21.5, 90, [0.5, [13, -180], 0.5], 5.2), bar(24, 36, 24, 41, 5.2), bar(16, 41.4, 32, 41.4, 5.2)]),
  record: () => icon([circle(24, 24, 11.5)], [ring(24, 24, 20, 5)]),
  talk: () => icon([bubble(2.6, 18.4, 32, 20.6, 9)], [flip(bubble(2.6, 4.4, 32, 20.6, 9))]),
  voice: () => icon([bubble(4, 6.2, 40, 30, 12), cut(bar(14, 18.1, 14, 24.1, 5)), cut(bar(24, 14.8, 24, 27.4, 5)), cut(bar(34, 18.1, 34, 24.1, 5))]),
  video: () => icon([box(3.5, 10, 28.5, 28, 8)], [poly([[29, 21], [44.5, 12], [44.5, 36], [29, 27]], [2, 3.4, 3.4, 2])]),
  'level-1': level(1),
  'level-2': level(2),
  'level-3': level(3),
  waveform: () => icon([bar(15.6, 14, 15.6, 34, 5.4), bar(32.4, 11, 32.4, 37, 5.4)], [bar(7, 21, 7, 27, 5.4), bar(24, 19.5, 24, 28.5, 5.4), bar(41, 20.5, 41, 27.5, 5.4)]),
};
