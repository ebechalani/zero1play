/**
 * Everything ZERO and ONE are made of. Each part is drawn around its own joint at
 * (0, 0), so the same drawing serves the still pictures and the animated puppet.
 *
 * `side` is 1 for the right half of the picture and -1 for the left half. Shapes are
 * mirrored by moving their points, never with a transform, so the light always comes
 * from the upper left and the flag of the 1 always stays on the left.
 */
import { Art, ellipse, mix, pathBox, RAMPS, roundRect, star, type Ramp } from '../kit.ts';

export type Who = 'zero' | 'one';
export type EyeShape = 'open' | 'happy' | 'wide' | 'wink' | 'star' | 'thinking' | 'sly';
export type MouthShape = 'smile' | 'grin' | 'laugh' | 'oh' | 'hmm' | 'smirk' | 'talk';
export type HandShape = 'relaxed' | 'open' | 'show' | 'wave' | 'point' | 'pointUp' | 'thumbsUp' | 'fist';
export type Side = 1 | -1;

/* ---------- colours ---------- */

interface Look {
  /** Light of the eyes and the mouth: bright core, body colour, halo. */
  glow: [string, string, string];
  hand: Ramp;
  foot: Ramp;
}

export const LOOKS: Record<Who, Look> = {
  zero: {
    glow: ['#F4FFFD', '#83F2E4', '#3FE0CF'],
    hand: { light: '#A9F5EA', base: '#2CCBB9', deep: '#119A92', shade: '#0B6470' },
    foot: { light: '#A9F5EA', base: '#2CCBB9', deep: '#119A92', shade: '#0B6470' },
  },
  one: {
    glow: ['#FFFDF0', '#FFE28A', '#FFD98C'],
    hand: { light: '#FFD0A1', base: '#FF9640', deep: '#E66A1F', shade: '#B0441A' },
    foot: { light: '#FFC08F', base: '#FB8332', deep: '#D9591B', shade: '#A93F18' },
  },
};

/** Where the face sits on each screen, measured from its centre. */
export const FACE = {
  zero: { eyeX: 41, eyeY: -9, rx: 19.5, ry: 27.5, mouthY: 42, mouthW: 20, cheekX: 57, cheekY: 32, cheekR: 12.5 },
  one: { eyeX: 37, eyeY: -4, rx: 17.5, ry: 24.5, mouthY: 41, mouthW: 18, cheekX: 55, cheekY: 32, cheekR: 11 },
} satisfies Record<Who, unknown>;

/* ---------- helpers ---------- */

const n = (value: number) => String(Math.round(value * 100) / 100);

/** Mirrors a path written with absolute M, L, C, Q and Z only. */
function sided(d: string, side: number): string {
  return side > 0 ? d : d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, x: string, y: string) => `${-Number(x)} ${y}`);
}

/** Turns the points of such a path, so that the light stays where it is. */
function turned(d: string, degrees: number): string {
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  return d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, x: string, y: string) => `${n(Number(x) * cos - Number(y) * sin)} ${n(Number(x) * sin + Number(y) * cos)}`);
}

interface Skin {
  fill: string;
  mid: string;
  deep: string;
}

/**
 * The kit's `solid`, for paints that change colour along the shape. `lit` is the outline of
 * the light, for shapes with a deep notch that would otherwise throw a shade on themselves.
 */
function mass(a: Art, d: string, skin: Skin, size: number, inside?: (a: Art) => void, lit = d): void {
  const layer = (path: string, paint: string, k: number) =>
    `<path d="${path}" fill="${paint}"${k ? ` transform="translate(${n(-size * k)} ${n(-size * 1.15 * k)})"` : ''}/>`;
  a.clip(d, () => {
    a.raw(layer(d, skin.deep, 0) + layer(lit, skin.mid, 0.55) + layer(lit, skin.fill, 1));
    inside?.(a);
  });
}

/* ---------- ZERO: the ring ---------- */

export const RING = { rx: 133, ry: 160, thickness: 53 };

const GLASS: [number, string][] = [[0, '#35458F'], [0.5, '#212E66'], [1, '#121A40']];

/** The glass behind the ring. Drawn before the face. */
export function zeroScreen(a: Art): void {
  const rx = RING.rx - RING.thickness + 8;
  const ry = RING.ry - RING.thickness + 8;
  a.flat(ellipse(0, 0, rx, ry), a.radial(GLASS, 0.42, 0.3, 0.72));
  a.dot(0, ry * 0.92, rx * 0.8, ry * 0.5, a.radial([[0, '#2FD6C6', 0.34], [1, '#2FD6C6', 0]]));
}

/** The glossy 0 itself. Drawn over the edge of the glass. */
export function zeroRing(a: Art): void {
  const { rx, ry, thickness: t } = RING;
  const mx = rx - t / 2;
  const my = ry - t / 2;
  const s = t * 0.1;
  const clip = a.def((id) => `<clipPath id="${id}"><path clip-rule="evenodd" d="${ellipse(0, 0, rx, ry)} ${ellipse(0, 0, rx - t, ry - t)}"/></clipPath>`);
  const oval = (paint: string, dx: number, dy: number, width: number, opacity = 1) =>
    `<ellipse cx="${n(dx)}" cy="${n(dy)}" rx="${n(mx)}" ry="${n(my)}" fill="none" stroke="${paint}" stroke-width="${n(width)}"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`;
  const deep = a.linear([[0, '#1B46B8'], [0.45, '#17549F'], [1, '#0A7F7B']], 64);
  const mid = a.linear([[0, '#2057D2'], [0.45, '#1B74BE'], [1, '#10A294']], 64);
  const base = a.linear([[0, '#3F7DFF'], [0.3, '#2A6BF0'], [0.62, '#1E93CC'], [0.88, '#1CC4B2']], 64);
  const glow = a.linear([[0, '#B5D0FF', 1], [0.34, '#93B8FF', 0.45], [0.6, '#93B8FF', 0]], 56);
  const bounce = a.linear([[0.52, '#8FF3E6', 0], [0.95, '#A6FFF3', 0.8]], 64);
  a.raw(
    `<g clip-path="url(#${clip})">` +
      oval(deep, 0, 0, t + 2) +
      oval(mid, -s * 0.6, -s * 0.75, t * 0.97) +
      oval(base, -s, -s * 1.25, t * 0.9) +
      oval(glow, -s * 1.2, -s * 1.6, t * 0.66, 0.5) +
      oval(glow, -s * 1.4, -s * 1.9, t * 0.46, 0.62) +
      oval(bounce, -s * 0.3, -s * 0.45, t * 0.4, 0.45) +
      oval(bounce, -s * 0.3, -s * 0.45, t * 0.2, 0.7) +
      '</g>',
  );
  a.line('M-105 -54C-97 -88 -79 -113 -54 -128', '#FFFFFF', 13, 0.82);
  a.dot(-33, -137, 7, 6, '#FFFFFF', 0.75, -20);
}

export function zeroAntenna(a: Art): void {
  a.tube('M0 12C0 -12 1 -28 5 -44', 14, { light: '#93B8FF', base: '#3B78FA', deep: '#1B46B8', shade: '#1E2F86' }, { gloss: false });
  a.ball(7, -62, 22, 22, 'yellow');
}

/* ---------- ONE: the pillar ---------- */

export const PILLAR = { half: 102, top: -470, screenY: -336, screenW: 160, screenH: 190 };

/** `short` takes a piece out of the lower half, for the app icon. */
export function onePillar(a: Art, short = 0): void {
  const { half, top, screenY, screenW, screenH } = PILLAR;
  const foot = -30 - short;
  const skin: Skin = {
    fill: a.linear([[0, '#FFC92F'], [0.42, '#FBBF24'], [0.74, '#FDA930'], [1, '#FF9238']]),
    mid: a.linear([[0, '#F7A923'], [0.6, '#F59A28'], [1, '#EE7A2C']]),
    deep: a.linear([[0, '#F08C1A'], [0.6, '#EC7A1A'], [1, '#D9591B']]),
  };
  mass(a, `M${-half} ${top + 112}C${-half} ${top + 40} ${-half + 40} ${top} 0 ${top}C${half - 40} ${top} ${half} ${top + 40} ${half} ${top + 112}L${half} ${foot - 28}C${half} ${foot - 10} ${half - 14} ${foot} ${half - 30} ${foot}L${30 - half} ${foot}C${14 - half} ${foot} ${-half} ${foot - 10} ${-half} ${foot - 28}Z`, skin, 12.5, () => {
    a.dot(-62, -190, 84, 210, a.radial([[0, '#FFF3C4', 0.62], [1, '#FFF3C4', 0]]));
    a.flat(`M${-half} ${foot - 82}H${half}V${foot + 10}H${-half}Z`, a.linear([[0, '#D9591B', 0], [1, '#C94F18', 0.62]]));
  });
  // The frame of the screen is a dip in the pillar: dark towards the light, bright away from it.
  a.flat(roundRect(-screenW / 2 - 7, screenY - screenH / 2 - 7, screenW + 14, screenH + 14, 99), a.linear([[0, '#D9731A'], [0.55, '#F4A42B'], [1, '#FFE59A']], 60));
  a.flat(roundRect(-screenW / 2, screenY - screenH / 2, screenW, screenH, 99), a.radial(GLASS, 0.42, 0.26, 0.78));
  a.dot(0, screenY + screenH * 0.32, screenW * 0.36, screenH * 0.17, a.radial([[0, '#7C86C9', 0.28], [1, '#7C86C9', 0]]));
  if (short) return;
  a.line('M-84 -206V-150', '#FFFFFF', 11, 0.7);
  // ONE wears a button in ZERO's blue, just as the ball on ZERO's antenna is in ONE's yellow.
  a.flat(ellipse(0, -150, 27, 27), a.linear([[0, '#D9731A'], [0.55, '#F4A42B'], [1, '#FFE59A']], 60));
  a.ball(0, -150, 21, 21, 'blue');
}

/** The flag of the 1 as a quiff. Its joint is the right shoulder, where the hair grows. */
export const QUIFF_JOINT: [number, number] = [PILLAR.half, PILLAR.top + 104];
/** Its outline, measured from the middle of the pillar's top. */
export const QUIFF = 'M102 108C105 12 74 -50 8 -53C-42 -55 -82 -30 -120 -22C-150 -16 -170 -28 -186 -48C-201 -66 -227 -60 -228 -34C-229 22 -172 82 -110 97C-99 99 -92 96 -84 88C-60 62 -26 40 18 36C62 33 92 66 102 108Z';

export function oneQuiff(a: Art): void {
  const strand = (d: string, light: string) => {
    a.group('translate(1 5)', () => a.flat(d, '#FFEBA6', 0.6));
    a.flat(d, light, 0.62);
  };
  a.group(`translate(${-PILLAR.half} -104)`, () => {
    a.solid(
      QUIFF,
      { light: '#FFE48C', base: '#FFC42B', deep: '#EE8518', shade: '#C9620F' },
      {
        shade: 0.09,
        inside: () => {
          strand('M-207 -24C-172 22 -112 26 -58 3C-24 -11 8 -18 48 -8C10 -11 -18 -2 -50 11C-108 36 -178 30 -207 -24Z', '#E67E18');
          strand('M-176 36C-132 58 -78 46 -28 22C-76 56 -134 70 -176 36Z', '#E67E18');
        },
      },
    );
    a.line('M-36 -36C-18 -41 8 -41 28 -36', '#FFFFFF', 12, 0.75);
    a.dot(49, -25, 6, 5, '#FFFFFF', 0.65, 30);
  });
}

/* ---------- glass ---------- */

/** Reflections on the glass. Drawn over the face. */
export function glass(a: Art, who: Who): void {
  if (who === 'zero') a.flat('M-67 -21C-65 -66 -36 -98 0 -98C9 -98 16 -97 24 -94C-18 -88 -51 -56 -60 0C-65 -4 -67 -13 -67 -21Z', '#FFFFFF', 0.12);
  else a.flat('M-68 -14C-68 -56 -38 -84 0 -84C10 -84 18 -83 26 -80C-18 -74 -50 -44 -58 6C-65 1 -68 -6 -68 -14Z', '#FFFFFF', 0.12);
}

/* ---------- eyes and mouths ---------- */

/** A bright line of light. */
function beam(a: Art, d: string, who: Who, width: number): void {
  const [core, body] = LOOKS[who].glow;
  a.line(d, mix(core, body, 0.5), width);
}

/** The soft pool of light around everything that glows. */
function halo(a: Art, who: Who, x: number, y: number, rx: number, ry: number, strength = 0.5): void {
  const color = LOOKS[who].glow[2];
  a.dot(x, y, rx, ry, a.radial([[0, color, strength], [0.45, color, strength * 0.55], [1, color, 0]]));
}

function openEye(a: Art, who: Who, x: number, y: number, rx: number, ry: number): void {
  const [core, body] = LOOKS[who].glow;
  halo(a, who, x, y, rx * 2, ry * 1.8);
  a.dot(x, y, rx, ry, a.linear([[0, core], [0.42, mix(core, body, 0.55)], [1, body]]));
  a.dot(x - rx * 0.26, y - ry * 0.42, rx * 0.38, ry * 0.27, '#FFFFFF', 0.95, -20);
}

/** Both eyes, drawn around the point between them. `m` picks the acting eye. */
export function eyes(a: Art, who: Who, shape: EyeShape, m: Side = 1): void {
  const { eyeX, rx, ry } = FACE[who];
  const [core, body] = LOOKS[who].glow;
  const arc = (x: number) => {
    halo(a, who, x, -ry * 0.1, rx * 2, ry * 1.4, 0.38);
    beam(a, `M${n(x - rx * 1.12)} ${n(ry * 0.34)}Q${n(x)} ${n(-ry * 0.95)} ${n(x + rx * 1.12)} ${n(ry * 0.34)}`, who, rx * 0.62);
  };
  for (const side of [-1, 1] as const) {
    const x = side * eyeX;
    const acting = side === m;
    if (shape === 'happy' || (shape === 'wink' && acting)) arc(x);
    else if (shape === 'open' || shape === 'wink') openEye(a, who, x, 0, rx, ry);
    else if (shape === 'wide') openEye(a, who, x, -2, rx * 1.18, ry * 1.12);
    else if (shape === 'thinking') openEye(a, who, x, 0, rx * 0.94, ry * (acting ? 0.98 : 0.78));
    else if (shape === 'sly') openEye(a, who, x, 0, rx, ry * (acting ? 1 : 0.8));
    else {
      halo(a, who, x, 0, rx * 2.1, ry * 1.7);
      a.flat(star(x, 0, rx * 1.6, rx * 0.9, 5, -90, 0.3), a.linear([[0, core], [1, body]]));
    }
  }
  if (shape === 'thinking' || shape === 'sly') {
    // One eyebrow goes up. On ZERO's round screen it has to stay away from the ring.
    const x = m * (who === 'zero' ? eyeX - rx * 0.42 : eyeX);
    beam(a, `M${n(x - m * rx * 0.9)} ${n(-ry * 1.36)}Q${n(x + m * rx * 0.15)} ${n(-ry * 1.78)} ${n(x + m * rx * 1.02)} ${n(-ry * 1.46)}`, who, rx * 0.36);
  }
}

export function cheeks(a: Art, who: Who): void {
  const { cheekX, cheekR } = FACE[who];
  for (const x of [-cheekX, cheekX]) a.dot(x, 0, cheekR, cheekR * 0.62, '#FF7F95', 0.45);
}

/** An open mouth in the shape of a laughing D, with a tongue. */
function openMouth(a: Art, who: Who, w: number, depth: number): void {
  const [core, body] = LOOKS[who].glow;
  const d = `M${n(-w)} 0C${n(-w)} ${n(-w * 0.2)} ${n(-w * 0.8)} ${n(-w * 0.22)} ${n(-w * 0.6)} ${n(-w * 0.16)}Q0 ${n(w * 0.04)} ${n(w * 0.6)} ${n(-w * 0.16)}C${n(w * 0.8)} ${n(-w * 0.22)} ${n(w)} ${n(-w * 0.2)} ${n(w)} 0C${n(w)} ${n(depth * 0.72)} ${n(w * 0.5)} ${n(depth)} 0 ${n(depth)}C${n(-w * 0.5)} ${n(depth)} ${n(-w)} ${n(depth * 0.72)} ${n(-w)} 0Z`;
  halo(a, who, 0, depth * 0.4, w * 1.8, depth * 1.3, 0.42);
  a.clip(d, () => {
    a.flat(d, a.linear([[0, core], [1, body]]));
    a.dot(0, depth * 1.02, w * 0.62, depth * 0.44, '#FF8C97', 0.95);
  });
}

export function mouth(a: Art, who: Who, shape: MouthShape, m: Side = 1): void {
  const w = FACE[who].mouthW;
  const [core, body] = LOOKS[who].glow;
  const line = (d: string) => {
    halo(a, who, 0, w * 0.2, w * 1.9, w * 1.2, 0.3);
    beam(a, d, who, w * 0.37);
  };
  if (shape === 'smile') line(`M${n(-w)} ${n(-w * 0.16)}Q0 ${n(w * 0.95)} ${n(w)} ${n(-w * 0.16)}`);
  else if (shape === 'grin') openMouth(a, who, w * 1.2, w * 1.28);
  else if (shape === 'laugh') openMouth(a, who, w * 1.36, w * 1.6);
  else if (shape === 'talk') openMouth(a, who, w * 0.98, w * 1.05);
  else if (shape === 'smirk') line(`M${n(-m * w * 0.9)} ${n(w * 0.12)}Q${n(m * w * 0.3)} ${n(w * 0.8)} ${n(m * w)} ${n(-w * 0.32)}`);
  else if (shape === 'hmm') {
    line(`M${n(-m * w * 0.7)} ${n(w * 0.1)}C${n(-m * w * 0.4)} ${n(-w * 0.34)} ${n(-m * w * 0.08)} ${n(-w * 0.2)} ${n(m * w * 0.12)} ${n(w * 0.06)}C${n(m * w * 0.32)} ${n(w * 0.32)} ${n(m * w * 0.62)} ${n(w * 0.24)} ${n(m * w * 0.84)} ${n(-w * 0.14)}`);
  } else {
    halo(a, who, 0, w * 0.3, w * 1.4, w * 1.6, 0.42);
    a.dot(0, w * 0.3, w * 0.58, w * 0.74, a.linear([[0, core], [1, body]]));
  }
}

/* ---------- hands ---------- */

const PALM = 'M-20 41C-31 36.6 -42 32 -50 22C-60 10 -71 -1 -67 -14C-63 -25 -50 -24 -43 -14C-41 -11 -40 -10 -38 -8C-42 -34 -40 -76 1 -76C41 -76 45 -42 42 -12C40 10 32 31 19 41C8.5 48.5 -8 45.8 -20 41Z';
const FINGERS = ['M-11 -82C-13 -66 -13 -56 -12 -47', 'M13 -82C16 -66 16 -56 15 -47'];
/** The gap between the thumb and the fingers. */
const GAP = 'M-58 -22L-50 -60L-20 -60L-20 0L-38 0Z';

export function hand(a: Art, who: Who, shape: HandShape, side: Side): void {
  const paint = LOOKS[who].hand;
  const right = side > 0;
  /** The creases between the fingers run over the edge of a hand and are cut off there. */
  const crease = (d: string) => a.line(sided(d, side), mix(paint.deep, paint.shade, 0.35), 4.5, 0.5);
  const skin = { fill: a.volume(paint), mid: mix(paint.deep, paint.base, 0.55), deep: paint.deep };
  /** Like the kit's `solid`. A thumb that faces the light stays lit, also beside the `gap`. */
  const form = (d: string, creases: string[] = [], shade = 0.1, gap = '') => {
    const outline = sided(d, side);
    const { w, h } = pathBox(outline);
    mass(a, outline, skin, Math.min(w, h) * shade, () => creases.forEach(crease), right ? outline + gap : outline);
  };
  const pill = (x: number, y: number, w: number, h: number, rotate = 0, shade = 0.14) =>
    a.pill(right ? x : -x - w, y, w, h, paint, { rotate: rotate * side, gloss: false, shade });

  if (shape === 'relaxed') {
    form('M-4 -39C18 -41 34 -25 35 0C36 27 22 43 2 43C-18 43 -31 28 -32 7C-33 -17 -22 -37 -4 -39Z');
    pill(-40, -13, 26, 45, 18);
    a.shine(right ? -9 : -13, -25, 9.5, 5.5, -32, 0.65);
  } else if (shape === 'open') {
    form(PALM, FINGERS, 0.1, GAP);
    a.shine(right ? -25 : -28, right ? -52 : -46, 5.5, 10, 14, 0.65);
  } else if (shape === 'show') {
    // The open hand with its palm up, as if to say "look at this".
    const [palm, gap, ...fingers] = [PALM, GAP, ...FINGERS].map((d) => turned(d, 72));
    form(palm, fingers, 0.075, gap);
    a.shine(right ? 16 : -19, right ? -24 : -30, 10, 5, right ? 4 : -4, 0.65);
  } else if (shape === 'wave') {
    form('M-21 40C-32 34.8 -41 26 -47 14C-54 1 -64 -11 -58 -23C-52 -33 -40 -30 -35 -19C-34 -16 -33 -14 -31 -12C-36 -36 -33 -78 8 -78C47 -78 47 -44 43 -14C40 9 33 30 19 41C8.5 48.5 -10 45.2 -21 40Z', ['M-4 -84C-6 -68 -6 -58 -5 -49', 'M20 -84C23 -68 23 -58 22 -49'], 0.1, GAP);
    a.shine(right ? -18 : -35, right ? -54 : -44, 5, 10, 14, 0.65);
  } else if (shape === 'fist') {
    form('M-33 -4C-35 -29 -18 -39 2 -39C24 -39 37 -27 37 -4C37 21 24 36 2 36C-20 36 -31 20 -33 -4Z', ['M-3 -45C-5 -31 -5 -23 -4 -15', 'M14 -45C17 -30 17 -22 16 -14']);
    pill(-36, -9, 52, 26, 7);
    a.shine(right ? -17 : -25, right ? -27 : -17, 6.5, 4.5, -36, 0.6);
  } else if (shape === 'thumbsUp') {
    form('M-24 -8C-24 -26 -12 -34 -6 -46C-1 -56 -2 -70 10 -73C24 -76 32 -62 30 -48C28 -36 24 -28 26 -12Z', [], 0.12);
    form('M-38 6C-38 -14 -26 -23 -4 -23C24 -23 40 -14 40 10C40 33 25 44 0 44C-25 44 -38 32 -38 6Z', ['M-46 4C-30 -2 -17 -2 -6 0', 'M-46 23C-30 17 -17 17 -6 19']);
    a.shine(right ? 8 : -20, -58, 4.5, 8, right ? 12 : -8, 0.65);
  } else if (shape === 'point') {
    pill(0, -33, 68, 31, -4);
    form('M-37 4C-37 -23 -21 -36 3 -36C27 -36 35 -22 35 2C35 27 20 39 -4 39C-26 39 -37 27 -37 4Z', ['M13 5C22 3 31 3 44 6', 'M10 22C19 20 28 20 40 23']);
    pill(-31, -20, 45, 25, 24);
    a.shine(right ? -8 : -16, -28, 8, 4, -14, 0.6);
  } else {
    pill(-33, -75, 31, 68, -3);
    form('M-36 6C-36 -8 -30 -20 -14 -24C-6 -34 6 -34 12 -26C22 -32 38 -22 38 6C38 30 23 42 1 42C-22 42 -36 30 -36 6Z', ['M11 -34C15 -22 16 -15 15 -8']);
    pill(-39, -7, 55, 26, 10);
    a.shine(right ? -24 : 13, -58, 4.5, 10, right ? -3 : 3, 0.65);
  }
}

/* ---------- feet ---------- */

/** `planted`: the foot stands right under the body, which throws its shade on it. */
export function foot(a: Art, who: Who, side: Side, planted = true): void {
  const paint = LOOKS[who].foot;
  if (who === 'zero') {
    a.solid(sided('M-44 -14C-44 -38 -26 -54 -2 -54C28 -54 48 -36 48 -14C48 -4 42 0 33 0L-31 0C-39 0 -44 -5 -44 -14Z', side), paint, {
      shade: 0.13,
      inside: () => planted && a.flat(ellipse(-55 * side, -RING.ry - 30, RING.rx + 7, RING.ry + 11), paint.deep, 0.75),
    });
    a.shine(side > 0 ? 19 : -25, -31, 8, 4.5, side > 0 ? 24 : -28, 0.55);
  } else {
    a.solid(sided('M-80 -34C-80 -52 -68 -64 -48 -64L30 -64C58 -64 78 -50 78 -27C78 -8 66 0 48 0L-54 0C-72 0 -80 -10 -80 -34Z', side), paint, { shade: 0.13 });
    a.shine(side > 0 ? -34 : -44, -51, 18, 5, -4, 0.6);
  }
}

/* ---------- extras around the figure ---------- */

/** Little things that make a pose easier to read. Each is a few pieces that move on their own. */
export type Extra = 'thoughts' | 'confetti' | 'spark' | 'bulb';

export const EXTRA_PIECES: Record<Extra, number> = { thoughts: 3, confetti: 3, spark: 1, bulb: 2 };

/** Confetti made of zeros and ones, arranged around each robot. The first number is the piece it belongs to. */
type Bit = [piece: number, digit: 0 | 1, x: number, y: number, size: number, turn: number, paint: Ramp];
const { coral, turquoise, purple, pink, yellow, blue } = RAMPS;
const CONFETTI: Record<Who, Bit[]> = {
  zero: [
    [0, 0, -214, -470, 16, 0, coral],
    [0, 1, -84, -532, 28, 40, purple],
    [0, 0, 84, -520, 13, 0, yellow],
    [0, 1, 236, -404, 26, -30, pink],
    [1, 1, -160, -556, 24, -38, yellow],
    [1, 0, 14, -572, 15, 0, pink],
    [1, 1, 158, -548, 28, 24, coral],
    [1, 0, -232, -268, 13, 0, yellow],
    [2, 0, 222, -496, 15, 0, purple],
    [2, 1, -238, -372, 26, 22, blue],
    [2, 0, 236, -260, 13, 0, coral],
    [2, 1, -20, -488, 22, -20, coral],
  ],
  one: [
    [0, 0, 150, -572, 14, 0, coral],
    [0, 1, 236, -484, 28, -30, purple],
    [0, 0, -232, -178, 15, 0, turquoise],
    [0, 1, -172, -168, 26, 34, pink],
    [1, 1, 128, -508, 24, 28, turquoise],
    [1, 0, 232, -304, 14, 0, pink],
    [1, 1, -238, -232, 26, 16, coral],
    [1, 0, 168, -212, 13, 0, blue],
    [2, 0, 214, -560, 16, 0, blue],
    [2, 1, 232, -226, 24, 36, coral],
    [2, 0, -138, -232, 12, 0, purple],
    [2, 1, -230, -120, 24, -28, blue],
  ],
};

export function extra(a: Art, who: Who, name: Extra, piece: number, m: Side = 1): void {
  if (name === 'confetti') {
    for (const [group, digit, cx, y, size, turn, paint] of CONFETTI[who]) {
      if (group !== piece) continue;
      const x = who === 'one' ? cx : cx * m;
      if (digit === 0) {
        a.raw(`<circle cx="${x}" cy="${y}" r="${size - 4}" fill="none" stroke="${paint.deep}" stroke-width="9"/>`);
        a.raw(`<circle cx="${x - 0.8}" cy="${y - 1}" r="${size - 4}" fill="none" stroke="${mix(paint.base, paint.light, 0.25)}" stroke-width="6.6"/>`);
      } else {
        const rad = ((turn * m) * Math.PI) / 180;
        const [dx, dy] = [(Math.sin(rad) * size) / 2, (Math.cos(rad) * size) / 2];
        a.tube(`M${n(x - dx)} ${n(y - dy)}L${n(x + dx)} ${n(y + dy)}`, 11, { ...paint, base: mix(paint.base, paint.light, 0.2) }, { gloss: false });
      }
    }
  } else if (name === 'thoughts') {
    const [x, y, r] = [[0, 0, 8], [24, -36, 12.5], [58, -82, 19]][piece];
    a.ball(x * m, y, r, r, 'sky');
  } else if (name === 'spark') {
    for (const [angle, near, far] of [[-28, 0, 26], [4, -6, 28], [36, 0, 26]] as const) {
      const rad = (angle * Math.PI) / 180;
      const at = (r: number) => `${n(m * Math.sin(rad) * (44 + r))} ${n(-Math.cos(rad) * (44 + r))}`;
      a.tube(`M${at(near)}L${at(far)}`, 12, 'coral', { gloss: false });
    }
  } else if (piece === 0) {
    a.dot(0, 0, 66, 66, a.radial([[0, '#FFE08A', 0.75], [0.5, '#FFE08A', 0.3], [1, '#FFE08A', 0]]));
  } else {
    a.solid('M-12 20L12 20L12 38C12 45 8 48 0 48C-8 48 -12 45 -12 38Z', 'metal', { shade: 0.12 });
    a.line('M-11 30H11', RAMPS.metal.deep, 3.5, 0.8);
    a.solid('M-13 26C-14 18 -29 12 -29 -7C-29 -24 -16 -35 0 -35C16 -35 29 -24 29 -7C29 12 14 18 13 26Z', 'yellow', { shade: 0.08 });
    a.shine(-12, -18, 7, 4.5, -38, 0.85);
    a.line('M-6 20V8L0 1L6 8V20', '#FFF7D6', 3.5, 0.9);
  }
}
