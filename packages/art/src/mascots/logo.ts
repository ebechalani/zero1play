/**
 * The ZERO1 PLAY logo and the app icon. Pure paths without any font. The O is ZERO's
 * ring and the 1 is ONE, drawn with the same parts as the mascots themselves.
 */
import { Art, ellipse, roundRect, type Ramp } from '../kit.ts';
import { cheeks, eyes, FACE, foot, glass, mouth, onePillar, oneQuiff, PILLAR, QUIFF, QUIFF_JOINT, RING, zeroAntenna, zeroRing, zeroScreen, type Who } from './parts.ts';

const n = (value: number) => String(Math.round(value * 100) / 100);

/* ---------- letters ---------- */

type Corner = [x: number, y: number, radius: number];

/** A closed outline whose corners are rounded one by one. */
function soft(corners: Corner[]): string {
  const count = corners.length;
  let d = '';
  corners.forEach(([x, y, r], i) => {
    const towards = ([tx, ty]: Corner) => {
      const length = Math.hypot(tx - x, ty - y);
      return [(tx - x) / length, (ty - y) / length];
    };
    const [px, py] = towards(corners[(i + count - 1) % count]);
    const [qx, qy] = towards(corners[(i + 1) % count]);
    const k = r * 0.45;
    d += `${i ? 'L' : 'M'}${n(x + px * r)} ${n(y + py * r)}C${n(x + px * k)} ${n(y + py * k)} ${n(x + qx * k)} ${n(y + qy * k)} ${n(x + qx * r)} ${n(y + qy * r)}`;
  });
  return `${d}Z`;
}

interface Letter {
  /** Stands on y = 0 and is 300 high. */
  d: string;
  width: number;
  /** Where the light catches the letter. */
  shine: string;
}

const CORNER_SHINE = 'M26 -212V-248Q26 -274 52 -274H70M98 -274H99';

const LETTERS = {
  Z: {
    width: 216,
    d: soft([[0, -300, 40], [216, -300, 40], [216, -212, 28], [112, -84, 12], [216, -84, 40], [216, 0, 40], [0, 0, 40], [0, -88, 28], [104, -216, 12], [0, -216, 40]]),
    shine: 'M36 -274H96M124 -274H125',
  },
  E: {
    width: 186,
    d: soft([[0, -300, 42], [186, -300, 38], [186, -221, 38], [90, -221, 10], [90, -189, 10], [168, -189, 36], [168, -112, 36], [90, -112, 10], [90, -79, 10], [186, -79, 38], [186, 0, 38], [0, 0, 42]]),
    shine: CORNER_SHINE,
  },
  R: {
    width: 224,
    d: 'M0 -260C0 -287 13 -300 40 -300L116 -300C178 -300 216 -262 216 -202C216 -160 196 -130 166 -114L220 -37C232 -18 222 0 200 0L166 0C150 0 140 -6 131 -19L98 -72Q90 -84 90 -70L90 -40C90 -13 77 0 50 0L40 0C13 0 0 -13 0 -40ZM104 -226C95 -226 90 -221 90 -212L90 -190C90 -181 95 -176 104 -176L118 -176C134 -176 143 -186 143 -201C143 -216 134 -226 118 -226Z',
    shine: CORNER_SHINE,
  },
  // The hole of the P is a play button.
  P: {
    width: 210,
    d: `M0 -256C0 -285 15 -300 44 -300L112 -300C173 -300 210 -261 210 -199C210 -137 173 -98 112 -98L100 -98L100 -44C100 -15 85 0 56 0L44 0C15 0 0 -15 0 -44Z${soft([[88, -246, 16], [88, -152, 16], [156, -199, 16]])}`,
    shine: CORNER_SHINE,
  },
  L: { width: 180, d: soft([[0, -300, 44], [100, -300, 44], [100, -94, 10], [180, -94, 44], [180, 0, 44], [0, 0, 44]]), shine: 'M26 -200V-248Q26 -274 54 -274M26 -172V-171' },
  A: {
    width: 252,
    d: `${soft([[64, -300, 52], [188, -300, 52], [252, 0, 44], [154, 0, 38], [142, -52, 10], [110, -52, 10], [98, 0, 38], [0, 0, 44]])}${soft([[126, -222, 12], [100, -116, 12], [152, -116, 12]])}`,
    shine: 'M74 -226L80 -252Q85 -274 106 -274M134 -274H135',
  },
  Y: {
    width: 244,
    d: soft([[0, -300, 44], [106, -300, 42], [122, -234, 10], [138, -300, 42], [244, -300, 44], [172, -112, 16], [172, 0, 44], [72, 0, 44], [72, -112, 16]]),
    shine: 'M36 -250Q31 -274 52 -274M80 -274H81',
  },
} satisfies Record<string, Letter>;

const BLUE: Ramp = { light: '#A3C3FF', base: '#2F6DF2', deep: '#1B46B8', shade: '#1E2F86' };
const CORAL: Ramp = { light: '#FFB3A9', base: '#FF6B6B', deep: '#E0455A', shade: '#A92B55' };

function letter(a: Art, name: keyof typeof LETTERS, paint: Ramp): void {
  const { d, shine } = LETTERS[name];
  a.solid(d, paint, { shade: 0.075 });
  a.line(shine, '#FFFFFF', 12, 0.75);
}

/* ---------- the two robots as digits ---------- */

interface DigitOptions {
  /** Moves the whole face on its screen, to make a robot look somewhere. */
  look?: [number, number];
  /** Enlarges eyes and mouth, for pictures that are shown very small. */
  bold?: number;
}

function face(a: Art, who: Who, { look = [0, 0], bold = 1 }: DigitOptions): void {
  const f = FACE[who];
  a.group(`translate(${look.join(' ')})`, () => {
    a.group(`translate(0 ${n(f.cheekY + (bold - 1) * 50)}) scale(${n(2 - bold)})`, () => cheeks(a, who));
    a.group(`translate(0 ${n(f.mouthY + (bold - 1) * 20)}) scale(${bold})`, () => mouth(a, who, 'smile'));
    a.group(`translate(0 ${f.eyeY}) scale(${bold})`, () => eyes(a, who, 'open'));
  });
}

/** ZERO as a digit: no hands or feet. Drawn around the centre of the ring. `turn` tilts the antenna. */
function zero(a: Art, { turn = 6, ...options }: DigitOptions & { turn?: number } = {}): void {
  a.group(turn < 0 ? `rotate(${turn}) translate(0 ${6 - RING.ry})` : `translate(0 ${6 - RING.ry}) rotate(${turn})`, () => zeroAntenna(a));
  zeroScreen(a);
  face(a, 'zero', options);
  zeroRing(a);
  glass(a, 'zero');
}

/** ONE as a digit: no hands. Stands on (0, 0). `short` takes a piece out of the pillar and makes the feet smaller. */
function one(a: Art, { short = 0, ...options }: DigitOptions & { short?: number } = {}): void {
  a.group(short ? `translate(0 ${short})` : '', () => {
    onePillar(a, short);
    a.group(`translate(0 ${PILLAR.screenY})`, () => {
      face(a, 'one', options);
      glass(a, 'one');
    });
    a.group(`translate(${QUIFF_JOINT.join(' ')})`, () => oneQuiff(a));
  });
  for (const side of [-1, 1] as const) a.group(short ? `translate(${72 * side} 0) scale(0.86)` : `translate(${82 * side} 0)`, () => foot(a, 'one', side));
}

const moved = (d: string, dx: number, dy: number) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => `${n(Number(x) + dx)} ${n(Number(y) + dy)}`);

/** Simple outlines of both digits, for the white edge around them. */
const zeroOutline = `${ellipse(0, 0, RING.rx, RING.ry)}M-8 -140L9 -200L27 -196L10 -140Z${ellipse(14, -209, 22, 22)}`;
const oneOutline = `${roundRect(-PILLAR.half, PILLAR.top, PILLAR.half * 2, -PILLAR.top, 90)}${roundRect(-162, -64, 324, 64, 32)}${moved(QUIFF, 0, PILLAR.top)}`;

/* ---------- logo ---------- */

/** The logo itself, without the margin. ZERO1 stands on `baseline`. */
const SIZE = { width: 1190, height: 602, baseline: 414 };

/** Every piece of the logo: where it goes, how it is drawn, and its outline for the white edge. */
interface Piece {
  x: number;
  y: number;
  size: number;
  draw: (a: Art) => void;
  outline: string;
}

/** The outline of a letter without its holes. */
const solidOutline = (d: string) => d.slice(0, d.indexOf('Z') + 1);

function pieces(): Piece[] {
  const list: Piece[] = [];
  const word = (names: (keyof typeof LETTERS)[], x: number, y: number, size: number, gap: number, paint: Ramp) => {
    for (const name of names) {
      const { d, width } = LETTERS[name];
      list.push({ x, y, size, draw: (a) => letter(a, name, paint), outline: solidOutline(d) });
      x += (width + gap) * size;
    }
    return x;
  };
  const end = word(['Z', 'E', 'R'], 0, 0, 1, 22, BLUE);
  list.push({
    x: end + 125,
    y: -151,
    size: 0.97,
    draw: (a) => zero(a),
    outline: zeroOutline,
  });
  list.push({
    x: end + 371,
    y: 0,
    size: 0.79,
    draw: (a) => one(a),
    outline: oneOutline,
  });
  const next = word(['P'], 362, 188, 0.48, 40, CORAL);
  word(['L', 'A', 'Y'], next, 188, 0.48, 18, CORAL);
  return list;
}

/** Closes the little gaps between the pieces, so that the white edge is one calm shape. */
const FILLING = 'M118 -260H1136V-20H118ZM394 -30H796V160H394ZM826 -372L908 -388L986 -290V-200H838Z';

export interface LogoOptions {
  /** Puts a white edge around everything, like a sticker. For dark, coloured and busy backgrounds. */
  sticker?: boolean;
}

export function logoSvg({ sticker = false }: LogoOptions = {}): string {
  const margin = sticker ? 38 : 6;
  const a = new Art(sticker ? 'zero1-logo-sticker' : 'zero1-logo', SIZE.width + margin * 2, SIZE.height + margin * 2);
  const list = pieces();
  const edge = (color: string, width: number, dx = 0, dy = 0) => {
    a.group(dx || dy ? `translate(${dx} ${dy})` : '', () => {
      a.flat(FILLING, color);
      for (const { x, y, size, outline } of list) {
        a.raw(`<path d="${outline}" transform="translate(${n(x)} ${n(y)}) scale(${size})" fill="${color}" stroke="${color}" stroke-width="${n(width / size)}" stroke-linejoin="round"/>`);
      }
    });
  };
  a.group(`translate(${margin} ${margin + SIZE.baseline})`, () => {
    if (sticker) {
      edge('#B9C9F2', 56, 5, 8);
      edge('#FFFFFF', 56);
    }
    for (const { x, y, size, draw } of list) a.group(`translate(${n(x)} ${n(y)})${size === 1 ? '' : ` scale(${size})`}`, draw);
  });
  return a.toSvg();
}

/* ---------- app icon ---------- */

export interface AppIconOptions {
  /** Cuts the corners round, for places that do not do it themselves. Phones and app stores want the full square. */
  rounded?: boolean;
  /** Leaves the sky out, for systems that draw the background as a layer of its own. */
  bare?: boolean;
}

/** The sky behind the two, from top to bottom. */
export const APP_ICON_SKY = ['#D3EFFF', '#5DB6F4'] as const;

/**
 * ZERO and ONE side by side as 01, with large eyes so that they still look at you at
 * 32 pixels. Both fit in the middle 80 percent, so a phone may cut the icon into any shape.
 */
export function appIconSvg({ rounded = false, bare = false }: AppIconOptions = {}): string {
  const a = new Art('zero1-app-icon', 1024, 1024);
  if (!bare) a.flat(rounded ? roundRect(0, 0, 1024, 1024, 230) : 'M0 0H1024V1024H0Z', a.linear([[0, APP_ICON_SKY[0]], [1, APP_ICON_SKY[1]]]));
  a.dot(512, 470, 500, 500, a.radial([[0, '#FFFFFF', 0.75], [0.55, '#FFFFFF', 0.36], [1, '#FFFFFF', 0]]));
  a.group('translate(528 792) scale(1.36)', () => {
    a.shadow(-28, 2, 250, 26, 0.3, '#1B46B8');
    a.group('translate(82 0)', () => one(a, { short: 84, bold: 1.16, look: [-5, 4] }));
    a.group('translate(-138 -169) scale(1.06)', () => zero(a, { turn: -24, bold: 1.16, look: [3, -5] }));
  });
  return a.toSvg();
}
