/**
 * The things characters can wear. Each one is drawn around a middle of its own, so it can
 * sit on a head and also lie on its own as a reward. Its outlines are exported too: the
 * light around a portrait and the shadow on the head follow them.
 */
import { INK, RAMPS, star, type Art, type Ramp } from '../kit.ts';
import { bands, BOTH, cast, coat, crease, follow, form, limb, outline, oval, repeat, stamp, trace, twin, within, type Joint } from './shapes.ts';

/* ---------- hats: (0, 0) is the middle of the opening ---------- */

const SUN_BRIM = twin([[0, -36], [88, -32], [150, -18], [194, 8, 0.6], [160, 34], [86, 45], [0, 49]]);
const SUN_CROWN = twin([[0, -110], [44, -128], [84, -112], [98, -56], [105, -4], [60, 15], [0, 21]]);
const LEAF = outline([[8, -10, 0.4], [26, -52], [66, -82], [112, -92, 0.1], [104, -52], [74, -18], [36, -4]]);

/** A sun hat for expeditions, with a compass on its band. */
export const explorer = {
  shape: [SUN_BRIM, SUN_CROWN],
  draw(a: Art) {
    const sand: Ramp = { light: '#FFF4D8', base: '#EFD29A', deep: '#CC9E5E', shade: '#94683B' };
    const leather: Ramp = { light: '#C08A64', base: '#8C5638', deep: '#69392B', shade: '#472722' };
    form(a, SUN_BRIM, sand, 9, () => {
      cast(a, SUN_CROWN, sand.deep, { dx: 8, dy: 14, opacity: 0.7 });
      a.line('M-176 14C-140 30 -80 37 0 38C80 37 140 30 176 14', sand.shade, 3, 0.35);
    });
    form(a, SUN_CROWN, sand, 10, () => {
      a.line('M0 -112C-7 -94 -5 -80 -12 -60', sand.deep, 10, 0.55);
      crease(a, 'M-58 -106C-52 -90 -55 -74 -64 -60', sand.deep, 7, 0.4);
      crease(a, 'M58 -106C52 -90 55 -74 64 -60', sand.deep, 7, 0.4);
      coat(a, SUN_CROWN, 'M-130 -40Q0 -8 130 -40V60H-130Z', leather, 10);
    });
    a.shine(-78, -86, 6, 17, 12, 0.6);
    form(a, LEAF, 'leaf', 5, () => a.line('M14 -14C40 -44 70 -66 104 -86', RAMPS.leaf.shade, 4, 0.6));
    a.ball(0, -4, 26, 26, 'yellow', { gloss: false, shade: 0.12 });
    a.dot(0, -5, 18, 18, '#FFFCF5');
    a.flat('M5 -23L7 -3L-6 -7Z', RAMPS.red.base);
    a.flat('M-5 13L-6 -7L7 -3Z', RAMPS.metal.deep);
  },
};

export const GOLD: Ramp = { light: '#FFF0AE', base: '#FFC630', deep: '#F0911E', shade: '#C9620F' };
const CROWN_FRONT = outline([[-90, 2, 0.4], [-108, -82, 0.15], [-76, -34, 0.5], [-56, -92, 0.15], [-28, -26, 0.5], [0, -104, 0.15], [28, -26, 0.5], [56, -92, 0.15], [76, -34, 0.5], [108, -82, 0.15], [90, 2, 0.4], [50, 20], [0, 26], [-50, 20]]);
const CROWN_CAP = outline([[-88, -4, 0.5], [-92, -40], [-58, -68], [0, -78], [58, -68], [92, -40], [88, -4, 0.5], [0, 14]]);
/** Five points to count. The jewels are ones and zeros. */
export const crown = {
  shape: [CROWN_FRONT],
  /** The velvet inside. A horn may stand between it and the gold. */
  back(a: Art) {
    form(a, CROWN_CAP, { light: '#FF9BA6', base: '#E83E62', deep: '#B92455', shade: '#7C1645' }, 8, () => a.line('M-34 -74C-42 -50 -42 -30 -36 -6M34 -74C42 -50 42 -30 36 -6', '#7C1645', 5, 0.3));
  },
  draw(a: Art) {
    repeat(a, [[-108, -86], [-56, -97], [0, -110], [56, -97], [108, -86]], () => a.ball(0, 0, 12, 12, GOLD));
    form(a, CROWN_FRONT, GOLD, 8, () => {
      a.line('M-104 -30Q0 6 104 -30', GOLD.deep, 5, 0.6);
      a.line('M-100 10Q0 40 100 10', GOLD.light, 8, 0.7);
    });
    a.ball(0, 2, 13, 13, 'coral');
    for (const x of [-60, 60]) a.pill(x - 7, -20, 14, 28, 'purple', { rotate: x / 7, gloss: false });
    repeat(a, [[-32, -3], [32, -3]], () => a.ball(0, 0, 7, 7, 'turquoise', { gloss: false }));
    a.shine(-88, -30, 5, 14, 10, 0.7);
  },
};

const NIGHT: Ramp = { light: '#A3A8FF', base: '#5A52E0', deep: '#4035B5', shade: '#2B2280' };
const WIZARD_BRIM = twin([[0, -28], [88, -30], [146, -26], [182, -8, 0.6], [148, 20], [80, 36], [0, 41]]);
const WIZARD_CONE = outline([[-98, -2, 0.5], [-78, -58], [-52, -112], [-14, -164], [44, -190], [94, -174, 0.35], [66, -156, 0.5], [58, -122], [80, -62], [100, -2, 0.5], [56, 14], [0, 18], [-56, 14]]);

/** The hat of a wizard, with a tip that has a will of its own. */
export const wizard = {
  shape: [WIZARD_BRIM, WIZARD_CONE],
  draw(a: Art) {
    form(a, WIZARD_BRIM, NIGHT, 9, () => cast(a, WIZARD_CONE, NIGHT.deep, { dx: 8, dy: 12, opacity: 0.8 }));
    form(a, WIZARD_CONE, NIGHT, 10, () => {
      a.line('M-40 -96C-8 -84 30 -92 60 -112M-14 -134C8 -124 36 -132 58 -146', NIGHT.deep, 8, 0.6);
      coat(a, WIZARD_CONE, 'M-130 -38Q0 -8 130 -38V60H-130Z', { light: '#FFE79A', base: '#FFC53A', deep: '#F08C1A', shade: '#C9620F' }, 10);
      a.flat(star(-36, -60, 18, 9, 5, -78, 0.3) + star(36, -58, 11, 5.5, 5, -100, 0.3) + star(4, -112, 11, 5.5, 5, -84, 0.3), '#FFE08A');
    });
    a.shine(-64, -56, 5, 20, 22, 0.45);
    a.ring(0, -6, 23, 20, 9, { light: '#FFFFFF', base: '#E3EAFB', deep: '#A9B7E2', shade: '#8593C4' });
    a.ball(94, -172, 16, 16, 'yellow');
  },
};

/* ---------- around the head: (0, 0) is the middle between the eyes ---------- */

/** The material of the space helmet and of the suit below it. */
export const SHELL: Ramp = { light: '#FFFFFF', base: '#EEF2FD', deep: '#C6D1EE', shade: '#8E9CCB' };
const HELMET = oval(0, -4, 202, 194);
const VISOR = twin([[0, -136], [98, -122], [163, -40], [155, 64], [94, 124], [0, 137]]);
const GLASS = twin([[0, -124], [90, -111], [151, -37], [143, 60], [87, 113], [0, 125]]);
const COLLAR = limb([[-134, 146, 20], [-76, 182, 25], [0, 194, 27], [76, 182, 25], [134, 146, 20]]);
const PODS = [oval(-203, -2, 22, 50), oval(203, -2, 22, 50)];

export const helmet = {
  shape: [HELMET, ...PODS],
  /** `face` draws what looks out of it. */
  draw(a: Art, face: () => void) {
    form(a, COLLAR, 'blue', 8, () => a.line('M-120 152Q-60 190 0 192Q60 190 120 152', '#FFFFFF', 6, 0.35));
    for (const pod of PODS) form(a, pod, 'orange', 6);
    form(a, HELMET, SHELL, 14, () => a.line('M-19 -206C-22 -172 -22 -158 -19 -130M19 -206C22 -172 22 -158 19 -130', RAMPS.orange.base, 9));
    a.shine(-122, -132, 34, 13, -46, 0.95);
    // The rim of the opening takes the light from below, because it is hollow.
    form(a, VISOR, { light: '#7887C4', base: '#93A1D6', deep: '#DDE5FA', shade: '#56639A' }, 5);
    within(a, GLASS, () => {
      stamp(a, GLASS, 'fill="#2C3A74"');
      face();
      a.line('M-172 -40C-150 -118 -66 -134 0 -134C66 -134 140 -118 164 -40', INK, 28, 0.25);
      a.line('M-130 -18C-126 -58 -104 -86 -72 -98M-129 10V16', '#FFFFFF', 13, 0.8);
      a.line('M126 56C117 80 100 97 78 107', '#FFFFFF', 8, 0.55);
    });
  },
};

export const AQUA: Ramp = { light: '#A6F5EA', base: '#1CC2B0', deep: '#0E8F8A', shade: '#0B6470' };
const CUP = oval(0, 0, 36, 54);
const CUPS = [oval(-176, 14, 36, 54), oval(176, 14, 36, 54)];
const headband = (top: number) => limb([[-172, 4, 14], [-138, top * 0.62, 15], [0, top, 16], [138, top * 0.62, 15], [172, 4, 14]]);

export const headphones = {
  /** `top` is how high the band goes over the head. */
  shape: (top: number) => [headband(top), ...CUPS],
  band(a: Art, top: number) {
    form(a, headband(top), AQUA, 7);
    a.line(trace([[-128, top * 0.66], [-84, top * 0.9], [-30, top - 6]]), '#FFFFFF', 6, 0.55);
  },
  cups(a: Art) {
    for (const m of BOTH) form(a, m(oval(-152, 14, 27, 58, 6)), 'ink', 6);
    repeat(a, [[-176, 14], [176, 14]], () => {
      form(a, CUP, AQUA, 8, () => a.dot(-2, -1, 25, 40, AQUA.deep, 0.35));
      form(a, star(-2, 0, 24, 12, 5, -90, 0.32), 'yellow', 3);
      a.shine(-17, -34, 5, 11, 26, 0.7);
    });
  },
};

/** Two zeros to look through. `gap` is the distance between the eyes. */
export const glasses = {
  arms(a: Art, gap: number) {
    const x = gap / 2;
    a.line(`M${-x - 50} -10L${-x - 90} -20M${x + 50} -10L${x + 90} -20`, RAMPS.blue.deep, 13);
  },
  draw(a: Art, gap: number) {
    const x = gap / 2;
    a.tube(`M${-x + 50} -8Q0 -30 ${x - 50} -8`, 14, 'blue');
    repeat(a, [[-x, 2], [x, 2]], () => {
      // No tint in the middle, so that the eyes stay clear.
      a.dot(0, 0, 52, 52, a.radial([[0.55, '#BFE3FF', 0], [1, '#BFE3FF', 0.55]]));
      a.line('M-39 -8C-36 -22 -28 -32 -16 -38M-38 8V9', '#FFFFFF', 8, 0.8);
      a.ring(0, 0, 60, 60, 14, 'blue');
    });
  },
};

/* ---------- around the neck: (0, 0) is the middle of the neck ---------- */

const RAINBOW = ['red', 'orange', 'yellow', 'leaf', 'sky', 'blue', 'purple'] as const;
const LOOP_SPINE: Joint[] = [[-148, -46, 24], [-98, 6, 38], [0, 32, 43], [98, 6, 38], [148, -46, 24]];
const TAIL_SPINE: Joint[] = [[46, 40, 26], [70, 78, 32], [78, 118, 35]];
const LOOP = limb(LOOP_SPINE);
const TAIL = limb(TAIL_SPINE);
const KNOT = outline([[20, 4, 0.8], [58, -14], [92, 6], [98, 46], [62, 68], [24, 52]]);

interface RainbowOptions {
  /** The far side of the cloth has less light. */
  far?: boolean;
  /** More drawing on the cloth. It gets the colours of the shade, for more shadows. */
  marks?: (shade: string) => void;
}
/**
 * Paints the colours of the rainbow across a strip of cloth. The light lies over all of them,
 * and the shade is a second rainbow of darker colours, so that yellow turns orange in it and
 * green turns teal.
 */
export function rainbow(a: Art, d: string, spine: Joint[], colors: readonly (typeof RAINBOW)[number][], px: number, { far = false, marks }: RainbowOptions = {}) {
  const step = (spine.length - 1) / colors.length;
  const [[x, y, half], [nx, ny]] = spine;
  const [ex, ey] = spine[spine.length - 1];
  const [bright, dark] = far ? (['deep', 'shade'] as const) : (['base', 'deep'] as const);
  const stops = colors.map((color, i) => {
    const at = follow(spine, (i + 0.5) * step);
    const way = ((at.x - x) * (ex - x) + (at.y - y) * (ey - y)) / ((ex - x) ** 2 + (ey - y) ** 2);
    return `<stop offset="${Math.round(way * 100) / 100}" stop-color="${RAMPS[color][dark]}"/>`;
  });
  const shade = `url(#${a.def((id) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${ex}" y2="${ey}">${stops.join('')}</linearGradient>`)})`;
  // The first colour begins before the strip does, so that it covers the round end.
  const long: Joint[] = [[1.5 * x - 0.5 * nx, 1.5 * y - 0.5 * ny, half], ...spine];
  within(a, d, () => {
    stamp(a, d, `fill="${RAMPS[colors[colors.length - 1]][bright]}"`);
    colors.slice(0, -1).forEach((color, i) => a.flat(bands(long, [[i ? 1 + i * step : 0, 1 + (i + 1) * step]], 0.3, 1.3), RAMPS[color][bright]));
    if (!far) stamp(a, d, `fill="${a.radial([[0, '#FFFFFF', 0.45], [0.5, '#FFFFFF', 0.12], [1, '#FFFFFF', 0]], 0.25, 0.2, 0.85)}"`);
    for (const reach of [0.5, 1]) stamp(a, `M-900 -900H900V900H-900Z${d}`, `fill="${shade}" fill-rule="evenodd" opacity=".55"`, -px * reach, -px * reach * 1.15);
    marks?.(shade);
  });
}

export const scarf = {
  shape: [LOOP],
  /** `above` draws what throws its shadow on the scarf. */
  draw(a: Art, above?: (shade: string) => void) {
    rainbow(a, TAIL, TAIL_SPINE, ['purple', 'blue', 'leaf', 'yellow', 'red'], 9);
    rainbow(a, LOOP, LOOP_SPINE, RAINBOW, 11, {
      marks: (shade) => {
        a.line('M-128 -6C-78 44 -26 56 26 52', shade, 7, 0.4);
        above?.(shade);
      },
    });
    form(a, KNOT, 'pink', 8, () => a.line('M40 2C32 20 32 40 44 58M64 -8C58 14 60 40 72 62', RAMPS.pink.shade, 5, 0.4));
  },
};
