import { mix, RAMPS, roundRect, type RampName } from '../kit.ts';
import { onGround, poly, slab, tile, type Pt } from '../islands/diorama.ts';
import type { PlaceDrawing } from './tools.ts';

/** The envelope: a tall Zero that narrows towards its mouth. */
const ENVELOPE = 'M180 12C274 12 336 80 336 164C336 246 268 292 222 336H138C92 292 24 246 24 164C24 80 86 12 180 12Z';

/** One stripe between two meridians, given by how far they bulge at the widest point (-156 to 156). */
const gore = (from: number, to: number) => {
  const at = (bulge: number) => [180 + bulge * 0.62, 180 + bulge, 180 + bulge * 0.27] as const;
  const [a, b] = [at(from), at(to)];
  return `M180 8C${a[0]} 12 ${a[1]} 80 ${a[1]} 164C${a[1]} 246 ${a[2] + (a[1] - a[2]) * 0.55} 292 ${a[2]} 340H${b[2]}C${b[2] + (b[1] - b[2]) * 0.55} 292 ${b[1]} 246 ${b[1]} 164C${b[1]} 80 ${b[0]} 12 180 8Z`;
};

const STRIPES: [number, number, RampName][] = [[-157, -112, 'pink'], [-112, -44, 'snow'], [-44, 44, 'pink'], [44, 112, 'snow'], [112, 157, 'pink']];

/** The corners of the parcel on the ground: far, right, front, left. */
const corners = (w: number, d: number) => onGround([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], 180, 472, 24);
const along = ([ax, ay]: Pt, [bx, by]: Pt, t: number): Pt => [ax + (bx - ax) * t, ay + (by - ay) * t];
/** The ribbon on a side of the parcel, between two of its corners. */
const strip = (from: Pt, to: Pt, low: number, high: number) => {
  const [a, b] = [along(from, to, 0.41), along(from, to, 0.59)];
  return poly([[a[0], a[1] - low], [b[0], b[1] - low], [b[0], b[1] - high], [a[0], a[1] - high]]);
};
/** The ribbon across the lid, from the middle of one edge to the middle of the opposite one. */
const across = (a: Pt, b: Pt, c: Pt, d: Pt) => poly([along(a, b, 0.41), along(a, b, 0.59), along(c, d, 0.59), along(c, d, 0.41)]);

/** New things come through the air: a parcel under a balloon. */
export const parcel: PlaceDrawing = {
  width: 360,
  height: 556,
  pieces: [
    {
      name: 'load',
      box: [64, 316, 232, 240],
      pivot: [180, 330],
      draw: (a) => {
        a.line('M140 336L112 452M220 336L250 446M168 340L160 424M194 340L206 424', '#8C4E32', 5);
        a.group('translate(0 40)', () => {
          /* The parcel: a box with a lid, a ribbon and a bow. */
          const [, right, front, left] = corners(118, 108);
          slab(a, tile(180, 472, 128, 118, 24, 0.05), 74, 'turquoise');
          a.flat(strip(left, front, -2, 70), '#FBBF24');
          a.flat(strip(front, right, -2, 70), '#F08C1A');
          a.group('translate(0 -66)', () => {
            slab(a, tile(180, 472, 142, 132, 24, 0.07), 20, 'turquoise');
            const [far, r, f, l] = corners(142, 132);
            a.group('translate(0 -20)', () => a.flat(`${across(far, r, l, f)}${across(l, far, f, r)}`, '#FFD65C'));
            a.flat(strip(l, f, 0, 20), '#FBBF24');
            a.flat(strip(f, r, 0, 20), '#F08C1A');
          });
          a.group('translate(180 390)', () => {
            for (const side of [-1, 1]) a.group(`scale(${side} 1)`, () => {
              a.solid('M0 4C10 -34 56 -46 62 -18C66 4 30 14 0 4Z', 'yellow', { shade: 0.1 });
              a.dot(36, -14, 13, 7, '#C9620F', 0.45, -22);
            });
            a.ball(0, 0, 13, 12, 'yellow');
          });
        });
      },
    },
    {
      box: [16, 0, 328, 366],
      draw: (a) => {
        a.solid(ENVELOPE, 'pink', {
          shade: 0.03,
          inside: () => {
            for (const [from, to, paint] of STRIPES) {
              const r = RAMPS[paint];
              a.flat(gore(from, to), a.linear([[0, from < 0 ? r.light : r.base], [0.5, r.base], [1, from < 0 ? r.base : mix(r.base, r.deep, 0.7)]], 0));
            }
            a.flat('M10 188Q180 246 350 188V226Q180 288 10 226Z', '#8B5CF6');
            a.flat('M10 188Q180 246 350 188V194Q180 252 10 194Z', '#CDB8FF', 0.9);
            for (const x of [-124, -84, -42, 0, 42, 84, 124]) a.dot(180 + x, 236 - (x * x) / 560, 10, 10.5, '#FFFFFF');
            a.flat(ENVELOPE, a.radial([[0, '#FFFFFF', 0.5], [0.45, '#FFFFFF', 0], [0.72, '#7A2F9E', 0], [1, '#7A2F9E', 0.5]], 0.34, 0.26, 0.86));
          },
        });
        a.shine(92, 92, 17, 40, 34, 0.62);
        a.shine(74, 150, 9, 15, 10, 0.5);
        a.solid(roundRect(128, 326, 104, 24, 12), 'yellow', { shade: 0.14 });
      },
    },
  ],
};
