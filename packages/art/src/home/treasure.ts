import { polygon, roundRect, star, type Art, type Paint } from '../kit.ts';
import { extrude, frame } from '../islands/diorama.ts';
import { bead, blooms, cast, GOLD, knoll, tufts, type PlaceDrawing } from './tools.ts';

const CHEST = frame(104, 330, 13);
const W = 256;
const H = 104;
const BACK = CHEST.back(150);
const WOOD = { light: '#E0A06A', base: '#B9713F', deep: '#8C4E32', shade: '#5F3429' };
const LINING = { light: '#A98BF5', base: '#7147E0', deep: '#5230B4', shade: '#3A1E86' };

/** A picture card standing in the chest. (x, y) is the middle of its foot. */
function card(a: Art, x: number, y: number, angle: number, paint: Paint, mark: (a: Art) => void): void {
  a.group(`translate(${x} ${y}) rotate(${angle})`, () => {
    extrude(a, roundRect(-45, -122, 90, 122, 14), [6, -5], 'snow', { shade: 0.03 });
    a.solid(roundRect(-37, -114, 74, 106, 9), paint, { shade: 0.05 });
    a.group('translate(0 -70)', () => mark(a));
  });
}

/** A band of gold around the front. */
const band = (a: Art, x: number) => {
  extrude(a, roundRect(x, -H - 3, 26, H + 5, 5), [BACK[0] * 0.02, BACK[1] * 0.02], GOLD, { shade: 0.1 });
  for (const y of [-H + 14, -16]) bead(a, x + 13, y, 5, GOLD);
};

/** What belongs to me: a chest full of pictures, puzzles and toys. */
export const treasure: PlaceDrawing = {
  width: 480,
  height: 440,
  pieces: [
    {
      box: [0, 200, 480, 240],
      draw: (a) => {
        knoll(a, 240, 340, 226, 20, () => {
          cast(a, 262, 330, 190, 0.42);
        });
      },
    },
    {
      name: 'lid',
      box: [84, 26, 330, 230],
      pivot: [258, 232],
      draw: (a) => {
        a.group(CHEST.transform, () => a.group(`translate(${BACK[0]} ${BACK[1]})`, () => {
          const lid = `M-10 ${-H + 8}V${-H - 66}C-10 ${-H - 150} ${W + 10} ${-H - 150} ${W + 10} ${-H - 66}V${-H + 8}Z`;
          extrude(a, lid, [7, -7], GOLD, { shade: 0.03 });
          const inner = `M12 ${-H + 8}V${-H - 62}C12 ${-H - 128} ${W - 12} ${-H - 128} ${W - 12} ${-H - 62}V${-H + 8}Z`;
          a.solid(inner, LINING, { shade: 0 });
          a.clip(inner, () => {
            a.line(inner, '#2B1470', 16, 0.35);
            a.dot(W / 2, -H + 6, 150, 74, a.radial([[0, '#FFE9A8', 0.95], [0.6, '#FFC76A', 0.35], [1, '#FFC765', 0]]));
          });
        }));
      },
    },
    { name: 'card-back', box: [92, 44, 150, 206], draw: (a) => card(a, 180, 238, -15, 'turquoise', () => { a.solid('M-26 2C-14 -22 14 -22 24 0L36 -14V18L24 4C14 24 -14 24 -26 2Z', 'yellow', { shade: 0.1 }); a.dot(-10, -3, 4, 5, '#1E2A5A'); }) },
    { name: 'card-side', box: [266, 56, 150, 206], draw: (a) => card(a, 322, 248, 14, 'coral', () => { a.solid(star(0, 0, 31, 15), 'yellow', { shade: 0.08 }); }) },
    { name: 'card', box: [194, 30, 122, 210], draw: (a) => card(a, 251, 226, 1, 'blue', () => { a.solid('M0 28C-30 8 -34 -8 -26 -19C-18 -30 -4 -26 0 -14C4 -26 18 -30 26 -19C34 -8 30 8 0 28Z', 'pink', { shade: 0.08 }); }) },
    {
      box: [40, 170, 420, 250],
      draw: (a) => {
        /* Toys in front of the cards, held by the front of the chest. */
        a.ring(166, 210, 29, 31, 15, 'yellow');
        a.ball(212, 224, 24, 24, 'turquoise');
        a.group('translate(322 226) rotate(10)', () => { extrude(a, polygon([[-22, 20], [-22, -24], [22, -24], [22, 20]], 0.14), [13, -10], 'pink', { shade: 0.07 }); a.pill(-6, -17, 11, 30, 'cream', { gloss: false }); });
        a.group(CHEST.transform, () => {
          /* The rim on the right side, the front, the bands and the lock. */
          extrude(a, roundRect(0, -H, W, H, 10), CHEST.back(40), WOOD, { shade: 0.03, inside: () => {
            a.line(`M0 ${-H * 0.66}H${W}M0 ${-H * 0.33}H${W}`, WOOD.shade, 3.4, 0.55);
            a.line(`M0 ${-H * 0.66 + 3}H${W}M0 ${-H * 0.33 + 3}H${W}`, WOOD.light, 2, 0.5);
          } });
          extrude(a, roundRect(-6, -H - 8, W + 12, 24, 8), CHEST.back(46), GOLD, { shade: 0.08 });
          band(a, 26);
          band(a, W - 52);
          extrude(a, roundRect(W / 2 - 31, -H - 14, 62, 66, 18), [2, -2], GOLD, { shade: 0.09 });
          a.solid(star(W / 2, -H + 19, 21, 10), 'cream', { shade: 0.08 });
        });
        cast(a, 414, 372, 34, 0.26);
        a.ball(408, 356, 22, 22, 'coral', { inside: () => a.flat('M380 350Q408 340 436 352V364Q408 352 380 362Z', '#FFFFFF', 0.9) });
        tufts(a, [[70, 360, 0.9], [124, 392, 0.8], [330, 404, 0.8], [446, 352, 0.8]], '#3FAE5C');
        blooms(a, [[92, 386, 26], [366, 400, 22]], 0.52, '#FF9DB0');
        blooms(a, [[112, 372, 22]], 0.44, '#FFFFFF');
      },
    },
  ],
};
