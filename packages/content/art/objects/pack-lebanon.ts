/**
 * The Lebanon pack: places, dishes and things that every child in Lebanon knows.
 * Proportions follow the real ones, because teachers will look for them.
 */
import { object } from '../define.ts';
import { limb, move, oval } from './animals-wild.ts';
import { glow, put, rad, round, type Point } from './fruits.ts';
import { dusk, facet, mass } from './nature.ts';
import { arc, bar, camera, lay, poly, type Space } from './toys-music.ts';
import { Art, blob, INK, mix, RAMPS, type Ramp } from '../../../art/src/kit.ts';
import { smoothLine } from '../../../art/src/scenery.ts';

/* ---------- materials ---------- */

const BRASS: Ramp = { light: '#FFF0B4', base: '#F2B93F', deep: '#C98224', shade: '#8A4F1C' };
const CHINA: Ramp = { light: '#FFFFFF', base: '#F6F8FF', deep: '#C6D1F0', shade: '#93A2D4' };
const HONEY: Ramp = { light: '#FFF1C4', base: '#F6C878', deep: '#D89545', shade: '#925827' };
const COFFEE: Ramp = { light: '#B9825C', base: '#6B3E2C', deep: '#4A2822', shade: '#331A19' };
const FELT: Ramp = { light: '#F4777C', base: '#CF2539', deep: '#9A153A', shade: '#660D34' };
const SILK: Ramp = { light: '#565B7E', base: '#24273F', deep: '#15172B', shade: '#0B0C1B' };

/* ---------- helpers ---------- */

/** Short strokes with round ends that all share one path: grains, seeds, chopped herbs. */
const grains = (list: [x: number, y: number, dx: number, dy: number][]) => list.map(([x, y, dx, dy]) => `M${round(x)} ${round(y)}l${round(dx)} ${round(dy)}`).join('');

/** Points spread evenly over a disc of radius 1, from its middle to its edge: [x, y, a number from 0 to 1 that looks random]. */
const spread = (count: number, phase = 0): [number, number, number][] =>
  Array.from({ length: count }, (_, i) => {
    const [r, t] = [Math.sqrt((i + 0.5) / count), (i + phase) * 2.39996];
    return [r * Math.cos(t), r * Math.sin(t), Math.abs(Math.sin((i + phase) * 12.9898) * 43758.5453) % 1];
  });

type Span = [from: number, to: number];

/** Flat faces whose corners are a little soft: a line in the same colour goes around each of them and closes the seams. */
const faces = (a: Art, list: [d: string, paint: string][], soft = 1.6) =>
  a.raw(`<g stroke-width="${soft}" stroke-linejoin="round">${list.map(([d, paint]) => `<path d="${d}" fill="${paint}" stroke="${paint}"/>`).join('')}</g>`);

/** The colours of a thing with flat sides: what faces up, what faces us, and what faces right, away from the sun. */
const sides = (paint: Ramp) => ({ top: mix(paint.base, paint.light, 0.9), front: mix(paint.base, paint.deep, 0.15), right: mix(paint.deep, paint.shade, 0.12) });

/** A stone of any outline. Its corners [x, y] run from the lower left up, to the right and down again; it reaches from z0 to z1. */
function stone(a: Art, at: Space, corners: Point[], [z0, z1]: Span, paint: Ramp, front?: string, soft?: number) {
  const tone = sides(paint);
  const seen = corners.flatMap(([x, y], i): [string, string][] => {
    const [u, v] = corners[(i + 1) % corners.length];
    const [p, q, r] = [at(x, y, z1), at(u, v, z1), at(u, v, z0)];
    if ((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) >= 0) return [];
    return [[poly(p, q, r, at(x, y, z0)), mix(tone.top, tone.right, Math.max(0, y - v) / Math.hypot(u - x, y - v))]];
  });
  faces(a, [...seen, [poly(...corners.map(([x, y]) => at(x, y, z1))), front ?? tone.front]], soft);
}

/** A block of stone or wood in space: its top, its lit front and its right side in the shade. */
const block = (a: Art, at: Space, [x0, x1]: Span, [y0, y1]: Span, depth: Span, paint: Ramp, front?: string, soft?: number) => stone(a, at, [[x0, y0], [x0, y1], [x1, y1], [x1, y0]], depth, paint, front, soft);

/** Draws a part once and shows it at several places. The light is right on all of them, because nothing is turned. The answer shows it at more places. */
function stamp(a: Art, name: string, places: Point[], content: (part: Art) => void) {
  const part = new Art(`${a.name}-${name}`);
  content(part);
  const id = a.def((key) => `<g id="${key}">${part.inner()}</g>`);
  const show = (spots: Point[]) => a.raw(spots.map(([x, y]) => `<use href="#${id}" x="${x}" y="${y}"/>`).join(''));
  show(places);
  return show;
}

export default [
  object('pigeon-rocks', (a) => a.group('translate(0 -8)', () => {
    const { red, turquoise } = RAMPS;
    const lime: Ramp = { light: '#FFF8E4', base: '#EEDCB8', deep: '#CDAA7B', shade: '#8B6858' };
    const scrub: Ramp = { light: '#DCE88E', base: '#A0BC58', deep: '#6C9948', shade: '#46703F' };
    type Ridge = Point[];
    /** Where a ridge of the rock is at the height `y`. */
    const on = (ridge: Ridge, y: number): Point => {
      const i = Math.min(ridge.length - 2, Math.max(0, ridge.findIndex(([, py]) => py > y) - 1));
      const [[x0, y0], [x1, y1]] = [ridge[i], ridge[i + 1]];
      return [round(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)), y];
    };
    const plane = (one: Ridge, two: Ridge) => `M${[...one, ...[...two].reverse()].map((p) => p.join(' ')).join('L')}Z`;
    // The sea, seen a little from above.
    const sea = blob([[18, 426], [58, 384], [150, 360], [262, 352], [372, 360], [456, 384], [494, 426], [458, 464], [372, 480], [286, 474], [200, 486], [112, 476], [48, 460]], 0.95);
    a.flat(put(sea, 0, 12), '#1A5DB4');
    a.clip(sea, () => {
      a.flat(sea, a.linear([[0, '#69CDF0'], [0.42, '#2F9CE2'], [1, '#1C6FC9']]));
      // The rocks mirror themselves in the water.
      a.line('M64 464L168 462M92 475L142 474M304 432L352 431M316 442L340 442M382 446L466 443M404 457L446 456', '#FFEFCB', 6, 0.5);
      a.line('M30 440q8 -6 16 0M206 460q11 -7 22 0t22 0M330 466q9 -6 18 0M222 378q8 -5 16 0', '#FFFFFF', 5, 0.75);
      a.raw([
        blob([[26, 428], [60, 406], [140, 402], [206, 412], [204, 432], [164, 446], [128, 446], [100, 456], [66, 448], [42, 446]], 0.95),
        blob([[284, 402], [316, 392], [360, 400], [364, 412], [342, 422], [318, 420], [290, 422]], 0.95),
        blob([[358, 414], [398, 400], [462, 398], [484, 408], [474, 424], [450, 430], [424, 440], [390, 434], [370, 434]], 0.95),
      ].map((d) => `<path d="${d}" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="10" stroke-linejoin="round" opacity=".92"/>`).join(''));
    });
    // Layers of old sea floor. The wind hollows out the soft ones, so the hard ones throw a shade: each hollow runs over the ridges `from` … `to` and gets thin at its ends.
    const hollows = (ridges: Ridge[], bend: number[], list: [y: number, from: number, to: number, thick: number][]) => {
      const edges = list.map(([y, from, to, thick]) => {
        const stops = [...new Set([from, ...Array.from({ length: 13 }, (_, i) => i / 3).filter((s) => s > from + 0.1 && s < to - 0.1), to])];
        const point = (s: number, drop: number) => {
          const i = Math.min(ridges.length - 2, Math.floor(s));
          const [p, q] = [on(ridges[i], y - bend[i]), on(ridges[i + 1], y - bend[i + 1])];
          return `${round(p[0] + (q[0] - p[0]) * (s - i))} ${round(p[1] + (q[1] - p[1]) * (s - i) + drop)}`;
        };
        const deep = (s: number) => thick * Math.max(0, Math.sin((Math.PI * (s - from)) / (to - from))) ** 0.6;
        return [stops.map((s) => point(s, 0)), stops.map((s) => point(s, deep(s)))];
      });
      a.line(edges.map(([, low]) => `M${low.join('L')}`).join(''), '#FFFFFF', 3, 0.65);
      a.flat(edges.map(([high, low]) => `M${high.join('L')}L${[...low].reverse().join('L')}Z`).join(''), mix(lime.deep, lime.shade, 0.45), 0.85);
    };

    /* The big rock is one block with an arch low at its foot, which leaves a slim leg on the right. Its ridges run from top to bottom. */
    const left: Ridge = [[54, 120], [46, 160], [57, 204], [41, 248], [52, 294], [38, 338], [47, 374], [26, 410], [30, 436]];
    const edge: Ridge = [[106, 126], [92, 176], [110, 230], [90, 286], [104, 340], [84, 392], [98, 454]];
    const turn: Ridge = [[214, 120], [198, 168], [218, 218], [200, 266], [214, 316], [204, 360], [196, 440]];
    const side: Ridge = [[296, 110], [284, 158], [302, 212], [292, 268], [312, 330], [318, 424]];
    const right: Ridge = [[326, 104], [320, 156], [336, 208], [330, 262], [344, 318], [350, 366], [366, 404]];
    // Through the arch you see how thick the rock is.
    a.flat('M244 276L304 290L304 416L272 410L270 354L260 312Z', a.linear([[0, '#6F4C4A'], [1, mix(lime.deep, lime.shade, 0.7)]]));
    const big = facet([[54, 120, 10], [84, 90, 14], [152, 72, 20], [236, 66, 20], [304, 78, 14], [326, 104, 10], [320, 156, 10], [336, 208, 12], [330, 262, 12], [344, 318, 12], [350, 366, 12], [366, 404, 8], [322, 420, 10], [290, 412, 6], [288, 360, 12], [280, 312, 18], [250, 276, 24], [216, 296, 20], [200, 342, 14], [198, 402, 10], [186, 436, 14], [100, 454, 16], [28, 436, 10], [26, 410, 10], [47, 374, 10], [38, 338, 10], [52, 294, 10], [41, 248, 10], [57, 204, 10], [46, 160, 10]]);
    mass(a, big, lime, 9, () => {
      a.flat(plane(left, edge), '#FFFFFF', 0.42);
      a.flat(plane(turn, side), lime.deep, 0.42);
      a.flat(plane(side, right), lime.deep, 0.95);
      // The hollow above the arch.
      a.flat('M268 196L280 226L272 252L292 292L298 350L282 318L250 276L226 290L250 252L246 224Z', a.linear([[0, lime.shade, 0.1], [1, lime.shade, 0.75]]));
      hollows([left, edge, turn, side, right], [8, 0, 0, 6, 13], [
        [152, 0, 4, 6], [178, 1.25, 2.6, 6], [204, 0, 1.7, 8], [213, 2.1, 4, 7], [240, 0.1, 0.95, 4], [250, 1, 2.2, 7], [262, 3, 4, 5], [270, 0.75, 1.5, 5], [290, 0, 1.75, 8], [301, 3.1, 4, 6], [318, 0.9, 1.9, 4],
        [345, 0, 1.5, 8], [343, 3, 4, 5], [372, 0.6, 1.9, 5], [382, 3, 4, 6], [400, 0, 1.4, 7],
      ]);
      a.line('M292 330L311 334M291 372L315 375M292 396L318 400', lime.shade, 2.4, 0.4);
      a.flat('M10 424L96 440L200 420L200 470L10 470ZM280 398L324 408L376 392L376 440L280 440Z', lime.shade, 0.32);
    });
    const slim: Ridge[] = [
      [[394, 190], [382, 240], [392, 294], [374, 342], [382, 380], [354, 416]],
      [[418, 192], [406, 242], [420, 298], [402, 348], [410, 392], [398, 436]],
      [[446, 186], [438, 238], [450, 294], [440, 344], [452, 392], [450, 434]],
      [[464, 178], [456, 236], [470, 296], [466, 352], [492, 408]],
    ];
    mass(a, facet([[394, 190, 10], [400, 162, 10], [424, 140, 12], [448, 146, 10], [464, 178, 10], [456, 236, 10], [470, 296, 12], [466, 352, 12], [490, 404, 8], [466, 424, 10], [408, 434, 12], [354, 420, 8], [382, 380, 10], [374, 342, 10], [392, 294, 10], [382, 240, 10]]), lime, 7, () => {
      a.flat(plane(slim[0], slim[1]), '#FFFFFF', 0.42);
      a.flat(plane(slim[2], slim[3]), lime.deep, 0.95);
      hollows(slim, [5, 0, 0, 6], [[222, 0, 3, 5], [246, 0.9, 2.3, 4], [270, 0, 1.8, 7], [286, 1.8, 3, 6], [316, 0, 2.2, 6], [332, 2, 3, 5], [354, 0.2, 3, 7], [386, 0, 2, 5]]);
      a.flat('M340 408L404 420L450 418L500 396L500 450L340 450Z', lime.shade, 0.32);
    });
    // The tops are flat and green: grass and low bushes grow there and hang over the edge.
    const fringe = (from: Point, bumps: Point[]) => bumps.reduce(([path, [px, py]]: [string, Point], [x, y]): [string, Point] => [`${path}Q${round((px + x) / 2 - 2)} ${Math.max(py, y) + 15} ${x} ${y}`, [x, y]], ['', from])[0];
    const meadow = `M330 108C336 96 322 82 306 76C280 66 262 62 236 62C188 62 140 68 92 84C70 92 48 110 50 126${fringe([50, 126], [[68, 130], [94, 126], [112, 132], [138, 122], [158, 126], [186, 116], [204, 121], [232, 112], [252, 118], [276, 108], [294, 114], [314, 105], [330, 108]])}Z`;
    a.clip(big, () => a.flat(move(meadow, 3, 9), lime.shade, 0.4));
    mass(a, meadow, scrub, 6, () => a.flat('M40 50L345 50L345 90C240 74 160 80 36 110Z', scrub.light, 0.42));
    const crown = `M466 182C468 166 456 140 438 136C416 132 392 156 388 188${fringe([388, 188], [[402, 192], [420, 186], [436, 190], [452, 180], [466, 182]])}Z`;
    mass(a, crown, scrub, 5);
    stamp(a, 'bush', [[128, 82], [274, 74], [196, 70], [424, 152]], (b) => mass(b, 'M-26 6C-34 -4 -24 -16 -14 -14C-8 -22 6 -22 10 -15C20 -18 32 -8 28 4C24 12 -20 13 -26 6Z', scrub, 4));
    // A boat for visitors sails through the arch.
    const boat = (d: string) => put(d, 243, 407, 0, 0.74);
    a.flat(boat('M-46 10C-30 4 30 4 48 8C50 18 22 22 0 22C-24 22 -50 20 -46 10Z'), '#FFFFFF', 0.85);
    a.line(boat('M-14 -8L-14 -32M16 -8L16 -32'), '#FFFFFF', 3.4);
    mass(a, boat('M-42 -14L38 -12C36 4 28 14 18 14L-16 14C-28 14 -38 2 -42 -14Z'), CHINA, 3, () => a.flat(boat('M-50 -20L50 -20L50 -4L-50 -5Z'), red.base));
    mass(a, boat('M-22 -42C-22 -47 24 -47 24 -42L30 -29L-28 -29Z'), turquoise, 3);
  })),

  object('baalbek-temple', (a) => a.group('translate(7 -7)', () => {
    const { leaf, red } = RAMPS;
    const zoom = 0.97;
    const at = camera(240, 446, 18, 12, zoom);
    const here = camera(0, 0, 18, 12, zoom);
    const sunny = a.linear([[0, mix(HONEY.base, HONEY.light, 0.55)], [0.45, HONEY.base], [1, mix(HONEY.base, HONEY.deep, 0.5)]], 15);
    const dim = a.linear([[0, mix(HONEY.base, HONEY.deep, 0.45)], [1, mix(HONEY.deep, HONEY.shade, 0.15)]], 15);
    /** Joints between stones: a dark line with a lit edge beside it. */
    const joints = (list: number[], [y0, y1]: Span, z: number) => {
      const d = list.map((x) => `M${x} ${y0}L${x} ${y1}`).join('');
      a.line(lay(d, (u, v) => at(u + 2, v, z)), HONEY.light, 1.8, 0.75);
      a.line(lay(d, (u, v) => at(u, v, z)), HONEY.shade, 2.2, 0.5);
    };
    /** The shade that a stone above throws on the stone below. */
    const under = (x0: number, x1: number, y: number, z: number, high: number) => a.flat(poly(at(x0, y, z), at(x1, y, z), at(x1, y - high, z), at(x0 + 4, y - high, z)), HONEY.shade, 0.4);
    // The stairs of the temple are made of huge blocks.
    stone(a, at, [[-226, -24], [-226, 9], [-198, 9], [-190, 14], [226, 14], [226, -24]], [-46, 58], HONEY, sunny);
    joints([-120, -18, 92, 172], [-23, 13], 58);
    a.flat(poly(at(-212, 14, 44), at(214, 14, 44), at(218, 14, 36), at(212, 14, -34), at(-212, 14, 36)), HONEY.shade, 0.3);
    stone(a, at, [[-212, 14], [-212, 42], [212, 42], [212, 14]], [-34, 36], HONEY, sunny);
    joints([-160, -66, 40, 136], [15, 41], 36);
    // Six columns, all alike: a base, a smooth shaft made of three drums, and a capital with acanthus leaves.
    const bend = 0.208 * 1.33;
    const front = (r: number, y: number) => `C${-r} ${round(r * bend - y)} ${r} ${round(r * bend - y)} ${r} ${-y}`;
    const drum = (r0: number, y0: number, r1: number, y1: number) => `M${-r0} ${-y0}${front(r0, y0)}L${r1} ${-y1}C${r1} ${round(-y1 - r1 * bend)} ${-r1} ${round(-y1 - r1 * bend)} ${-r1} ${-y1}Z`;
    const places = [0, 1, 2, 3, 4, 5].map((i): Point => at(-180 + i * 72, 42, 0));
    a.clip(poly(at(-212, 42, 36), at(212, 42, 36), at(212, 42, -34), at(-212, 42, -34)), () => a.flat(places.map(([x, y]) => poly([x + 14, y + 7], [x + 30, y + 6], [x + 48, y - 6], [x + 22, y - 9])).join(''), HONEY.shade, 0.3));
    stamp(a, 'column', places, (c) => {
      const rounded = c.linear([[0, mix(HONEY.base, HONEY.deep, 0.3)], [0.2, HONEY.light], [0.4, mix(HONEY.base, HONEY.light, 0.35)], [0.7, mix(HONEY.base, HONEY.deep, 0.5)], [0.92, mix(HONEY.deep, HONEY.shade, 0.4)], [1, HONEY.deep]], 0);
      block(c, here, [-21, 21], [0, 8], [-21, 21], HONEY);
      c.flat(drum(21, 9, 21, 14), rounded);
      c.flat(drum(17.5, 14, 17.5, 17), HONEY.deep);
      c.flat(drum(19.5, 17, 19.5, 21), rounded);
      const shaft = `M-16.5 -21${front(16.5, 21)}C17.2 -110 16 -190 14 -250L-14 -250C-16 -190 -17.2 -110 -16.5 -21Z`;
      c.flat(shaft, rounded);
      c.clip(shaft, () => {
        const ring = (r: number, y: number) => `M${-r} ${-y}${front(r, y)}`;
        c.line(ring(18, 95) + ring(17, 172), HONEY.light, 1.8, 0.8);
        c.line(ring(18, 97) + ring(17, 174), HONEY.shade, 2.2, 0.55);
        c.line(ring(16, 245), HONEY.shade, 7, 0.28);
      });
      // The capital: two rows of leaves around a bell, curls at the corners, a square stone on top.
      c.flat(drum(16, 248, 16, 252), rounded);
      c.flat('M-14 -251C-15 -264 -18 -278 -23 -290L23 -290C18 -278 15 -264 14 -251Z', c.linear([[0, HONEY.deep], [1, HONEY.shade]], 0));
      const acanthus = 'M-4 0C-8 -2 -9 -6 -6 -8C-9 -10 -8 -14 -5 -14C-6 -18 -3 -21 0 -22C3 -21 6 -18 5 -14C8 -14 9 -10 6 -8C9 -6 8 -2 4 0Z';
      const leaflet = c.linear([[0, HONEY.light], [0.55, HONEY.base], [1, HONEY.deep]], 60);
      const leaves = (list: [x: number, y: number, lean: number, size: number][]) => list.forEach(([x, y, lean, size]) => {
        c.flat(put(acanthus, x + 0.9, y + 1.1, lean, size), mix(HONEY.deep, HONEY.shade, 0.35));
        c.flat(put(acanthus, x - 0.3, y - 0.3, lean, size), leaflet);
        c.line(put('M0 -1L0 -16', x, y, lean, size), HONEY.shade, 1.5, 0.45);
      });
      leaves([[-14, -256, -24, 1.25], [14, -256, 24, 1.25], [-6, -256, -8, 1.45], [7, -256, 8, 1.45]]);
      for (const x of [-21, 21]) {
        c.ball(x, -286, 5.4, 5.2, HONEY, { gloss: false, shade: 0.16 });
        c.dot(x, -286, 1.9, 1.9, HONEY.shade, 0.75);
      }
      leaves([[-12.5, -250, -16, 0.95], [13, -250, 16, 0.95], [0, -248, 0, 1.05]]);
      block(c, here, [-25, 25], [292, 299], [-21, 21], HONEY);
    });
    // One long piece of the stone beams is still up there. Its top is broken.
    const y = 341;
    stone(a, at, [[-206, y], [-206, y + 13], [206, y + 13], [206, y]], [-20, 20], HONEY, sunny);
    stone(a, at, [[-208, y + 13], [-208, y + 27], [208, y + 27], [208, y + 13]], [-22, 24], HONEY, sunny);
    joints([-108, -36, 36, 108], [y + 14, y + 26], 24);
    joints([-108, -36, 36, 108], [y + 1, y + 12], 20);
    stone(a, at, [[-200, y + 27], [-197, y + 35], [-184, y + 38], [-178, y + 47], [204, y + 47], [204, y + 27]], [-18, 18], HONEY, dim);
    stamp(a, 'console', Array.from({ length: 15 }, (_, i) => at(-150 + i * 24.6, y + 28, 18)), (c) => block(c, here, [-5, 5], [0, 19], [0, 7], HONEY, undefined, 1));
    under(-146, 204, y + 47, 25.5, 6);
    stone(a, at, [[-150, y + 47], [-146, y + 55], [-128, y + 57], [-120, y + 65], [-78, y + 65], [-70, y + 57], [-52, y + 57], [-46, y + 65], [212, y + 65], [212, y + 47]], [-28, 34], HONEY, sunny);
    joints([-20, 56, 132], [y + 48, y + 64], 34);
    stone(a, at, [[16, y + 65], [24, y + 73], [70, y + 73], [82, y + 82], [216, y + 82], [216, y + 65]], [-31, 38], HONEY, sunny);
    joints([120], [y + 66, y + 81], 38);
    // Spring in the ruins: grass and a few poppies.
    const grass = 'M-22 6C-24 -4 -28 -12 -34 -18C-22 -16 -16 -10 -13 -4C-14 -14 -14 -24 -18 -32C-8 -26 -4 -14 -3 -4C0 -16 6 -24 14 -28C10 -20 9 -12 9 -4C14 -12 22 -16 32 -17C24 -11 20 -4 19 6C10 11 -12 11 -22 6Z';
    for (const [px, py, s] of [[50, 460, 0.95], [178, 474, 0.7], [440, 486, 1]] as const) mass(a, put(grass, px, py, 0, s), leaf, 3);
    a.line('M50 458C50 446 56 438 60 430M44 460C40 452 36 450 32 446M430 484C430 476 426 470 424 464', leaf.deep, 3);
    // Seen from the front a poppy is four round petals around a dark middle.
    const poppy = 'M0 -4C-3 -12 -13 -10 -12 -2C-18 3 -10 12 -3 8C2 14 13 10 11 2C16 -4 9 -14 0 -4Z';
    for (const [px, py, s] of [[61, 428, 0.92], [30, 443, 0.7], [423, 461, 0.8]] as const) {
      mass(a, put(poppy, px, py, 0, s), red, 2);
      a.dot(px, py + 1, 2.6 * s, 2.4 * s, '#4A1033');
    }
  })),

  object('phoenician-ship', (a) => {
    const oak: Ramp = { light: '#F6C88C', base: '#CE8A48', deep: '#A4622F', shade: '#6B3A24' };
    const spar: Ramp = { light: '#F0C795', base: '#B87C4A', deep: '#8A5531', shade: '#593321' };
    // The famous purple of Tyre, made from sea snails.
    const purple: Ramp = { light: '#D27DB9', base: '#A2347F', deep: '#7A2064', shade: '#4E144B' };
    const linen: Ramp = { light: '#FFFFFF', base: '#FFF4DE', deep: '#EFD8AE', shade: '#C39C70' };
    const clay: Ramp = { light: '#FFB98A', base: '#E57F4B', deep: '#BC5733', shade: '#7E3427' };
    const rope = (d: string) => a.line(d, spar.shade, 2.6, 0.75);
    // Ropes hold the mast; they end behind the hull.
    rope('M256 50L84 300M256 50L400 290');
    a.tube('M256 330L256 42', 15, spar);
    a.ball(256, 38, 10, 10, BRASS, { shade: 0.14 });
    // Jars of oil and wine stand on the deck.
    stamp(a, 'jar', [[142, 306], [186, 316], [310, 317], [354, 308]], (b) => {
      b.line('M-9 -30C-24 -30 -24 -10 -15 0M9 -30C24 -30 24 -10 15 0', clay.deep, 5);
      mass(b, 'M-9 -36L9 -36L8 -20C24 -10 24 16 18 30L-18 30C-24 16 -24 -10 -8 -20Z', clay, 4);
      mass(b, bar(-13, -42, 26, 9, 4), clay, 2);
    });
    // The hull and its two high ends are one great curve.
    const gunwale: Point[] = [[104, 296], [186, 336], [318, 336], [398, 290]];
    const keel: Point[] = [[44, 280], [58, 502], [436, 506], [452, 292]];
    /** A line along the hull: 0 is its upper edge, 1 the keel. */
    const along = (t: number, back = false) => {
      const p = gunwale.map(([x, y], i) => [x + (keel[i][0] - x) * t, y + (keel[i][1] - y) * t].map(round).join(' '));
      return back ? `L${p[3]}C${p[2]} ${p[1]} ${p[0]}` : `M${p[0]}C${p[1]} ${p[2]} ${p[3]}`;
    };
    const horse = 'C391 262 384 230 387 200C390 170 402 150 420 139L426 112C436 118 441 126 442 136C456 146 472 162 484 180C492 190 492 200 485 205C478 210 470 207 463 200C458 202 452 204 446 203C440 208 438 218 441 232C446 254 452 274 451 296';
    const hull = `M74 150C80 212 86 262 104 296C186 336 318 336 397 292${horse}C436 392 360 450 250 450C140 450 58 386 48 284C40 236 38 194 46 150Z`;
    a.flat('M404 146C402 130 406 120 414 114C422 122 424 134 422 146Z', oak.shade);
    mass(a, hull, oak, 13, () => {
      a.line(along(0.5) + along(0.68) + along(0.85), oak.shade, 3, 0.45);
      a.line(move(along(0.5) + along(0.68) + along(0.85), 0, 3), oak.light, 2, 0.5);
      a.flat(`${along(0.06)}${along(0.27, true)}Z`, purple.base);
      a.flat(`${along(0.3)}${along(0.37, true)}Z`, oak.shade, 0.55);
      a.line(along(0.06) + along(0.27), BRASS.base, 4);
      a.dot(150, 270, 120, 90, glow(a, '#FFFFFF', 0.25));
    });
    // The horse on the bow: its mane, eye, nostril and mouth.
    mass(a, 'M441 137C434 132 424 132 418 138C404 138 394 148 394 160C382 166 376 178 380 190C370 200 370 214 378 222C372 234 374 248 384 254C382 262 386 270 393 272C394 262 390 250 396 240C390 228 392 216 400 206C396 194 402 182 412 176C410 164 416 156 426 154C436 154 444 146 441 137Z', BRASS, 4);
    a.flat('M448 165C451 158 460 158 464 165C460 171 452 171 448 165Z', INK);
    a.dot(455, 162.8, 1.8, 1.8, '#FFFFFF');
    a.dot(480, 187, 2.8, 2.3, oak.shade, 0.9, 40);
    a.line('M484 199C478 198 472 195 468 191', oak.shade, 2.8, 0.7);
    a.line('M444 200C437 197 432 190 432 182', oak.shade, 3, 0.4);
    a.tube('M389 262L448 252', 9, BRASS, { gloss: false });
    // The stern ends like the tail of a fish.
    mass(a, 'M60 166C44 156 30 134 26 108C40 112 52 120 61 130C70 118 84 110 98 108C96 134 80 156 74 166Z', BRASS, 5, () => a.line('M60 160C54 142 46 128 38 118M66 160C72 142 80 128 88 118', BRASS.shade, 2.6, 0.45));
    a.tube('M45 169L77 169', 9, BRASS, { gloss: false });
    a.tube('M104 296C186 336 318 336 398 290', 13, spar);
    // One square sail with stripes, full of wind.
    const edge = (f: number): Point[] => ([[[122, 88], [370, 70]], [[98, 150], [396, 132]], [[104, 222], [400, 202]], [[126, 286], [380, 268]]] as Point[][]).map(([l, r]) => [l[0] + (r[0] - l[0]) * f, l[1] + (r[1] - l[1]) * f]);
    const text = (p: Point) => p.map(round).join(' ');
    const [l, r] = [edge(0), edge(1)];
    const sail = `M${text(l[0])}L${text(r[0])}C${text(r[1])} ${text(r[2])} ${text(r[3])}C316 238 196 246 ${text(l[3])}C${text(l[2])} ${text(l[1])} ${text(l[0])}Z`;
    mass(a, sail, purple, 11, () => {
      a.flat([1, 3, 5].map((i) => {
        const [p, q] = [edge(i / 7), edge((i + 1) / 7)];
        return `M${text(p[0])}L${text(q[0])}C${text(q[1])} ${text(q[2])} ${text(q[3])}L${text(p[3])}C${text(p[2])} ${text(p[1])} ${text(p[0])}Z`;
      }).join(''), linen.base);
      dusk(a, sail, 11, '#7A2A4E', 0.2);
      a.dot(200, 130, 110, 70, glow(a, '#FFFFFF', 0.45));
      a.flat('M90 60L410 60L410 94L90 112Z', a.linear([[0, purple.shade, 0.4], [1, purple.shade, 0]]));
    });
    a.tube('M102 91L390 69', 13, spar);
    a.line(Array.from({ length: 7 }, (_, i) => `M${round(140 + i * 35.4)} ${round(80 - i * 2.7)}l3 16`).join(''), BRASS.base, 5);
    rope('M128 284L108 300M380 268L394 288');
    // Oars, all pulled together.
    const oars: Point[] = [[144, 354], [188, 370], [232, 377], [276, 377], [320, 370], [364, 353]];
    a.clip(hull, () => a.line(oars.map(([x, y]) => `M${x + 5} ${y + 6}L${x - 36} ${y + 104}`).join(''), oak.shade, 9, 0.35));
    stamp(a, 'oar', oars, (b) => {
      b.dot(1, 0, 9, 7, oak.shade);
      b.tube('M0 0L-30 74', 8, linen, { gloss: false });
      mass(b, 'M-26 62C-20 66 -20 74 -24 84C-30 100 -36 108 -44 108C-52 106 -50 94 -44 80C-40 70 -34 62 -26 62Z', linen, 3);
    });
  }),

  object('oud', (a) => {
    const spruce: Ramp = { light: '#FFF2D2', base: '#F8DCA6', deep: '#E0B26C', shade: '#A46C35' };
    const walnut: Ramp = { light: '#D9965C', base: '#9C5530', deep: '#74391F', shade: '#4A2317' };
    const maple: Ramp = { light: '#FFDDA6', base: '#E9A95F', deep: '#C17E3B', shade: '#7F4A24' };
    const ebony: Ramp = { light: '#8F6150', base: '#4C2A22', deep: '#361B19', shade: '#241012' };
    // Everything is drawn along the neck and then turned: x runs from the belly to the pegs, y to the lower right.
    const [ox, oy, lean, size] = [188, 284, -48, 1.05];
    const at = (d: string) => put(d, ox, oy, lean, size);
    const spot = (x: number, y: number) => at(`${x} ${y}`).split(' ').map(Number) as Point;
    /** The outline of the body. For the strips behind the face its lower side bulges out by `e`; at the neck they all meet. */
    const pear = (e = 0) => `M130 -17C92 -30 44 -112 -48 -113C-118 -113 -164 -62 -164 0C${-164 - e * 0.2} ${62 + e * 0.6} ${-122 - e * 0.1} ${113 + e} ${-48} ${113 + e}C${46} ${112 + e} ${94} ${30 + e * 0.75} ${142} 17Z`;

    /* The pegbox is bent back sharply, with pegs on both sides. */
    const box = [[258, 2], [274, 26], [272, 56], [262, 84], [264, 112]] as Point[];
    const along = (t: number): Point => {
      const i = Math.min(box.length - 2, Math.floor(t));
      return [box[i][0] + (box[i + 1][0] - box[i][0]) * (t - i), box[i][1] + (box[i + 1][1] - box[i][1]) * (t - i)];
    };
    const pegs = (spots: number[], away: number) => stamp(a, away > 0 ? 'outer' : 'inner', spots.map((t) => spot(...along(t))), (b) => {
      const peg = (d: string) => put(d, 0, 0, away > 0 ? -42 : 138, 1);
      b.line(peg('M0 0L24 0'), ebony.base, 6);
      mass(b, peg('M20 -4C26 -8 34 -9 38 -5C41 -2 41 2 38 5C34 9 26 8 20 4Z'), ebony, 2);
      b.shine(...(peg('30 -2').split(' ').map(Number) as Point), 3.4, 1.8, -30, 0.55);
    });
    pegs([0.75, 1.3, 1.85, 2.4, 2.95, 3.5], 1);
    pegs([1.05, 1.6, 2.15, 2.7, 3.25], -1);
    const spine = smoothLine(box);
    a.tube(at(spine), 25, walnut, { gloss: false });
    a.line(at(spine), ebony.shade, 9, 0.75);
    a.line(move(at(spine), -7, -7), walnut.light, 3.4, 0.8);
    a.ball(...spot(264, 118), 14.5, 13.5, walnut, { shade: 0.14 });

    /* The belly is glued from thin strips of wood. We see a few of them behind the face. */
    const bowl = at(pear(44));
    a.clip(bowl, () => {
      for (let k = 6; k > 0; k--) a.raw(`<path d="${at(pear(k * 7.4))}" fill="${k % 2 ? maple.base : walnut.base}" stroke="${walnut.shade}" stroke-width="1.6" stroke-opacity=".6"/>`);
      a.flat(bowl, a.linear([[0, walnut.shade, 0], [0.55, walnut.shade, 0], [1, walnut.shade, 0.6]], 42));
    });
    mass(a, move(at('M96 -20L254 -15L254 15L96 24Z'), 8, 7), walnut, 3);

    /* The face of pale spruce with its inlaid edge. */
    const face = at(pear());
    mass(a, face, spruce, 12, () => {
      a.line(at('M-150 -44L90 -44M-160 -22L110 -22M-164 0L120 0M-160 22L110 22M-150 44L90 44M-140 66L60 66M-140 -66L60 -66M-120 88L20 88M-120 -88L20 -88'), spruce.deep, 2, 0.35);
      a.line(face, walnut.deep, 17);
      a.raw(`<path d="${face}" fill="none" stroke="#FFEFC8" stroke-width="11" stroke-dasharray="8 6.5"/>`);
      a.line(face, walnut.shade, 4);
    });
    /** A rosette: a hole behind a lattice of carved wood. */
    const rosette = (x: number, y: number, r: number, points: number) => {
      const [cx, cy] = spot(x, y);
      const ring = (share: number, shift: number) => Array.from({ length: points }, (_, i): Point => {
        const t = rad(lean + ((i + shift) * 360) / points);
        return [round(cx + r * share * Math.cos(t)), round(cy + r * share * Math.sin(t))];
      });
      a.dot(cx + 1.5, cy + 2, r + 7, r + 7, spruce.shade, 0.5);
      a.dot(cx, cy, r + 6, r + 6, walnut.base);
      a.dot(cx, cy, r + 3.4, r + 3.4, spruce.light);
      a.dot(cx, cy, r, r, ebony.shade);
      const [tips, inner, core] = [ring(0.98, 0), ring(0.55, 0.5), ring(0.4, 0)];
      const lace = `${poly(...tips.flatMap((p, i) => [p, inner[i]]))}${poly(...core)}${inner.map((p, i) => `M${core[i].join(' ')}L${p.join(' ')}L${core[(i + 1) % points].join(' ')}`).join('')}`;
      a.line(lace, maple.light, r > 20 ? 3.2 : 2.6);
      if (r > 20) a.line(`M${ring(0.98, 0.5).map((p, i) => `${p.join(' ')}L${inner[i].join(' ')}`).join('M')}`, maple.light, 3.2);
    };
    rosette(14, 0, 32, 8);
    rosette(-46, -56, 15, 6);
    rosette(-46, 56, 15, 6);
    // The guard under the strings, the bridge and the fingerboard are of dark wood.
    mass(a, at('M-98 0C-98 -17 -84 -21 -72 -19C-56 -17 -44 -8 -34 0C-44 8 -56 17 -72 19C-84 21 -98 17 -98 0Z'), walnut, 2);
    const bridge = at('M-124 -54C-120 -60 -112 -60 -110 -54L-108 -44L-108 44L-110 54C-112 60 -120 60 -124 54Z');
    a.flat(move(bridge, 3, 4), spruce.shade, 0.6);
    mass(a, bridge, ebony, 3);
    const board = at('M72 0C80 -8 84 -19 94 -21L254 -15L254 15L94 21C84 19 80 8 72 0Z');
    a.flat(move(board, 3, 4), spruce.shade, 0.5);
    mass(a, board, ebony, 4);
    // Eleven strings: five pairs and one alone.
    const courses = [[-31, -27], [-19, -15], [-7, -3], [5, 9], [17, 21], [31]].flat();
    const strings = at(courses.map((y) => `M-116 ${y}L254 ${round(y * 0.35)}`).join(''));
    a.line(move(strings, 1.5, 1.9), ebony.shade, 1.6, 0.4);
    a.line(strings, '#FFFCF0', 1.7);
    mass(a, at('M250 -15L257 -15L257 15L250 15Z'), CHINA, 2);
    a.shine(...spot(-66, -88), 7, 26, 46, 0.75);
  }),

  object('lebanese-house', (a) => {
    const { pink, leaf, sky, turquoise } = RAMPS;
    const front: Ramp = { light: '#FFF8E2', base: '#F9E3B6', deep: '#E6BF82', shade: '#A9733F' };
    const flank: Ramp = { light: '#EFCF98', base: '#E2B878', deep: '#C99656', shade: '#8E5A34' };
    const pale: Ramp = { light: '#FFFFFF', base: '#FFF8E8', deep: '#EBD5AE', shade: '#B98F5E' };
    const tiles: Ramp = { light: '#FF8D77', base: '#EC5443', deep: '#C23540', shade: '#8E1F4C' };
    const iron = '#2C3A74';
    const [turn, tilt, zoom] = [27, 15, 1.24];
    const at = camera(246, 408, turn, tilt, zoom);
    const here = camera(0, 0, turn, tilt, zoom);
    const [w, d, eave, peak, floor] = [124, 96, 208, 298, 100];
    type Place = (u: number, v: number, out?: number) => Point;
    const ahead: Place = (u, v, out = 0) => at(u, v, d + out);
    const beside: Place = (u, v, out = 0) => at(w + out, v, -u);
    // The same two directions for parts that are drawn once and used again.
    const facing: Place = (u, v, out = 0) => here(u, v, out);
    const aside: Place = (u, v, out = 0) => here(out, v, -u);
    const quad = (u0: number, v0: number, u1: number, v1: number) => `M${u0} ${v0}L${u1} ${v0}L${u1} ${v1}L${u0} ${v1}Z`;

    /* The walls are built of cut stone, in level rows. */
    const rows = 13;
    const high = eave / rows;
    const wallOf = (half: number, place: Place, paint: Ramp, wide: number) => mass(a, lay(quad(-half, 0, half, eave), place), paint, 0, () => {
      const [lines, dark, bright]: string[][] = [[], [], []];
      for (let row = 0; row < rows; row++) {
        const v = row * high;
        if (row) lines.push(`M${-half} ${v}L${half} ${v}`);
        for (let i = -1; i * wide < half * 2; i++) {
          const u = -half + i * wide + (row % 2 ? wide / 2 : 0) + (((row * 7 + i * 5) % 5) - 2) * 2;
          if (u > -half + 6 && u < half - 6) lines.push(`M${u} ${v}L${u} ${v + high}`);
          const pick = (row * 5 + i * 3 + 40) % 11;
          const [l, r] = [Math.max(-half, u), Math.min(half, u + wide)];
          if (r - l > 8 && (pick === 0 || pick === 6)) (pick ? bright : dark).push(quad(l, v, r, v + high));
        }
      }
      a.flat(lay(dark.join(''), place), paint.deep, 0.45);
      a.flat(lay(bright.join(''), place), '#FFFFFF', 0.3);
      a.line(lay(lines.join(''), place), paint.shade, 1.7, 0.3);
      // Stronger stones hold the corner.
      const [near, way] = half === w ? [w, -1] : [-d, 1];
      const corner = Array.from({ length: rows - 1 }, (_, i) => quad(near, (i + 1) * high, near + way * (i % 2 === (way > 0 ? 1 : 0) ? 24 : 14), (i + 2) * high)).join('');
      a.raw(`<path d="${lay(corner, place)}" fill="${way > 0 ? '#F1D9AC' : pale.base}" stroke="${paint.shade}" stroke-opacity=".3" stroke-width="1.7"/>`);
      a.flat(lay(quad(-half, eave - 42, half, eave), place), a.linear([[0, paint.shade, 0.75], [1, paint.shade, 0]]));
      a.flat(lay(quad(-half, 0, half, high), place), pale.shade, 0.6);
    });
    a.line(`M${at(w, 3, d).join(' ')}L${at(w, eave, d).join(' ')}`, flank.deep, 4);
    wallOf(d, beside, flank, 44);
    wallOf(w, ahead, front, 48);

    /* Openings. Every one has a frame of smooth, pale stone. */
    const shutters = (name: string, spots: Point[], half: number, tall: number, place: Place) => stamp(a, name, spots, (b) => {
      const frame = lay(quad(-half - 5, -6, half + 5, tall + 6), place);
      b.flat(move(frame, 2, 2.5), flank.shade, 0.55);
      b.flat(frame, b.linear([[0, pale.base], [1, pale.deep]], 60));
      b.flat(lay(quad(-half, 0, half, tall), place), b.linear([[0, turquoise.light], [0.4, turquoise.base], [1, turquoise.deep]], 60));
      const slats = Array.from({ length: Math.floor(tall / 7) - 1 }, (_, i) => `M${4 - half} ${8 + i * 7}L-2.5 ${8 + i * 7}M2.5 ${8 + i * 7}L${half - 4} ${8 + i * 7}`).join('');
      b.line(lay(slats, place), turquoise.shade, 2.6, 0.5);
      b.line(lay(`M0 0L0 ${tall}`, place), turquoise.shade, 2.4, 0.8);
    });
    // The balcony shades the wall below it.
    a.flat(lay(`M-64 ${floor - 8}L70 ${floor - 8}L80 ${floor - 40}L-52 ${floor - 40}Z`, ahead), a.linear([[0, flank.shade, 0.62], [1, flank.shade, 0]]));
    shutters('side', [beside(-44, 118), beside(40, 118), beside(-44, 32), beside(40, 32)], 17, 44, aside);
    shutters('front', [ahead(-95, 118), ahead(95, 118), ahead(-86, 31), ahead(86, 31)], 15, 43, facing);
    /** A pointed arch that stands on the height v0, with its springing at v1 and its tip at v2. */
    const pointed = (half: number, v0: number, v1: number, v2: number) => {
      const rise = v2 - v1;
      return `M${-half} ${v0}L${-half} ${v1}C${-half} ${v1 + rise * 0.5} ${-half * 0.5} ${v2 - rise * 0.2} 0 ${v2}C${half * 0.5} ${v2 - rise * 0.2} ${half} ${v1 + rise * 0.5} ${half} ${v1}L${half} ${v0}Z`;
    };
    // The door of the ground floor.
    const door = lay(pointed(27, 0, 46, 74), ahead);
    a.flat(move(door, 2, 2), flank.shade, 0.55);
    mass(a, door, pale, 3);
    mass(a, lay(pointed(19, 0, 45, 66), ahead), turquoise, 4, () => {
      a.line(lay('M0 0L0 80M-20 45L20 45', ahead), turquoise.shade, 2.6, 0.7);
      a.line(lay('M-14 8L-5 8L-5 38L-14 38ZM5 8L14 8L14 38L5 38Z', ahead), turquoise.shade, 2.2, 0.4);
    });
    a.dot(...ahead(4.5, 24), 2.8, 2.8, '#FFD469');
    // The famous window: three pointed arches side by side.
    const surround = lay(`M-59 ${floor}L-59 150C-59 172 -50 182 -36 187L36 187C50 182 59 172 59 150L59 ${floor}Z`, ahead);
    a.flat(move(surround, 2, 3), flank.shade, 0.5);
    mass(a, surround, pale, 3);
    stamp(a, 'arch', [-37, 0, 37].map((u) => ahead(u, floor)), (b) => {
      const hole = lay(pointed(15, 0, 50, 79), facing);
      b.flat(move(hole, -1.6, -1), pale.shade, 0.9);
      b.clip(hole, () => {
        b.flat(hole, b.linear([[0, '#4C86C9'], [0.35, '#8ACBF7'], [0.6, sky.base], [1, '#3E8FD8']], 70));
        b.flat(lay('M-15 12L5 58L13 58L-7 12Z', facing), '#FFFFFF', 0.5);
        b.line(lay('M0 0L0 90M-16 50L16 50', facing), turquoise.deep, 3.2);
        b.line(lay('M-7.5 50L-7.5 70M7.5 50L7.5 70', facing), turquoise.deep, 2);
      });
    });
    // Two slim columns carry the arches.
    stamp(a, 'pillar', [-18.5, 18.5].map((u) => ahead(u, floor)), (b) => {
      b.flat(lay(quad(-2.6, 0, 2.6, 46), facing), b.linear([[0, '#FFFFFF'], [0.5, pale.base], [1, pale.shade]], 0));
      b.flat(lay(quad(-5, 45, 5, 51), facing), '#FFFFFF');
      b.line(lay('M-4.6 44L4.6 44', facing), pale.shade, 1.8, 0.8);
    });

    /* The balcony stands on stone brackets and has a railing of iron. */
    const out = 34;
    stamp(a, 'bracket', [-41, 45].map((u) => ahead(u, floor - 8)), (b) => {
      const edge = (x: number) => [here(x, -28, 0), here(x, -14, 9), here(x, -8, 26), here(x, 0, 28)];
      const [l, r] = [edge(-5), edge(5)];
      faces(b, [[poly(here(5, 0, 0), ...r), pale.shade], [poly(...l, ...r.reverse()), mix(pale.deep, pale.shade, 0.3)]], 1.4);
    });
    block(a, at, [-67, 67], [floor - 8, floor], [d, d + out], pale);
    const post = (x: number, z: number) => `M${at(x, floor, z).join(' ')}L${at(x, floor + 28, z).join(' ')}`;
    const bars = (y: number) => `M${at(-64, y, d).join(' ')}L${at(-64, y, d + out - 3).join(' ')}L${at(64, y, d + out - 3).join(' ')}L${at(64, y, d).join(' ')}`;
    a.line(bars(floor + 5) + Array.from({ length: 13 }, (_, i) => post(-64 + (i * 128) / 12, d + out - 3)).join('') + post(64, d + 10) + post(64, d + 20), iron, 2);
    a.line(bars(floor + 28), iron, 3.8);

    /* The roof: a pyramid of red tiles that reaches over the walls. */
    const [ox, oz, low] = [w + 17, d + 17, eave - 3];
    faces(a, [[poly(at(-ox, low, oz), at(ox, low, oz), at(ox, low - 7, oz), at(-ox, low - 7, oz)), tiles.deep], [poly(at(ox, low, oz), at(ox, low, -oz), at(ox, low - 7, -oz), at(ox, low - 7, oz)), tiles.shade]], 2);
    const roof = (span: number, on: (s: number, t: number) => Point, paint: Ramp) => mass(a, facet([[...on(0, 0), 2], [...on(1, -1), 3], [...on(1, 1), 3]]), paint, 0, () => {
      const wide = 28;
      a.line([0.2, 0.36, 0.52, 0.68, 0.84].map((s, row) => {
        const n = Math.ceil((span * s) / wide);
        const u = (i: number) => ((i + (row % 2) / 2) * wide) / (span * s);
        return `M${on(s, u(-n)).join(' ')}${Array.from({ length: n * 2 }, (_, k) => `Q${on(s + 0.1, u(k - n + 0.5)).join(' ')} ${on(s, u(k - n + 1)).join(' ')}`).join('')}`;
      }).join(''), tiles.shade, 4.2, 0.42);
    });
    const down = (s: number) => peak + (low - peak) * s;
    roof(oz, (s, t) => at(ox * s, down(s), -oz * t * s), { light: '#D8443F', base: '#C23540', deep: '#A42A40', shade: '#7E1A44' });
    roof(ox, (s, t) => at(ox * t * s, down(s), oz * s), tiles);
    a.tube(`M${at(0, peak, 0).join(' ')}L${at(ox - 2, low + 2, oz - 2).join(' ')}`, 8, { ...tiles, base: '#F2664F' });
    a.line(move(`M${at(-ox * 0.86, down(0.9), oz * 0.9).join(' ')}L${at(-ox * 0.26, down(0.3), oz * 0.3).join(' ')}`, 4, 3), '#FFFFFF', 5, 0.55);
    a.ball(at(0, peak, 0)[0], at(0, peak, 0)[1] - 4, 7, 8, { ...tiles, base: '#F2664F' }, { shade: 0.14 });

    /* A step, and two bushes in flower. */
    block(a, at, [-32, 32], [0, 7], [d, d + 20], pale);
    stamp(a, 'bush', [ahead(-94, -1, 14), ahead(94, 1, 14)], (b) => {
      mass(b, put('M-34 14C-50 8 -46 -14 -32 -16C-34 -32 -12 -40 -2 -30C10 -42 32 -34 32 -18C48 -16 50 8 36 14C20 20 -18 20 -34 14Z', 0, 0, 0, 0.8), leaf, 5);
      for (const [x, y] of [[-25, -1], [-13, -17], [1, -4], [14, -19], [27, -3], [13, 7], [-10, 8]] as const) {
        b.dot(x + 0.8, y + 1.2, 5.4, 5, pink.shade, 0.55);
        b.dot(x, y, 5, 4.6, pink.base);
        b.dot(x - 1.4, y - 1.4, 2.4, 2, '#FFFFFF', 0.65);
      }
    });
  }),

  object('manakish', (a) => {
    const crust: Ramp = { light: '#FFE6B4', base: '#F0B868', deep: '#CB8439', shade: '#8E5126' };
    const zaatar: Ramp = { light: '#B9BE5C', base: '#7F8B33', deep: '#55632A', shade: '#36431E' };
    const [cx, cy, rx, ry, high] = [236, 238, 212, 172, 17];
    // The dough was opened by hand, so it is never quite round.
    const at = (turn: number, share: number, wave = 1): Point => {
      const r = share * (1 + 0.006 * wave * Math.sin(rad(turn * 3 + 40)) + 0.004 * wave * Math.sin(rad(turn * 7)));
      return [round(cx + rx * r * Math.cos(rad(turn))), round(cy + ry * r * Math.sin(rad(turn)))];
    };
    const rim = (from: number, to: number, share: number, wave = 1) => {
      const count = Math.max(3, Math.round(Math.abs(to - from) / 15));
      return smoothLine(Array.from({ length: count + 1 }, (_, i) => at(from + ((to - from) * i) / count, share, wave)));
    };
    // One slice is cut and pulled out a little.
    const [first, last] = [12, 60];
    const pull: Point = [40, 25];
    const toasted = glow(a, '#8E4A1C', 0.95);
    const blisters = [[196, 0.94, 15], [232, 0.93, 11], [278, 0.94, 17], [322, 0.93, 12], [352, 0.94, 14], [30, 0.94, 14], [84, 0.94, 16], [122, 0.93, 11], [158, 0.94, 14]];
    const bread = (from: number, to: number, [dx, dy]: Point, near: number) => {
      const here = (d: string) => move(d, dx, dy);
      const middle = `${cx} ${cy}`;
      const d = here(`${rim(from, to, 1)}L${middle}Z`);
      // The side below: crust along the rim, soft crumb where the knife went through.
      const [low, end] = [Math.max(from, 0), Math.min(to, 180)];
      a.flat(here(`${rim(low, end, 1)}L${at(end, 1)[0]} ${at(end, 1)[1] + high}${move(rim(end, low, 1), 0, high).replace('M', 'L')}Z`), a.linear([[0, crust.deep], [1, crust.shade]], 0));
      const [ex, ey] = at(near, 1);
      const cut = here(`M${middle}L${ex} ${ey}L${ex} ${ey + high}L${cx} ${cy + high}Z`);
      a.raw(`<path d="${cut}" fill="#FBE0AE" stroke="#FBE0AE" stroke-width="2" stroke-linejoin="round"/>`);
      a.line(here(`M${cx} ${cy + high}L${ex} ${ey + high}`), crust.deep, 5);
      mass(a, d, crust, 9, () => {
        a.line(here(rim(from, to, 0.985)), crust.light, 7, 0.6);
        // Where the oven was hottest, the crust has brown blisters.
        for (const [turn, share, size] of blisters) {
          if (![turn, turn + 360].some((t) => t > from && t < to)) continue;
          const [x, y] = at(turn, share);
          a.dot(x + dx, y + dy, size * 1.5, size, toasted);
        }
        a.flat(here(`${rim(from, to, 0.905, 2.6)}L${middle}Z`), crust.deep, 0.75);
        const top = here(`${rim(from, to, 0.885, 2.6)}L${middle}Z`);
        a.flat(top, a.linear([[0, zaatar.light], [0.4, zaatar.base], [1, zaatar.deep]], 50));
      });
    };
    bread(last, first + 360, [0, 0], first);
    bread(first, last, pull, last);
    const inSlice = (x: number, y: number) => {
      const turn = (Math.atan2(y, x) * 180) / Math.PI;
      return turn > first && turn < last;
    };
    /** Puts a mark of the topping where its piece of bread lies. */
    const lie = ([x, y]: readonly number[]): Point => (inSlice(x, y) ? [cx + x * rx * 0.845 + pull[0], cy + y * ry * 0.845 + pull[1]] : [cx + x * rx * 0.845, cy + y * ry * 0.845]);
    const clear = ([x, y]: readonly number[]) => {
      const turn = (Math.atan2(y, x) * 180) / Math.PI;
      const reach = Math.hypot(x, y);
      return [first, last].every((edge) => reach * Math.abs(Math.sin(rad(turn - edge))) > 0.045 || Math.abs(turn - edge) > 90);
    };
    // The hollows that the baker pressed with the fingertips. Oil gathers in them.
    const dents = spread(15, 3).filter(clear).map((p) => lie([p[0] * 0.86, p[1] * 0.86]));
    const deep = glow(a, mix(zaatar.deep, zaatar.shade, 0.5), 0.66);
    for (const [x, y] of dents) a.dot(x, y, 25, 17, deep, 1, -8);
    a.line(dents.map(([x, y]) => arc(x, y, 18, 11.5, 5, 105)).join(''), zaatar.light, 3.4, 0.55);
    const bits = (count: number, phase: number, size: number) => grains(spread(count, phase).filter(clear).map((p) => {
      const [x, y] = lie(p);
      return [x, y, Math.cos(p[2] * 9) * size, Math.sin(p[2] * 9) * size * 0.8];
    }));
    a.line(bits(90, 1, 6), zaatar.shade, 5, 0.75);
    a.line(bits(70, 6, 5), zaatar.light, 4.4, 0.85);
    a.line(bits(34, 11, 4), '#8C3B26', 5, 0.85);
    const sesame = bits(66, 17, 4.4);
    a.line(sesame, '#4B431B', 7, 0.55);
    a.group('translate(-1 -1.8)', () => a.line(sesame, '#FFEFC4', 6));
    a.line(rim(206, 252, 0.945), '#FFFFFF', 7, 0.55);
  }),

  object('tabbouleh', (a) => a.group('translate(8 -8)', () => {
    const { blue, turquoise } = RAMPS;
    const herb: Ramp = { light: '#8FD05E', base: '#4AA445', deep: '#2A7A3B', shade: '#175233' };
    const lettuce: Ramp = { light: '#DDF59E', base: '#A5DC62', deep: '#69B54C', shade: '#3A8745' };
    const lemon: Ramp = { light: '#FFF6A8', base: '#FFDD3C', deep: '#F2AE1D', shade: '#C97A12' };
    const [cx, rim, rx, ry] = [268, 268, 192, 50];
    // Lettuce leaves are the spoons of this salad.
    const leafOf = (x: number, y: number, angle: number, size: number) => {
      const at = (d: string) => put(d, x, y, angle, size);
      mass(a, at('M-14 0C-22 -36 -34 -50 -40 -78C-52 -88 -46 -106 -52 -118C-60 -134 -44 -146 -44 -160C-44 -178 -26 -180 -18 -192C-8 -204 10 -204 18 -192C28 -182 44 -178 44 -160C46 -146 58 -136 52 -120C46 -106 52 -90 40 -78C34 -50 22 -36 14 0Z'), lettuce, 7, () => {
        a.flat(at('M-11 6C-9 -60 -6 -120 0 -182C6 -120 9 -60 11 6Z'), '#F4FCDC');
        a.line(at('M-6 -54C-20 -70 -30 -76 -38 -96M6 -54C20 -70 30 -76 38 -96M-4 -98C-18 -112 -28 -118 -36 -138M4 -98C18 -112 28 -118 36 -138M-2 -138C-12 -150 -18 -156 -22 -172M2 -138C12 -150 18 -156 22 -172'), '#EFFAD0', 4, 0.8);
      });
    };
    leafOf(172, 278, -32, 1.1);
    leafOf(146, 284, -60, 0.72);
    // The bowl: foot, outside, and the rim around the salad.
    mass(a, `M${cx - 60} 412C${cx - 60} 434 ${cx - 54} 446 ${cx - 38} 449C${cx - 14} 454 ${cx + 14} 454 ${cx + 38} 449C${cx + 54} 446 ${cx + 60} 434 ${cx + 60} 412Z`, CHINA, 5);
    const bowl = `M${cx - rx} ${rim}C${cx - rx + 4} 340 ${cx - 138} 404 ${cx - 72} 426C${cx - 40} 437 ${cx + 40} 437 ${cx + 72} 426C${cx + 138} 404 ${cx + rx - 4} 340 ${cx + rx} ${rim}Z`;
    mass(a, bowl, CHINA, 14, () => {
      const hoop = (y: number, color: string, width: number) => a.line(arc(cx, rim + y, rx + 12, 47, 0, 180), color, width);
      hoop(42, blue.base, 38);
      hoop(20, turquoise.base, 6);
      hoop(64, turquoise.base, 6);
      // White stars all around the band.
      a.flat(Array.from({ length: 9 }, (_, i) => {
        const t = rad(-72 + i * 18);
        const [x, y, c] = [cx + (rx - 5) * Math.sin(t), rim + 42 + 47 * Math.sqrt(1 - (((rx - 5) * Math.sin(t)) / (rx + 12)) ** 2), Math.cos(t)];
        return poly(...Array.from({ length: 16 }, (_, k): Point => [round(x + (k % 2 ? 5 : 13.5) * Math.cos(rad(k * 22.5)) * c), round(y + (k % 2 ? 5 : 13.5) * Math.sin(rad(k * 22.5)))]));
      }).join(''), '#FFFFFF');
      dusk(a, bowl, 14, blue.shade, 0.15);
    });
    a.line(`M${cx - 168} 322C${cx - 156} 352 ${cx - 138} 374 ${cx - 118} 388`, '#FFFFFF', 9, 0.75);
    mass(a, oval(cx, rim, rx, ry), CHINA, 4);
    a.dot(cx, rim + 1, rx - 12, ry - 8, herb.shade);

    /* A heap of parsley, chopped very finely: small tufts that lie over each other like shingles. */
    const sprig = 'M0 8Q-3 3 -9 5Q-13 -1 -7 -4Q-9 -12 0 -14Q9 -12 7 -4Q13 -1 9 5Q3 3 0 8Z';
    const tuft = (phase: number) => {
      const bits = spread(9, phase).map(([x, y, t]) => [x * 21, y * 15, t * 360] as const);
      const draw = (dx: number, dy: number, size: number, some = bits) => some.map(([x, y, t]) => put(sprig, x + dx, y + dy, t, size)).join('');
      return a.def((id) => `<g id="${id}"><path d="${draw(2, 4, 0.98)}" fill="${herb.shade}" fill-opacity=".85"/><path d="${draw(0, 0, 0.92)}"/><path d="${draw(-1, -2, 0.5, bits.filter((_, i) => i % 2 === 0))}" fill="#F3FFB8" fill-opacity=".34"/></g>`);
    };
    const tufts = [tuft(2), tuft(7)];
    a.flat(`M${cx - 160} ${rim}C${cx - 154} ${rim - 76} ${cx - 90} ${rim - 136} ${cx} ${rim - 138}C${cx + 90} ${rim - 136} ${cx + 154} ${rim - 76} ${cx + 160} ${rim}C${cx + 130} ${rim + 38} ${cx - 130} ${rim + 38} ${cx - 160} ${rim}Z`, herb.deep);
    const greens = [herb.light, '#7AC756', '#5DB64E', herb.base, '#3D9643', '#30863F'];
    // From the back of the heap to the front: how high each row lies and how far it reaches.
    const rows: [y: number, half: number, sag: number][] = [[-148, 44, 6], [-129, 82, 10], [-108, 110, 11], [-85, 130, 12], [-62, 144, 13], [-39, 151, 15], [-18, 152, 19], [2, 128, 16]];
    const at = (row: number, u: number): Point => [round(cx + u * rows[row][1]), round(rim + rows[row][0] + (1 - u * u) * rows[row][2])];
    a.raw(rows.flatMap(([, half], row) => {
      const count = Math.round((half * 2) / 38) + 1;
      return Array.from({ length: count }, (_, i) => {
        const u = (i / (count - 1)) * 2 - 1;
        const [x, y] = at(row, u);
        const tone = Math.min(5, Math.max(0, Math.round(1.2 + u * 1.7 + row * 0.26 + (((row * 5 + i * 3) % 4) - 1.5) * 0.75)));
        return `<use href="#${tufts[(row + i) % 2]}" x="${x}" y="${y}" fill="${greens[tone]}"/>`;
      });
    }).join(''));
    // Tomato in small cubes and grains of bulgur.
    const cube = 'stroke-width="2.6" stroke-linejoin="round"><path d="M-9 -2L0 3L0 12L-9 7Z" fill="#F04C40" stroke="#F04C40"/><path d="M0 3L10 -2L10 7L0 12Z" fill="#C32B3B" stroke="#C32B3B"/><path d="M-9 -2L1 -7L10 -2L0 3Z" fill="#FF8D78" stroke="#FF8D78"/>';
    const tomato = a.def((id) => `<g id="${id}"><ellipse cx="2" cy="7" rx="14" ry="10" fill="${herb.shade}" opacity=".4"/><g ${cube}</g></g>`);
    const wheat = grains(spread(46, 3).map(([x, y, t]) => {
      const [u, row] = [x * 0.94, 3.6 + y * 3.6];
      const [low, high] = [at(Math.floor(row), u), at(Math.min(7, Math.floor(row) + 1), u)];
      return [low[0] + (high[0] - low[0]) * (row % 1), low[1] + (high[1] - low[1]) * (row % 1), Math.cos(t * 19) * 4, Math.sin(t * 19) * 3];
    }));
    a.line(move(wheat, 1.4, 2.2), herb.shade, 7, 0.6);
    a.line(wheat, '#FCE7B0', 6);
    a.raw(([[1, -0.3], [2, 0.05], [2, -0.78], [3, -0.36], [4, 0.2], [4, -0.86], [4, 0.84], [5, -0.5], [5, 0.5], [6, -0.12], [6, 0.68], [6, -0.8], [7, -0.34], [7, 0.42]] as const).map(([row, u]) => `<use href="#${tomato}" x="${at(row, u)[0]}" y="${at(row, u)[1]}"/>`).join(''));
    // A wedge of lemon.
    const slice = (d: string) => put(d, 366, 158, 24, 1);
    a.flat(move(slice('M-56 -6C-52 -72 52 -72 56 -6C56 14 44 22 0 22C-44 22 -56 14 -56 -6Z'), -4, 9), herb.shade, 0.5);
    mass(a, slice('M-56 -6C-52 -72 52 -72 56 -6C56 14 44 22 0 22C-44 22 -56 14 -56 -6Z'), lemon, 5);
    a.flat(slice('M-50 -6C-46 -62 46 -62 50 -6Z'), '#FFF9DF');
    a.flat(slice('M-44 -10C-42 -24 -36 -34 -28 -40L-5 -10ZM-23 -43C-18 -46 -10 -48 -3 -48L-1 -14ZM3 -48C10 -48 18 -46 23 -43L1 -14ZM28 -40C36 -34 42 -24 44 -10L5 -10Z'), a.linear([[0, lemon.light], [1, lemon.base]], 60));
  })),

  object('kibbeh', (a) => {
    const { turquoise, leaf } = RAMPS;
    const crust: Ramp = { light: '#F2B878', base: '#BF7239', deep: '#8F4A25', shade: '#5E2E1C' };
    // A small plate with a turquoise rim.
    const [cx, cy] = [256, 278];
    a.flat(oval(cx, cy + 15, 216, 122), CHINA.shade);
    mass(a, oval(cx, cy, 222, 126), CHINA, 7, () => a.line(oval(cx, cy, 207, 114), turquoise.base, 9));
    a.flat(oval(cx, cy + 4, 168, 88), CHINA.deep, 0.75);
    a.flat(oval(cx + 2, cy + 8, 164, 84), '#FFFFFF');
    const dish = oval(cx, cy, 216, 120);
    // Formed by hand like a lemon: round in the middle, with a small point at both ends.
    const shell = 'M-138 0C-137 -7 -128 -8 -118 -14C-90 -44 -52 -61 -4 -61C52 -61 92 -42 118 -14C128 -8 137 -7 138 0C137 7 128 9 118 15C92 44 52 62 0 62C-54 62 -92 44 -118 15C-128 9 -137 7 -138 0Z';
    /** Specks of bulgur in the crust. */
    const specks = (at: (d: string) => string, from: number, to: number, phase: number) => {
      const list = (count: number, shift: number) => at(spread(count, phase + shift).map((p): string => {
        const x = from + ((p[0] + 1) / 2) * (to - from);
        const y = p[1] * 54 * Math.sqrt(Math.max(0, 1 - (x / 138) ** 2));
        const [dx, dy] = [Math.cos(p[2] * 19) * 3.4, Math.sin(p[2] * 19) * 3.4];
        return `M${round(x)} ${round(y)}L${round(x + dx)} ${round(y + dy)}`;
      }).join(''));
      a.line(list(26, 0), crust.shade, 4.4, 0.32);
      a.line(list(30, 9), '#FFDCA4', 4.2, 0.5);
    };
    const shine = (at: (d: string) => string, x: number, y: number, turn: number) => a.shine(...(at(`${x} ${y}`).split(' ').map(Number) as Point), 23, 7, turn, 0.7);
    const whole = (x: number, y: number, angle: number, phase: number) => {
      const at = (d: string) => put(d, x, y, angle, 1);
      a.clip(dish, () => a.dot(x + 8, y + 46, 124, 34, glow(a, '#5A5F9C', 0.65), 1, angle));
      mass(a, at(shell), crust, 15, () => specks(at, -120, 120, phase));
      shine(at, -44, -38, angle - 16);
    };
    whole(188, 178, -7, 1);
    whole(330, 212, 17, 4);
    // One is cut open: a thin crust, and minced meat with pine nuts inside.
    const at = (d: string) => put(d, 206, 304, -9, 1);
    a.clip(dish, () => a.dot(222, 354, 126, 32, glow(a, '#5A5F9C', 0.65), 1, -9));
    mass(a, at('M-138 0C-137 -7 -128 -8 -118 -14C-90 -44 -52 -61 -4 -61C20 -61 40 -60 52 -58C80 -44 80 44 52 58C38 61 18 62 0 62C-54 62 -92 44 -118 15C-128 9 -137 7 -138 0Z'), crust, 15, () => specks(at, -120, 34, 6));
    shine(at, -52, -36, -27);
    mass(a, at(oval(55, 0, 39, 59)), { light: '#FFE4B4', base: '#EDB670', deep: '#CB8946', shade: '#8F4B26' }, 3);
    mass(a, at(oval(56, 0, 28.5, 47)), { light: '#A8653F', base: '#7E4329', deep: '#5A2B1E', shade: '#3D1C18' }, 4, () => {
      a.line(at('M40 -28L48 -24M62 -30L68 -21M36 6L43 11M68 8L75 4M52 30L59 34M50 -5L57 0M42 26L38 20'), '#CE9062', 6.6, 0.85);
      a.line(at('M55 -40L60 -37M40 -14L43 -9M72 -8L75 -13M40 34L44 38M70 28L73 22'), '#4A2119', 5.4, 0.7);
    });
    const pine = 'M-10.5 0C-10.5 -6 -2 -7 5 -4.6C9 -3.4 12 -1 12 0C12 1 9 3.4 5 4.6C-2 7 -10.5 6 -10.5 0Z';
    for (const [x, y, t] of [[49, -18, -40], [66, -8, 62], [45, 9, 80], [62, 21, -20]] as const) mass(a, at(put(pine, x, y, t, 1)), { light: '#FFFFFF', base: '#FFF1CF', deep: '#EBCB94', shade: '#B98A4E' }, 1.6);
    // Mint.
    for (const [x, y, t, s] of [[356, 328, 14, 1.08], [386, 306, -42, 0.94], [332, 316, 72, 0.74]] as const) {
      const mint = (d: string) => put(d, x, y, t, s);
      mass(a, mint('M-34 0C-30 -8 -26 -14 -18 -15C-14 -21 -6 -20 -2 -21C4 -24 12 -20 16 -17C24 -15 32 -8 38 0C32 8 24 15 16 17C12 20 4 24 -2 21C-6 20 -14 21 -18 15C-26 14 -30 8 -34 0Z'), leaf, 4, () => a.line(mint('M-32 0L32 0M-16 0L-8 -12M-16 0L-8 12M0 0L8 -12M0 0L8 12M14 0L20 -8M14 0L20 8'), leaf.deep, 2.4, 0.7));
    }
  }),

  object('baklava', (a) => {
    const phyllo: Ramp = { light: '#FFE9A8', base: '#F4B34E', deep: '#CE7C28', shade: '#87431B' };
    const nut: Ramp = { light: '#D8F093', base: '#93C54D', deep: '#5C9436', shade: '#4A6A1E' };
    const silver: Ramp = { light: '#FFFFFF', base: '#DCE4F8', deep: '#A3B1DC', shade: '#6E7DB8' };
    const [tilt, cx, cy] = [36, 256, 274];
    const at = camera(cx, cy, 0, tilt, 1);
    const here = camera(0, 0, 0, tilt, 1);
    // A small round tray.
    const flat = Math.sin(rad(tilt));
    a.flat(oval(cx, cy + 14, 222, 222 * flat), silver.shade);
    mass(a, oval(cx, cy, 227, 227 * flat), silver, 6);
    a.flat(oval(cx, cy + 3, 207, 207 * flat), silver.deep);
    a.flat(oval(cx + 1, cy + 8, 204, 203 * flat), a.linear([[0, '#F2F5FF'], [1, '#C3CEEE']], 50));
    // Crushed pistachios: every crumb has a light side.
    const chip = 'M-6 2L-3 -4L3 -5L7 0L3 5L-3 5Z';
    const nuts = (b: Art, crumbs: [x: number, y: number, size: number, turn: number][]) => {
      const layer = (dx: number, dy: number, share: number) => crumbs.map(([x, y, size, turn]) => put(chip, x + dx, y + dy, turn, size * share)).join('');
      b.flat(layer(1.8, 2.8, 1), phyllo.shade, 0.55);
      b.flat(layer(0.3, 0.8, 1), nut.deep);
      b.flat(layer(-0.3, -0.7, 0.82), nut.base);
      b.flat(crumbs.map(([x, y, size, turn]) => put('M-5 1L-3 -4L3 -5L1 0Z', x - 0.3, y - 0.7, turn, size * 0.8)).join(''), nut.light);
    };
    /** A piece cut like a diamond, with all its thin layers. */
    const [half, deep, high] = [101, 90, 54];
    const corner = (u: number, v: number, up: number) => here(u * half, up, v * deep);
    const shadow = (x: number, y: number, r: number, turn = 0) => a.dot(x, y, r, r * 0.42, glow(a, '#4E5A9A', 0.62), 1, turn);
    const pieces = [[-66, -78], [-98, 66], [76, 92]].map(([x, z]) => at(x, 0, z));
    const diamond = (b: Art) => {
      const side = (from: Point, to: Point, lit: number) => {
        const tone = (color: string) => mix(color, phyllo.shade, lit);
        const layer = (y0: number, y1: number, color: string) => [poly(corner(from[0], from[1], y0), corner(to[0], to[1], y0), corner(to[0], to[1], y1), corner(from[0], from[1], y1)), tone(color)] as [string, string];
        faces(b, [layer(0, high, phyllo.deep), layer(19, 32, nut.base)], 2);
        b.line([4, 9.5, 15, 36, 41.5, 47].map((v) => `M${corner(from[0], from[1], v).join(' ')}L${corner(to[0], to[1], v).join(' ')}`).join(''), tone('#FFE6A6'), 3);
        const crumbs = (shift: number, up: number) => Array.from({ length: shift ? 5 : 6 }, (_, i) => {
          const s = (i + 0.5 + shift) / 6;
          return `M${corner(from[0] + (to[0] - from[0]) * s, from[1] + (to[1] - from[1]) * s, up + (i % 2) * 4).join(' ')}l4 1`;
        }).join('');
        b.line(crumbs(0, 24), tone(nut.light), 5.4);
        b.line(crumbs(0.32, 22), tone(nut.deep), 4.4);
      };
      side([-1, 0], [0, 1], 0);
      side([0, 1], [1, 0], 0.32);
      const top = facet([[...corner(-1, 0, high), 7], [...corner(0, -1, high), 10], [...corner(1, 0, high), 7], [...corner(0, 1, high), 10]]);
      mass(b, top, { ...phyllo, base: '#F8C05C', deep: '#E29C3C' }, 4, () => {
        const inset = (s: number) => poly(corner(-s, 0, high), corner(0, -s, high), corner(s, 0, high), corner(0, s, high));
        b.line(inset(0.86), phyllo.deep, 2.6, 0.5);
        b.line(inset(0.7), phyllo.deep, 2.2, 0.35);
      });
      nuts(b, spread(17, 1).map(([x, y, t]) => [corner(0, 0, high)[0] + x * 44, corner(0, 0, high)[1] + y * 23, 0.62 + t * 0.6, t * 360]));
      b.line(`M${corner(-0.72, -0.14, high).join(' ')}L${corner(-0.26, -0.6, high).join(' ')}`, '#FFFFFF', 7, 0.8);
    };
    /** A roll: thin pastry around a filling of pistachio. */
    const rolls = [[92, 32, -112], [132, 32, -14]].map(([x, y, z]) => at(x, y, z));
    shadow(rolls[0][0] + 4, rolls[0][1] + 24, 100, 24);
    shadow(rolls[1][0] + 4, rolls[1][1] + 24, 100, 24);
    shadow(pieces[0][0] + 10, pieces[0][1] + 10, 124);
    const serve = stamp(a, 'diamond', [pieces[0]], diamond);
    stamp(a, 'roll', rolls, (b) => {
      const go = (d: string) => put(d, 0, 0, 24, 1.14);
      mass(b, go('M-66 -27L66 -27C82 -27 82 27 66 27L-66 27C-82 27 -82 -27 -66 -27Z'), phyllo, 10, () => {
        b.line(go('M-44 -30C-34 -12 -34 12 -44 30M-18 -30C-8 -12 -8 12 -18 30M8 -30C18 -12 18 12 8 30M34 -30C44 -12 44 12 34 30'), phyllo.deep, 3.2, 0.55);
      });
      b.line(go('M-54 -15L30 -15'), '#FFFFFF', 7, 0.75);
      mass(b, go(oval(68, 0, 15.5, 27)), { ...phyllo, base: '#FFD080' }, 2);
      b.flat(go(oval(69, 0, 10.5, 20)), nut.shade);
      const [ex, ey] = go('69 0').split(' ').map(Number);
      nuts(b, spread(8, 3).map(([x, y, t]) => [ex + x * 7 - y * 6, ey + y * 16, 0.8 + t * 0.4, t * 360]));
    });
    shadow(pieces[1][0] + 10, pieces[1][1] + 10, 124);
    shadow(pieces[2][0] + 10, pieces[2][1] + 10, 124);
    serve(pieces.slice(1));
  }),

  object('coffee-pot', (a) => a.group('translate(-18 -14)', () => {
    const { blue, coral } = RAMPS;
    const x = 200;
    /** Half the width of the pot at the height `y`, and a point on its round front. */
    const half = (y: number) => 76 + 61 * Math.sin(rad(Math.min(90, Math.max(0, (y - 236) * 0.62))));
    const on = (turn: number, y: number): Point => [round(x + half(y) * Math.sin(rad(turn))), round(y + half(y) * 0.2 * Math.cos(rad(turn)))];
    const around = (y: number, from = -90, to = 90) => smoothLine(Array.from({ length: 9 }, (_, i) => on(from + ((to - from) * i) / 8, y)));
    // The long handle: it keeps the hand away from the fire.
    const shaft = limb([[262, 232, 11], [338, 178, 10], [420, 122, 12], [474, 84, 17]]);
    mass(a, shaft, BRASS, 7);
    a.dot(471, 86, 7.5, 7.5, BRASS.shade);
    a.line('M300 198L404 126', '#FFFFFF', 5, 0.65);
    const body = 'M124 230C122 276 62 316 62 392C62 424 66 440 80 450C112 476 288 476 320 450C334 440 338 424 338 392C338 316 278 276 276 230Z';
    mass(a, body, BRASS, 15, () => {
      // Brass mirrors the room: soft bands of light and dark run down the pot.
      a.flat(body, a.linear([[0, BRASS.shade, 0.5], [0.1, BRASS.shade, 0], [0.24, '#FFF6CF', 0.55], [0.38, '#FFF6CF', 0], [0.6, BRASS.shade, 0], [0.84, BRASS.shade, 0.5], [0.94, BRASS.light, 0.25], [1, BRASS.light, 0.5]], 0));
      a.dot(x, 236, 100, 34, glow(a, BRASS.shade, 0.75));
      // An engraved band.
      const steps = Array.from({ length: 13 }, (_, i) => -90 + i * 15);
      const zigzag = (shift: number) => `M${steps.map((turn, i) => on(turn, (i + shift) % 2 ? 336 : 372).join(' ')).join('L')}`;
      const scallops = (y: number, high: number) => `M${on(-90, y).join(' ')}${steps.slice(1).map((turn) => `Q${on(turn - 7.5, y + high).join(' ')} ${on(turn, y).join(' ')}`).join('')}`;
      const band = around(324) + around(384) + zigzag(0) + zigzag(1) + scallops(384, 20) + scallops(324, -20);
      a.line(move(band, 1.3, 2.2), BRASS.light, 3.4, 0.9);
      a.line(band, '#93551B', 3.4, 0.8);
      a.flat(steps.slice(1, -1).map((turn) => oval(...on(turn, 354), 4.4 * Math.cos(rad(turn)), 4.8)).join(''), '#93551B', 0.85);
    });
    a.line('M106 312C112 300 119 289 126 279', '#FFFFFF', 11, 0.8);
    a.line('M78 424L77 412', '#FFFFFF', 9, 0.6);
    // The collar opens towards the rim and has a lip on the left.
    const rim = 'M308 174C308 160 262 150 204 150C160 150 128 155 106 163C92 162 78 158 66 158C58 158 56 164 62 169C76 182 98 190 122 194C146 197 172 198 204 198C262 198 308 188 308 174Z';
    mass(a, 'M58 162C74 186 122 200 124 232C126 252 274 252 276 232C278 204 306 192 308 174Z', BRASS, 8, () => {
      a.flat('M40 140L330 140L330 260L40 260Z', a.linear([[0, BRASS.shade, 0], [0.3, '#FFF6CF', 0.5], [0.42, '#FFF6CF', 0], [0.62, BRASS.shade, 0], [0.86, BRASS.shade, 0.45], [1, BRASS.shade, 0]], 0));
      a.line('M124 232C126 252 274 252 276 232', BRASS.shade, 6, 0.35);
    });
    mass(a, rim, { ...BRASS, base: '#FFD469' }, 4);
    const inside = put(rim, 24, 19, 0, 0.88);
    a.clip(inside, () => {
      a.flat(inside, a.linear([[0, BRASS.shade], [1, BRASS.deep]], 0));
      mass(a, 'M296 188C296 176 256 168 204 168C152 168 104 176 104 188C104 204 152 212 204 212C256 212 296 204 296 188Z', COFFEE, 4, () => a.line(arc(204, 189, 84, 15, 150, 330), '#C9946B', 7, 0.85));
      a.dot(168, 180, 7, 3.6, '#E2B78E');
      a.dot(186, 178, 4.5, 2.6, '#E2B78E');
    });
    // Where the handle is riveted on.
    for (const [px, py] of [[262, 214], [270, 230]] as const) a.ball(px, py, 6.5, 6.5, BRASS, { shade: 0.14, gloss: false });
    // The little cup on its saucer.
    const [ux, uy] = [420, 356];
    mass(a, oval(ux, uy + 96, 94, 23), CHINA, 5, () => a.line(oval(ux, uy + 95, 82, 18), blue.base, 6, 0.85));
    a.dot(ux + 4, uy + 94, 48, 11, CHINA.shade, 0.7);
    const cup = `M${ux - 66} ${uy}C${ux - 64} ${uy + 46} ${ux - 50} ${uy + 78} ${ux - 34} ${uy + 90}C${ux - 22} ${uy + 100} ${ux + 22} ${uy + 100} ${ux + 34} ${uy + 90}C${ux + 50} ${uy + 78} ${ux + 64} ${uy + 46} ${ux + 66} ${uy}Z`;
    mass(a, cup, CHINA, 9, () => {
      const ring = (y: number) => arc(ux, uy + y, 72, 17, 0, 180);
      a.line(ring(37), blue.base, 25);
      a.line(Array.from({ length: 7 }, (_, i) => {
        const t = rad(-72 + i * 24);
        const [u, c] = [60 * Math.sin(t), Math.cos(t)];
        return put(`M0 -9L${round(7 * c)} 0L0 9L${round(-7 * c)} 0Z`, ux + u, uy + 37 + 17 * Math.sqrt(1 - (u / 72) ** 2));
      }).join(''), '#FFFFFF', 3);
      a.line(ring(18) + ring(56), coral.deep, 3.5, 0.9);
    });
    mass(a, oval(ux, uy, 66, 17.5), { ...BRASS, base: '#FFD469' }, 3);
    const drink = oval(ux, uy + 1, 57, 13);
    a.clip(drink, () => mass(a, oval(ux, uy + 5, 57, 13), COFFEE, 3, () => a.line(arc(ux, uy + 5, 50, 10, 160, 320), '#C9946B', 5, 0.85)));
    a.shine(ux - 45, uy + 36, 4, 15, -8, 0.8);
  })),

  object('tarboush', (a) => {
    const at = (d: string) => put(d, 250, 268, -5);
    // The side and the top are pressed from one piece of felt, so the edge between them is soft.
    const body = at('M-204 146C-190 40 -166 -78 -150 -148C-143 -178 -80 -204 0 -204C80 -204 143 -178 150 -148C166 -78 190 40 204 146C210 222 -210 222 -204 146Z');
    mass(a, body, FELT, 18, () => {
      a.flat(body, a.linear([[0, FELT.shade, 0.35], [0.13, FELT.shade, 0], [0.6, FELT.shade, 0], [1, FELT.shade, 0.5]], 0));
      a.line(at(arc(0, 134, 203, 55, 4, 176)), FELT.shade, 5, 0.4);
      a.line(at(arc(0, -140, 146, 42, 20, 172)), FELT.light, 9, 0.35);
    });
    mass(a, at(oval(0, -153, 137, 39)), { ...FELT, light: '#FF9C9C', base: '#E03C4B', deep: '#B51F3F' }, 5);
    // A silk tassel: the cord runs from the middle of the top over the edge.
    const cord = at('M2 -158C52 -164 104 -150 122 -118C130 -100 132 -84 132 -66');
    a.clip(body, () => a.line(move(cord, -5, 10), FELT.shade, 15, 0.45));
    a.tube(cord, 14, SILK, { gloss: false });
    mass(a, at(oval(1, -159, 19, 10)), SILK, 3);
    a.shine(...(at('-6 -163').split(' ').map(Number) as Point), 6, 2.6, -10, 0.55);
    const tuft = 'M-20 0C-30 44 -42 100 -47 152C-26 164 28 164 48 152C43 100 31 44 20 0Z';
    const hang = (d: string) => put(d, 376, 204);
    a.clip(body, () => a.flat(move(hang(tuft), -11, 10), FELT.shade, 0.45));
    mass(a, hang(tuft), SILK, 8, () => {
      a.line(hang('M-11 14C-18 66 -28 112 -32 166M-3 14C-5 66 -9 112 -10 166M6 14C8 66 12 112 13 166M14 14C20 66 29 112 33 166'), SILK.light, 3.6, 0.8);
      a.flat(hang('M-60 -4L60 -4L60 30L-60 30Z'), a.linear([[0, SILK.shade, 0.9], [1, SILK.shade, 0]]));
    });
    mass(a, hang(oval(0, -4, 25, 19)), SILK, 4, () => a.line(hang('M-24 -2C-12 6 12 6 24 -2'), SILK.light, 3, 0.6));
    a.shine(...(hang('-8 -11').split(' ').map(Number) as Point), 7, 3.4, -24, 0.6);
    a.shine(...(at('-122 -54').split(' ').map(Number) as Point), 11, 52, 10, 0.3);
  }),
];
