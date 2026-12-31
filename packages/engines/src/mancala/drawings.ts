// The seeds and the hands. They are drawn once and used by the board and by the cover.
import { Art, type Paint } from '@zero1/art';

const CREAM: Paint = { light: '#FFFDF2', base: '#F6E3B8', deep: '#D9AE6C', shade: '#A9763B' };
const CORAL: Paint = { light: '#FFB9A3', base: '#EE5D49', deep: '#B92F3A', shade: '#861F33' };
const SAGE: Paint = { light: '#E6F3DC', base: '#A9C9A4', deep: '#6B9783', shade: '#436A62' };
const HONEY: Paint = { light: '#FFEFA8', base: '#F9BE3B', deep: '#D9801A', shade: '#A2530F' };

/** A bean lies in its box of 100 x 80 with the dent at the top. */
const BEAN = 'M27 8C39 3 43 17 52 17C61 17 66 3 78 9C93 16 99 34 94 50C88 68 69 76 50 76C31 76 11 68 6 50C1 33 11 14 27 8Z';

function bean(name: string, paint: Paint, extra: (a: Art) => void): string {
  const a = new Art(`mancala-seed-${name}`, 100, 80);
  a.solid(BEAN, paint, { shade: 0.13, inside: extra });
  return a.dot(50, 18, 9, 4, '#7A4320', 0.45).shine(24, 24, 11, 5.5, -34, 0.85).toSvg();
}
const speckle = (a: Art, color: string) => {
  for (const [x, y, r] of [[30, 48, 4], [46, 36, 3], [58, 56, 4.5], [74, 40, 3.5], [42, 62, 2.8], [82, 54, 2.6], [64, 28, 2.4], [18, 40, 2.4]] as const) a.dot(x, y, r, r * 0.8, color, 0.7);
};

/** Four kinds of beans, in one handful as they come out of the sack. */
export const SEEDS: readonly string[] = [
  bean('cream', CREAM, (a) => speckle(a, '#A85F35')),
  bean('coral', CORAL, (a) => a.dot(80, 60, 25, 19, '#5B1430', 0.75)),
  bean('sage', SAGE, (a) => a.line('M14 42Q50 62 90 42M18 58Q50 74 84 57', '#5C8875', 3, 0.6)),
  bean('honey', HONEY, (a) => a.dot(50, 14, 17, 11, '#7A3A12', 0.8)),
];

const BLUE: Paint = { light: '#A6E9FF', base: '#1F9BF0', deep: '#1660CF', shade: '#1E2F86' };
const ORANGE: Paint = { light: '#FFD98A', base: '#FF9A1F', deep: '#E8590C', shade: '#A43D12' };

const PALM = 'M24 66C18 34 32 8 60 8C88 8 101 34 96 66C93 90 82 102 60 102C38 102 27 90 24 66Z';
const THUMB = 'M34 84C14 82 0 66 4 52C8 40 21 42 27 51C33 60 42 64 46 70Z';
/** The hand from above comes from the other side. The light does not turn with it. */
const flipped = (d: string) => d.replace(/([\d.]+) ([\d.]+)/g, (_, x: string, y: string) => `${x} ${128 - Number(y)}`);

function mitten(name: string, paint: Paint, up: boolean): string {
  const way = (d: string) => (up ? d : flipped(d));
  const a = new Art(`mancala-hand-${name}-${up ? 'up' : 'down'}`, 120, 128);
  a.solid(way(THUMB), paint, { shade: 0.1 });
  a.solid(way(PALM), paint, { shade: 0.07, inside: (art) => art.dot(60, up ? 56 : 72, 27, 33, '#FFFFFF', 0.24) });
  a.shine(40, up ? 27 : 42, 11, 5, -44, 0.65);
  return a.pill(28, up ? 97 : 5, 64, 26, 'snow', { shade: 0.12 }).toSvg();
}
/** By side, then: from below, from above. */
export const HANDS = [BLUE, ORANGE].map((paint, side) => ({ up: mitten(String(side), paint, true), down: mitten(String(side), paint, false) }));
