import { polygon, roundRect, star, type Art } from '../kit.ts';
import { extrude, frame, slab, tile } from '../islands/diorama.ts';
import { bead, blooms, cast, knoll, plate, TIMBER, tufts, WALL, type PlaceDrawing } from './tools.ts';

const shop = frame(112, 338, 15);

/** Half a barrel, standing on its long side: `r` is half its width, `wall` the height of its straight part. */
const barrel = (cx: number, r: number, wall: number) => `M${cx - r} 0V${-wall}A${r} ${r} 0 0 1 ${cx + r} ${-wall}V0Z`;

/** A cog with round teeth around (0, 0). */
function cog(a: Art): void {
  for (let i = 0; i < 8; i++) a.group(`rotate(${i * 45})`, () => plate(a, roundRect(-7, -35, 14, 20, 5), 'turquoise', 0));
  a.ring(0, 0, 26, 26, 14, 'turquoise');
}

/** A paint pot that stands on (x, y). */
function pot(a: Art, x: number, y: number, s: number, paint: 'coral' | 'yellow' | 'turquoise' | 'blue' | 'purple'): void {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    a.solid('M-17 -30L-14 0Q0 6 14 0L17 -30Z', 'snow', { shade: 0.14 });
    a.dot(0, -30, 17, 6, '#A9B7E2');
    a.dot(0, -30, 14, 4.6, a.volume(paint));
    a.solid('M-17 -30Q0 -23 17 -30V-20C14 -16 10 -20 7 -14C4 -8 -2 -18 -6 -18C-11 -18 -14 -16 -17 -21Z', paint, { shade: 0.08 });
  });
}

/** Everybody makes something here: a workshop with its gate wide open, a pencil and a brush on its roof. */
export const workshop: PlaceDrawing = {
  width: 480,
  height: 464,
  pieces: [
    {
      box: [0, 40, 480, 424],
      draw: (a) => {
        knoll(a, 240, 354, 226, 20, () => {
          a.flat('M168 350C190 372 200 400 176 440H330C330 402 300 372 292 350Z', a.linear([[0, '#FFE9BD'], [1, '#F8D08B']]));
          cast(a, 268, 338, 170, 0.36);
        });
        /* The chimney is a One, its smoke is made of Zeros. */
        a.solid(roundRect(346, 74, 32, 90, 6), 'coral', { shade: 0.12 });
        a.pill(339, 66, 46, 19, 'cream', { r: 8, gloss: false });
      },
    },
    { name: 'smoke', box: [330, 8, 60, 52], draw: (a) => a.ring(362, 34, 24, 20, 12, 'snow') },
    {
      name: 'tools',
      box: [104, 14, 210, 170],
      pivot: [208, 150],
      draw: (a) => {
        a.group('translate(206 150) rotate(-38)', () => {
          a.solid(roundRect(-15, -112, 30, 132, 6), 'yellow', { shade: 0.1, inside: () => { a.flat('M-5 -112H5V20H-5Z', '#FFF0B8', 0.75); a.flat('M7 -112H15V20H7Z', '#E66A1F', 0.45); } });
          a.solid(polygon([[-15, -110], [0, -150], [15, -110]], 0.08), 'wood', { shade: 0.1 });
          a.flat('M-6 -134L0 -150L6 -134Q0 -130 -6 -134Z', '#2563EB');
        });
        a.group('translate(212 150) rotate(38)', () => {
          a.pill(-9, -86, 18, 106, 'turquoise', { gloss: false });
          a.solid(roundRect(-14, -104, 28, 26, 5), 'metal', { shade: 0.16 });
          a.solid('M-15 -102C-22 -122 -8 -130 0 -152C8 -130 22 -122 15 -102Z', 'coral', { shade: 0.12 });
        });
      },
    },
    {
      box: [84, 56, 320, 314],
      draw: (a) => {
        a.group(shop.transform, () => {
          extrude(a, barrel(116, 112, 92), shop.back(120), WALL, { shade: 0.03 });
          /* Inside it is warm: a shelf with paint, tools on the wall. */
          a.solid(barrel(116, 78, 66), 'wood', { shade: 0.04 });
          const room = barrel(116, 68, 64);
          a.flat(room, a.linear([[0, '#8A4B2F'], [0.55, '#C97A3C'], [1, '#FFC765']]));
          a.clip(room, () => {
            a.dot(116, -112, 74, 60, a.radial([[0, '#FFE9A8', 0.95], [1, '#FFC765', 0]]));
            a.flat(roundRect(50, -84, 132, 9, 4), '#7F4A33');
            pot(a, 74, -84, 0.62, 'coral');
            pot(a, 102, -84, 0.62, 'yellow');
            pot(a, 131, -84, 0.62, 'turquoise');
            pot(a, 159, -84, 0.62, 'purple');
            a.line('M116 -140V-122', '#5B2F22', 3);
          });
          bead(a, 116, -116, 9, 'yellow');
          /* The roof: a wide band around the barrel. */
          extrude(a, `M-14 -84V-94A130 130 0 0 1 246 -94V-84A8 8 0 0 1 230 -84V-92A114 114 0 0 0 2 -92V-84A8 8 0 0 1 -14 -84Z`, shop.back(140), 'purple', { shade: 0.05, bevel: 4 });
          a.ball(116, -168, 35, 35, 'yellow', { gloss: false });
        });
      },
    },
    { name: 'cog', box: [182, 138, 84, 84], draw: (a) => a.group('translate(224 180)', () => cog(a)) },
    {
      box: [28, 270, 424, 176],
      draw: (a) => {
        /* The bench in front of the gate, with a toy that is not finished yet. */
        cast(a, 236, 396, 84, 0.3);
        for (const [x, y] of [[176, 402], [284, 410]] as const) plate(a, roundRect(x, y - 34, 13, 36, 4), 'bark', 0);
        slab(a, tile(236, 380, 150, 76, 8, 0.16), 14, TIMBER);
        a.group('translate(0 -16)', () => {
          extrude(a, polygon([[196, 380], [196, 346], [230, 350], [230, 384]], 0.14), [13, -9], 'coral', { shade: 0.08 });
          a.ring(213, 365, 9.5, 11, 5.5, 'cream');
          pot(a, 262, 384, 0.8, 'blue');
          a.group('translate(262 356) rotate(16)', () => { a.pill(-3, -40, 7, 46, 'yellow', { gloss: false }); a.flat('M-4 -38C-6 -48 0 -50 1 -58C4 -50 9 -47 5 -38Z', '#14B8A6'); });
          a.ball(292, 372, 12, 12, 'leaf');
        });
        /* Blocks to the right, pencils to the left. */
        cast(a, 392, 372, 52, 0.28);
        extrude(a, polygon([[356, 372], [356, 328], [400, 334], [400, 378]], 0.12), [15, -12], 'blue', { shade: 0.07 });
        a.flat(star(378, 353, 14, 6.5), '#FFE08A');
        extrude(a, polygon([[366, 326], [366, 292], [400, 297], [400, 331]], 0.12), [12, -10], 'yellow', { shade: 0.07 });
        a.dot(383, 311, 8, 9, '#FFFFFF', 0.9);
        a.ball(424, 366, 17, 17, 'coral');
        cast(a, 86, 366, 38, 0.28);
        for (const [x, h, angle, tip] of [[74, 60, -12, '#FF6B6B'], [90, 66, 4, '#8B5CF6'], [103, 58, 16, '#14B8A6']] as const) {
          a.group(`translate(${x} 344) rotate(${angle})`, () => { a.flat(roundRect(-6, -h, 12, h, 2), '#FFE9C2'); a.flat(roundRect(-6, -h + 10, 12, h, 2), tip); a.flat(`M-6 ${-h + 1}L0 ${-h - 13}L6 ${-h + 1}Z`, '#FFE9C2'); a.flat(`M-2.6 ${-h - 7}L0 ${-h - 13}L2.6 ${-h - 7}Z`, tip); });
        }
        a.solid('M62 322L67 366Q88 374 110 366L115 322Q88 332 62 322Z', 'turquoise', { shade: 0.12, inside: () => a.flat('M58 338Q88 348 118 338V350Q88 360 58 350Z', '#FFFFFF', 0.85) });
        a.dot(88, 322, 26.5, 5, '#0B6470');
        tufts(a, [[40, 388, 0.9], [136, 414, 0.8], [440, 396, 0.8], [330, 424, 0.7]], '#3FAE5C');
        blooms(a, [[56, 404, 24], [420, 412, 26]], 0.52, '#FFFFFF');
        blooms(a, [[78, 416, 20]], 0.46, '#FF9DB0');
      },
    },
  ],
};
