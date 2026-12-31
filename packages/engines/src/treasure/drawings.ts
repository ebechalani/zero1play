// What stands on the island, the signs at the edges of the map, and the coin that lies in the ground
// when nobody chose a treasure. Everything on 240 x 240, so that it can stand on any square.
import { blob, draw, mix, RAMPS, star, type Art } from '@zero1/art';
import type { LandmarkId, SymbolId } from './plan.ts';

const SIZE = 240;
const thing = (name: string, content: (a: Art) => void) => draw(`trs-${name}`, content, SIZE, SIZE);

/** One long leaf of a palm, from the middle of the crown to its tip. */
const frond = (a: Art, angle: number, length: number, paint: 'leaf' | 'forest') =>
  a.group(`translate(124 84) rotate(${angle})`, () => {
    a.solid(`M0 -6C${length * 0.35} ${-length * 0.36} ${length * 0.8} ${-length * 0.24} ${length} ${length * 0.24}C${length * 0.72} ${length * 0.02} ${length * 0.4} ${length * 0.02} 0 14Z`, paint, { shade: 0.16 });
    a.line(`M8 2C${length * 0.35} ${-length * 0.2} ${length * 0.66} ${-length * 0.14} ${length * 0.86} ${length * 0.08}`, RAMPS[paint].light, 4, 0.6);
  });

const palm = thing('palm', (a) => {
  a.dot(120, 218, 66, 15, '#8E5A34', 0.22);
  a.ball(118, 214, 54, 17, 'sand', { gloss: false, shade: 0.2 });
  a.tube('M110 210C104 168 108 126 124 92', 25, 'wood');
  for (const [x, y] of [[105, 184], [105, 158], [109, 132]]) a.line(`M${x} ${y}q12 6 22 -1`, '#C98A4B', 4.5, 0.8);
  frond(a, 158, 84, 'forest');
  frond(a, 22, 88, 'forest');
  frond(a, -152, 82, 'leaf');
  frond(a, -30, 90, 'leaf');
  frond(a, -92, 66, 'leaf');
  a.ball(112, 102, 15, 15, 'bark');
  a.ball(137, 104, 14, 14, 'bark');
});

const hut = thing('hut', (a) => {
  a.dot(122, 214, 90, 16, '#8E5A34', 0.22);
  a.pill(54, 106, 132, 106, 'wood', { r: 26, gloss: false });
  for (const x of [80, 160]) a.line(`M${x} 134v66`, '#C98A4B', 5, 0.55);
  a.solid('M96 212V168C96 134 144 134 144 168V212Z', 'bark', { shade: 0.1 });
  a.dot(134, 178, 5, 5, '#FFE08A');
  a.solid('M22 128C46 74 84 36 120 22C156 36 194 74 218 128C222 140 208 146 198 138C188 150 172 150 162 138C152 150 132 150 120 138C108 150 88 150 78 138C68 150 52 150 42 138C32 146 18 140 22 128Z', { light: '#FFE39A', base: '#EDB84C', deep: '#CC8433', shade: '#96572B' }, { shade: 0.08 });
  a.line('M96 60q-22 22 -32 50M120 52v60M146 60q22 22 32 50', '#CC8433', 6, 0.6);
  a.shine(84, 74, 15, 6, -46, 0.75);
});

const volcano = thing('volcano', (a) => {
  a.dot(120, 212, 100, 15, '#57312B', 0.22);
  a.ball(96, 34, 21, 18, 'snow');
  a.ball(126, 24, 25, 20, 'snow');
  a.ball(146, 42, 16, 13, 'snow', { gloss: false });
  a.solid('M16 206C44 178 64 112 80 76C90 58 150 58 160 76C176 112 196 178 224 206C214 220 26 220 16 206Z', { light: '#C99A9A', base: '#99616F', deep: '#74425C', shade: '#4E2B48' }, { shade: 0.09 });
  a.dot(120, 77, 39, 14, '#4E2B48');
  a.dot(120, 80, 32, 10, '#FF9640');
  a.solid('M90 80C102 88 140 88 150 80C156 98 148 112 151 132C152 146 137 146 135 132C134 119 126 119 125 134C124 160 105 160 105 136C105 118 90 108 90 80Z', 'coral', { shade: 0.08 });
  a.shine(74, 116, 6, 20, 21, 0.45);
});

const lighthouse = thing('lighthouse', (a) => {
  a.dot(122, 218, 72, 13, '#1E2F86', 0.2);
  a.solid(blob([[60, 218], [58, 194], [86, 180], [150, 178], [184, 196], [186, 218], [122, 226]], 0.9), 'metal', { shade: 0.12 });
  const tower = 'M92 76H150L166 196C150 206 92 206 76 196Z';
  a.solid(tower, 'snow', { shade: 0.09, inside: () => {
    a.flat('M60 100H180V130H60ZM60 162H180V194H60Z', '#EF4A4A');
    a.flat('M138 60H180V210H150Z', '#A92B55', 0.16);
  } });
  a.pill(78, 66, 86, 17, 'blue', { gloss: false });
  a.pill(96, 28, 50, 42, 'yellow', { r: 12 });
  a.solid('M84 32C94 10 112 6 121 4C130 6 148 10 158 32C148 40 94 40 84 32Z', 'red', { shade: 0.1 });
  a.dot(121, 146, 9, 11, '#2C3A74');
  a.shine(98, 112, 4, 22, 5, 0.6);
});

const ship = thing('ship', (a) => {
  a.dot(120, 212, 98, 14, '#0E8F86', 0.28);
  a.pill(112, 20, 13, 142, 'bark', { gloss: false });
  a.solid('M126 34C170 44 196 84 200 130C176 142 146 142 126 134C140 100 140 68 126 34Z', 'cream', { shade: 0.09 });
  a.solid('M110 52C80 66 58 96 52 132C70 140 94 140 110 134C102 106 102 78 110 52Z', 'coral', { shade: 0.09 });
  a.solid('M122 20C136 12 146 22 162 14L156 38C146 42 134 34 122 40Z', 'red', { shade: 0.08 });
  a.solid('M22 146C50 160 190 160 220 146C214 186 190 212 168 214H72C50 212 28 186 22 146Z', 'bark', { shade: 0.1 });
  a.line('M42 172C80 182 160 182 200 172', '#D9A06E', 7, 0.8);
  for (const x of [82, 121, 160]) a.dot(x, 193, 8, 8, '#FFE08A');
});

const rock = thing('rock', (a) => {
  a.dot(120, 210, 96, 15, '#4C5889', 0.24);
  a.solid(blob([[28, 206], [20, 150], [52, 92], [104, 62], [150, 78], [186, 138], [192, 206], [110, 216]], 0.95), 'metal', { shade: 0.1 });
  a.solid(blob([[126, 214], [120, 176], [150, 142], [194, 140], [222, 172], [224, 208], [174, 220]], 0.95), { light: '#DCE4F8', base: '#9FAED6', deep: '#7683B4', shade: '#4C5889' }, { shade: 0.1 });
  a.shine(76, 114, 18, 9, -36, 0.8);
  a.shine(154, 162, 9, 5, -30, 0.6);
  a.line('M112 118q14 10 10 32M58 164q-6 16 2 28', '#7683B4', 7, 0.5);
});

/* ---------- Signs ---------- */

const shell = thing('shell', (a) => {
  a.solid('M120 206C104 206 92 200 86 188C44 166 22 122 34 82C40 58 62 62 68 56C76 32 98 36 106 30C116 22 124 22 134 30C142 36 164 32 172 56C178 62 200 58 206 82C218 122 196 166 154 188C148 200 136 206 120 206Z', 'pink', { shade: 0.08 });
  a.line('M120 186V44M102 184C86 140 78 100 80 66M138 184C154 140 162 100 160 66M90 176C62 148 48 118 46 88M150 176C178 148 192 118 194 88', '#E45C99', 8, 0.6);
  a.pill(88, 180, 64, 24, 'pink', { gloss: false });
  a.shine(72, 82, 14, 8, -44, 0.8);
});

const crab = thing('crab', (a) => {
  for (const side of [1, -1]) {
    a.group(side === 1 ? '' : 'translate(240 0) scale(-1 1)', () => {
      a.tube('M70 156C46 156 34 166 28 184M76 174C58 180 50 190 48 204', 13, 'coral', { gloss: false });
      a.tube('M66 126C44 118 36 104 38 90', 15, 'coral', { gloss: false });
      a.solid('M44 96C18 96 8 66 24 44C28 60 38 64 46 62C44 50 50 40 62 36C80 58 72 92 44 96Z', 'coral', { shade: 0.12 });
      a.tube('M98 100V78', 9, 'coral', { gloss: false });
    });
  }
  a.ball(120, 142, 70, 52, 'coral');
  a.ball(98, 72, 14, 14, 'snow', { gloss: false });
  a.ball(142, 72, 14, 14, 'snow', { gloss: false });
  a.dot(100, 73, 7, 9, '#1E2A5A');
  a.dot(140, 73, 7, 9, '#1E2A5A');
  a.smile(120, 146, 44);
});

const starfish = thing('starfish', (a) => {
  a.solid(star(120, 126, 104, 54, 5, -90, 0.42), 'orange', { shade: 0.08 });
  for (const [x, y, r] of [[120, 58, 7], [120, 82, 9], [62, 106, 7], [84, 114, 9], [178, 106, 7], [156, 114, 9], [86, 184, 7], [98, 162, 9], [154, 184, 7], [142, 162, 9]]) a.dot(x, y, r, r, '#FFE3C2', 0.9);
  a.eyes(120, 124, 34, 6.5);
  a.smile(120, 140, 24);
  a.shine(98, 76, 12, 6, -60, 0.6);
});

const anchor = thing('anchor', (a) => {
  a.ring(120, 46, 27, 27, 14, 'blue');
  a.tube('M34 134C40 184 78 210 120 210C162 210 200 184 206 134', 24, 'blue');
  a.solid('M10 146C16 126 24 110 36 100C50 110 60 124 64 142C46 138 28 138 10 146Z', 'blue', { shade: 0.12 });
  a.solid('M176 142C180 124 190 110 204 100C216 110 224 126 230 146C212 138 194 138 176 142Z', 'blue', { shade: 0.12 });
  a.pill(108, 68, 24, 146, 'blue');
  a.pill(70, 90, 100, 22, 'blue');
});

const leaf = thing('leaf', (a) => {
  a.tube('M66 214C76 190 86 174 102 154', 14, 'forest', { gloss: false });
  a.solid('M84 172C34 124 60 40 206 24C222 128 160 212 84 172Z', 'leaf', { shade: 0.08 });
  a.line('M92 164C120 126 148 92 180 56M116 134C112 118 110 106 110 92M116 134C132 138 146 138 160 134M142 102C138 90 138 80 138 70M142 102C154 104 166 104 178 100', '#2E9E5B', 8, 0.65);
  a.shine(98, 78, 18, 8, -46, 0.65);
});

const sun = thing('sun', (a) => {
  a.solid(star(120, 120, 112, 80, 10, -90, 0.42), 'orange', { shade: 0.05 });
  a.ball(120, 120, 68, 68, 'yellow', { gloss: false });
  a.eyes(120, 114, 46, 8);
  a.smile(120, 134, 36);
  a.shine(92, 84, 17, 9, -36, 0.8);
});

const coconut = thing('coconut', (a) => {
  a.ball(120, 124, 96, 92, 'bark');
  a.line('M44 108q14 -36 42 -50M150 48q36 14 46 48M52 168q16 22 40 32', mix('#D9A06E', '#A8693F', 0.3), 8, 0.7);
  for (const [x, y] of [[98, 108], [144, 108], [121, 146]]) a.dot(x, y, 13, 16, '#57312B');
});

const moon = thing('moon', (a) => {
  a.solid('M150 22C92 26 46 70 46 126C46 180 92 220 146 218C174 217 196 204 210 184C160 190 116 156 116 104C116 68 130 40 150 22Z', { light: '#EDE4FF', base: '#A98BFA', deep: '#7D55E6', shade: '#47249E' }, { shade: 0.08 });
  a.solid(star(184, 82, 30, 14, 5, -90, 0.36), 'yellow', { shade: 0.1 });
  a.shine(84, 84, 11, 24, 32, 0.55);
});

export const PICTURES: Record<LandmarkId | SymbolId, string> = { palm, hut, volcano, lighthouse, ship, rock, shell, crab, starfish, anchor, leaf, sun, coconut, moon };

export const COIN = thing('coin', (a) => {
  a.ball(126, 126, 104, 104, { light: '#F5B94C', base: '#E08A1E', deep: '#B96417', shade: '#8A4412' }, { gloss: false });
  a.ball(118, 116, 104, 104, 'yellow', { gloss: false });
  a.ring(118, 116, 78, 78, 13, 'yellow');
  a.solid(star(118, 118, 52, 27, 5, -90, 0.32), 'orange', { shade: 0.1 });
  a.shine(66, 58, 24, 11, -40, 0.85);
});

/** Marks the square where a treasure was dug out. */
export const CROSS = thing('cross', (a) => {
  a.pill(20, 96, 200, 48, 'coral', { rotate: 45, gloss: false });
  a.pill(20, 96, 200, 48, 'coral', { rotate: -45 });
});

/** The left foot, 36 wide and 60 high, around its middle. The right one is its mirror image. */
export const FOOT =
  'M-1 27C-9 27 -11 20 -10 12C-9 5 -14 2 -14 -7C-14 -16 -8 -19 0 -19C9 -19 14 -13 13 -4C12 4 9 6 9 14C9 22 6 27 -1 27Z' +
  'M-13.5 -19a3.6 4.2 0 1 0 .1 0ZM-6.5 -24.5a3.8 4.6 0 1 0 .1 0ZM1.5 -26.5a4 4.8 0 1 0 .1 0ZM11 -27a5.2 6.2 0 1 0 .1 0Z';
