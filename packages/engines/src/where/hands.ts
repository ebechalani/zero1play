// A hand as one sees it: the back with its nails, or the palm with its lines. It is always lit
// from the upper left, also when it is turned around.
import { draw, INK, mix, RAMPS, type Art, type Ramp } from '@zero1/art';
import type { Seen, Side } from './places.ts';

export const SKINS: Ramp[] = [RAMPS.skinLight, RAMPS.skinTan, RAMPS.skinDeep];
/** The colours of left and right, on the answers, on a hand that was found, and on paper. */
export const SIDE_PAINT = { left: 'coral', right: 'blue' } as const;

export interface HandLook {
  side: Side;
  seen: Seen;
  /** Degrees, clockwise. */
  turn?: number;
  skin?: number;
  /** The cuff has a neutral colour until the hand was found. */
  cuff?: 'coral' | 'blue' | 'purple';
  /** Outlines to be coloured with a pencil, and the colour of the solution. */
  paper?: string;
}

/** Fingers from the thumb side to the little finger, for a right hand seen from the back: its thumb is at the left. */
const FINGERS: [x1: number, y1: number, x2: number, y2: number, width: number][] = [
  [-36, -10, -48, -88, 33],
  [-9, -18, -12, -112, 35],
  [19, -14, 26, -98, 34],
  [44, 4, 62, -64, 29],
];
const THUMB = 'M-34 52Q-66 34 -88 -4';
const THUMB_WIDTH = 38;
const PALM = 'M-52 -22C-50 -40 -30 -42 0 -42C34 -42 56 -34 60 -8C62 20 58 50 48 72C40 90 -30 92 -40 74C-50 54 -56 14 -52 -22Z';
/** Half of the canvas. A hand fits into it, however it is turned. */
const HALF = 158;

export function handSvg({ side, seen, turn = 0, skin = 0, cuff = 'purple', paper }: HandLook): string {
  // The palm of a left hand has the outline of the back of a right one.
  const isMirrored = (side === 'left') === (seen === 'back');
  const name = ['where-hand', side, seen, turn + 360, skin, cuff, paper ? `paper${paper}` : ''].join('-').replace('#', '');
  return draw(
    name,
    (a) =>
      a.group(`translate(${HALF} ${HALF}) rotate(${turn}) translate(4 14)${isMirrored ? ' scale(-1 1)' : ''}`, () => {
        if (paper) outline(a, seen, paper);
        else paint(a, seen, SKINS[skin % SKINS.length], cuff, lightFor(turn, isMirrored));
      }),
    2 * HALF,
    2 * HALF,
  );
}

/** From where the light comes, for something that is turned and mirrored afterwards. */
function lightFor(turn: number, isMirrored: boolean): [number, number] {
  const angle = (-turn * Math.PI) / 180;
  const [x, y] = [-0.7 * Math.cos(angle) + 0.8 * Math.sin(angle), -0.7 * Math.sin(angle) - 0.8 * Math.cos(angle)];
  return [isMirrored ? -x : x, y];
}

const line = (d: string, color: string, width: number, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const finger = ([x1, y1, x2, y2]: (typeof FINGERS)[number]) => `M${x1} ${y1}L${x2} ${y2}`;
/** The whole hand in one colour, a little smaller or bigger. */
const shape = (color: string, grow: number) =>
  [...FINGERS.map((one) => line(finger(one), color, one[4] + grow)), line(THUMB, color, THUMB_WIDTH + grow), `<path d="${PALM}" fill="${color}" stroke="${color}" stroke-width="${Math.max(0, grow)}" stroke-linejoin="round"/>`].join('');

function paint(a: Art, seen: Seen, skin: Ramp, cuff: 'coral' | 'blue' | 'purple', [lx, ly]: [number, number]) {
  const isPalm = seen === 'front';
  const base = isPalm ? mix(skin.base, '#FFD3B8', 0.42) : skin.base;
  const light = isPalm ? mix(skin.light, '#FFE7D6', 0.45) : skin.light;
  const { light: shine, base: cloth, deep, shade } = RAMPS[cuff];
  const by = (step: number, inner: string) => `<g transform="translate(${(lx * step).toFixed(1)} ${(ly * step).toFixed(1)})">${inner}</g>`;
  // The sleeve goes behind the hand.
  a.raw(`<path d="M-34 78H42L48 128C48 136 -40 136 -40 128Z" fill="${deep}"/>`);
  const id = a.def((key) => `<clipPath id="${key}">${FINGERS.map((one) => capsule(one)).join('')}<path d="${THUMB_SHAPE}"/><path d="${PALM}"/></clipPath>`);
  a.raw(shape(skin.deep, 0));
  a.raw(`<g clip-path="url(#${id})">${by(5, shape(base, -1))}</g>`);
  // Light on every finger, on the side of the sun.
  a.raw(by(7, FINGERS.map((one) => line(shorter(one), light, one[4] * 0.3, ' opacity=".8"')).join('')));
  a.raw(by(8, line('M-52 39Q-72 24 -84 2', light, 11, ' opacity=".8"')));
  if (isPalm) {
    const crease = mix(skin.deep, skin.shade, 0.25);
    // The ball of the thumb, the soft tips, and the lines.
    a.raw(`<ellipse cx="-24" cy="44" rx="24" ry="31" transform="rotate(24 -24 44)" fill="${light}" opacity=".75"/>`);
    for (const [, , x, y, width] of FINGERS) a.raw(`<ellipse cx="${x}" cy="${y + 1}" rx="${width * 0.33}" ry="${width * 0.36}" fill="#FF8F8F" opacity=".3"/>`);
    a.raw(`<ellipse cx="-86" cy="0" rx="12" ry="13" fill="#FF8F8F" opacity=".3"/>`);
    a.raw(line('M50 -6Q22 -2 -14 -22', crease, 4.4, ' opacity=".75"') + line('M46 14Q14 18 -44 -8', crease, 4.4, ' opacity=".75"') + line('M-38 -2Q0 14 -6 70', crease, 4.4, ' opacity=".75"'));
    a.raw(FINGERS.map(([x1, y1, x2, y2, width]) => [0.52, 0.76].map((share) => crossing(x1, y1, x2, y2, share, width * 0.28)).map((d) => line(d, crease, 3.2, ' opacity=".55"')).join('')).join(''));
  } else {
    // Nails and knuckles are only on the back.
    for (const [x1, y1, x2, y2, width] of FINGERS) {
      const angle = (Math.atan2(x2 - x1, y1 - y2) * 180) / Math.PI;
      a.raw(`<g transform="translate(${x2} ${y2}) rotate(${angle.toFixed(1)})"><rect x="${-width * 0.29}" y="${-width * 0.4}" width="${width * 0.58}" height="${width * 0.66}" rx="${width * 0.27}" fill="#FFD9DF"/><rect x="${-width * 0.29}" y="${-width * 0.4}" width="${width * 0.58}" height="${width * 0.2}" rx="${width * 0.1}" fill="#FFFFFF" opacity=".8"/></g>`);
      a.raw(line(crossing(x1, y1, x2, y2, 0.42, width * 0.24), skin.deep, 3.4, ' opacity=".7"'));
    }
    a.raw(`<g transform="translate(-86 -1) rotate(-36)"><rect x="-10" y="-14" width="20" height="23" rx="9.5" fill="#FFD9DF"/><rect x="-10" y="-14" width="20" height="7" rx="3.5" fill="#FFFFFF" opacity=".8"/></g>`);
    for (const [x, y] of [[-34, -16], [-6, -22], [20, -17], [43, 1]]) a.raw(line(`M${x - 7} ${y}q7 -6 14 0`, skin.deep, 3.6, ' opacity=".5"'));
  }
  // The cuff, on top of the wrist.
  a.raw(`<rect x="-46" y="80" width="100" height="32" rx="16" fill="${shade}"/><rect x="-46" y="80" width="100" height="32" rx="16" fill="${deep}"/>`);
  a.raw(by(3, `<rect x="-44" y="82" width="96" height="28" rx="14" fill="${cloth}"/>`) + by(8, line('M-24 96H8', shine, 6, ' opacity=".9"')));
}

/** The outline of a finger as a filled shape, for clipping. */
function capsule([x1, y1, x2, y2, width]: (typeof FINGERS)[number]): string {
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const length = Math.hypot(x2 - x1, y2 - y1);
  return `<rect x="${-width / 2}" y="${-width / 2}" width="${length + width}" height="${width}" rx="${width / 2}" transform="translate(${x1} ${y1}) rotate(${angle.toFixed(2)})"/>`;
}
const THUMB_SHAPE = 'M-26 35.6Q-53.5 20.8 -70.8 -12.4A19 19 0 0 0 -105.2 4.4Q-79 47 -42 68.4Z';
const shorter = ([x1, y1, x2, y2]: (typeof FINGERS)[number]) => `M${x1 + (x2 - x1) * 0.45} ${y1 + (y2 - y1) * 0.45}L${x1 + (x2 - x1) * 0.8} ${y1 + (y2 - y1) * 0.8}`;
/** A short line across a finger. */
function crossing(x1: number, y1: number, x2: number, y2: number, share: number, half: number): string {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const [dx, dy] = [((y2 - y1) / length) * half, (-(x2 - x1) / length) * half];
  const [x, y] = [x1 + (x2 - x1) * share, y1 + (y2 - y1) * share];
  return `M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)}L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
}

/** Only lines, white inside, for a pencil. */
function outline(a: Art, seen: Seen, color: string) {
  a.raw(`<path d="M-38 84H46L50 126H-42Z" fill="#FFFFFF" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`);
  a.raw(shape(INK, 6) + shape(color, -3));
  if (seen === 'front') {
    a.raw(line('M50 -6Q22 -2 -14 -22', INK, 3.4) + line('M46 14Q14 18 -44 -8', INK, 3.4) + line('M-38 -2Q0 14 -6 70', INK, 3.4));
  } else {
    for (const [x1, y1, x2, y2, width] of FINGERS) {
      const angle = (Math.atan2(x2 - x1, y1 - y2) * 180) / Math.PI;
      a.raw(`<rect x="${-width * 0.27}" y="${-width * 0.32}" width="${width * 0.54}" height="${width * 0.62}" rx="${width * 0.26}" transform="translate(${x2} ${y2}) rotate(${angle.toFixed(1)})" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/>`);
    }
    a.raw(`<rect x="-10" y="-12" width="20" height="22" rx="9.5" transform="translate(-86 -1) rotate(-36)" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/>`);
  }
  a.raw(`<rect x="-46" y="82" width="100" height="28" rx="14" fill="#FFFFFF" stroke="${INK}" stroke-width="5"/>`);
}
