import { polygon, roundRect, star, type Art } from '../kit.ts';
import { arch, archDoor, archWindow } from '../islands/details.ts';
import { extrude, frame } from '../islands/diorama.ts';
import { bead, blooms, cast, GOLD, knoll, plate, tufts, WALL, type PlaceDrawing } from './tools.ts';

const HOUSE = frame(116, 336, 14);
const ROOF = { light: '#8DEBDD', base: '#1DBBAA', deep: '#0E8F86', shade: '#0B6470' };

/** Middle and width of the round window in the gable, as shares of the picture. The app puts the portrait of the child there. */
export const HOUSE_WINDOW = { x: 0.4386, y: 0.4403, w: 0.13 };

/** The stars a child has earned grow on this tree. Points are `[x, y, size, turn]`. */
const STARS: [number, number, number, number][] = [[352, 176, 17, -12], [400, 140, 20, 6], [440, 186, 17, 16], [392, 212, 16, -6], [428, 236, 13, 10]];

function pickets(a: Art, x: number, y: number, count: number, lean: number): void {
  const at = (i: number) => y + i * lean;
  a.line(`M${x} ${y - 13}L${x + count * 17 - 6} ${at(count) - 13}M${x} ${y - 28}L${x + count * 17 - 6} ${at(count) - 28}`, '#E9D3B4', 6);
  for (let i = 0; i < count; i++) a.solid(roundRect(x + i * 17, at(i) - 42, 11.5, 45, 5.7), 'cream', { shade: 0.14 });
}

/** My own little house. Somebody I know looks out of the window. */
export const house: PlaceDrawing = {
  width: 480,
  height: 464,
  pieces: [
    {
      box: [0, 40, 480, 424],
      draw: (a) => {
        knoll(a, 240, 354, 226, 20, () => {
          a.flat('M148 340C166 366 214 392 206 440H340C330 396 250 366 214 344Z', a.linear([[0, '#FFE9BD'], [1, '#F8D08B']]));
          cast(a, 250, 336, 160, 0.36);
          cast(a, 398, 350, 66, 0.32);
        });
        /* The tree. */
        a.solid('M384 356C390 330 388 300 386 270H410C408 300 408 330 416 356Q400 362 384 356Z', 'bark', { shade: 0.16 });
        a.ball(396, 192, 78, 76, 'leaf', { gloss: false, inside: () => { a.dot(430, 238, 36, 24, '#2E9E5B', 0.3); a.dot(364, 240, 24, 16, '#2E9E5B', 0.22); } });
        a.shine(362, 144, 20, 9, -36, 0.45);
      },
    },
    { name: 'smoke', box: [270, 16, 52, 46], draw: (a) => a.ring(296, 40, 20, 17, 11, 'snow') },
    {
      box: [84, 56, 270, 304],
      draw: (a) => {
        a.group(HOUSE.transform, () => {
          extrude(a, polygon([[0, 0], [0, -118], [98, -208], [196, -118], [196, 0]], 0.03), HOUSE.back(130), WALL, { shade: 0.03, inside: () => a.flat('M0 -14H196V0H0Z', '#F0A58F', 0.8) });
          extrude(a, polygon([[-24, -104], [98, -224], [220, -104], [206, -86], [98, -190], [-10, -86]], 0.18), HOUSE.back(148), ROOF, { shade: 0.045, bevel: 4 });
          /* The round window is empty: the app fills it. */
          a.ball(98, -140, 40, 40, 'yellow', { gloss: false, shade: 0.08 });
          a.dot(98, -140, 31, 31, a.linear([[0, '#EAFBFF'], [1, '#8FD3FF']]));
          archWindow(a, 146, -34, 44, 48, { rim: 6 });
          a.solid(roundRect(116, -36, 60, 15, 6), 'wood', { shade: 0.14 });
          a.solid(arch(56, 0, 70, 94), 'cream', { shade: 0.06 });
          a.flat(arch(56, 0, 56, 86), a.linear([[0, '#F08C1A'], [0.6, '#FFD25E'], [1, '#FFF3B0']]));
        });
        a.solid('M280 74H312V163L280 131Z', 'coral', { shade: 0.14 });
        a.pill(273, 64, 46, 18, 'cream', { r: 8, gloss: false });
        for (const [x, y] of [[238, 306], [252, 302], [268, 309], [282, 306]] as const) bead(a, x, y, 7.5, x === 252 || x === 282 ? 'pink' : 'coral');
      },
    },
    { name: 'door', box: [130, 236, 84, 108], pivot: [143, 300], draw: (a) => a.group(HOUSE.transform, () => archDoor(a, 56, 0, 56, 86, 'coral', { peek: false })) },
    { name: 'stars', box: [326, 112, 140, 144], draw: (a) => { for (const [x, y, r, turn] of STARS) a.group(`rotate(${turn} ${x} ${y})`, () => plate(a, star(x, y, r, r * 0.5), GOLD, 2.5)); } },
    {
      box: [20, 280, 440, 170],
      draw: (a) => {
        pickets(a, 40, 366, 5, 4);
        pickets(a, 330, 402, 5, -3.4);
        /* The letter box. */
        a.pill(106, 330, 9, 62, 'bark', { gloss: false });
        a.solid('M88 336V316A15 15 0 0 1 103 301H122A15 15 0 0 1 137 316V336Z', 'blue', { shade: 0.1 });
        a.flat(roundRect(96, 318, 26, 6, 3), '#1E2F86');
        tufts(a, [[62, 398, 0.9], [148, 410, 0.8], [440, 380, 0.9]], '#3FAE5C');
        blooms(a, [[150, 392, 28], [54, 392, 26], [430, 400, 28]], 0.56, '#FF8FBC');
        blooms(a, [[84, 408, 26], [346, 420, 24], [396, 414, 28]], 0.56, '#FFFFFF');
        blooms(a, [[118, 414, 24], [372, 418, 28]], 0.56, '#B79BFF');
      },
    },
  ],
};
