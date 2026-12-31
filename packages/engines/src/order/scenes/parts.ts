// What the little pictures of stories have in common: the same stage of 400 × 300, and people from the same shelf.
import { mix, RAMPS, roundRect, type Art, type Paint, type RampName } from '@zero1/art/kit.ts';
import * as scenery from '@zero1/art/scenery.ts';

export const WIDTH = 400;
export const HEIGHT = 300;

/** Draws one picture of a story. Pictures of the same story keep the same camera, so that one can turn into the next. */
export type DrawScene = (a: Art, step: number) => void;

type Point = [number, number];

const SKIES = {
  day: ['#8FD3FF', '#D9F2FF'],
  dawn: ['#FFC9A8', '#FFF1D0'],
  evening: ['#8B6FD6', '#FFB38A'],
  night: ['#1B2566', '#4B4FA8'],
  grey: ['#B9C9E8', '#E6EEFB'],
  space: ['#141C42', '#3A2F86'],
} as const;
export type Sky = keyof typeof SKIES;

export const sky = (a: Art, kind: Sky = 'day') => a.flat(`M0 0H${WIDTH}V${HEIGHT}H0Z`, a.linear([[0, SKIES[kind][0]], [0.8, SKIES[kind][1]]]));

/** A field in front of the sky. Feet stand at about 250. */
export function outdoors(a: Art, kind: Sky = 'day', paint: Paint = 'leaf', top = 205) {
  sky(a, kind);
  if (kind === 'day') {
    scenery.cloud(a, 92, 78, 0.36, { opacity: 0.9 });
    scenery.cloud(a, 330, 58, 0.28, { opacity: 0.75 });
  }
  if (kind === 'night' || kind === 'space') stars(a);
  scenery.ground(a, [[0, top + 6], [110, top - 8], [250, top + 5], [400, top - 6]], HEIGHT, kind === 'night' ? { light: '#5C7BC0', base: '#3A55A0', deep: '#2C3F86', shade: '#1E2A5A' } : paint, { rim: 8 });
}

export const stars = (a: Art) => scenery.sparkles(a, [[40, 40, 5], [104, 84, 3], [160, 32, 4], [236, 66, 3], [300, 26, 5], [356, 90, 4], [70, 130, 3], [330, 140, 3]]);

export function moon(a: Art, x: number, y: number, r = 26) {
  a.dot(x, y, r * 2.2, r * 2.2, a.radial([[0, '#FFF6C9', 0.55], [1, '#FFE08A', 0]]));
  a.ball(x, y, r, r, 'cream', { gloss: false });
  a.dot(x + r * 0.3, y - r * 0.2, r * 0.2, r * 0.18, '#F6D9AE').dot(x - r * 0.25, y + r * 0.35, r * 0.15, r * 0.13, '#F6D9AE');
}

/** A wall and a floor. */
export function room(a: Art, wall: string = '#FFE3C7', floor: Paint = 'wood', top = 222) {
  a.flat(`M0 0H${WIDTH}V${HEIGHT}H0Z`, a.linear([[0, mix(wall, '#FFFFFF', 0.35)], [0.8, wall]]));
  const wood = typeof floor === 'string' ? RAMPS[floor] : floor;
  a.flat(`M0 ${top}H${WIDTH}V${HEIGHT}H0Z`, a.linear([[0, wood.base], [1, mix(wood.base, wood.deep, 0.55)]]));
  a.flat(`M0 ${top - 6}H${WIDTH}V${top + 3}H0Z`, mix(wall, '#FFFFFF', 0.7));
}

/** A window that tells the time of day. */
export function windowOf(a: Art, x: number, y: number, kind: Sky, size = 92) {
  a.solid(roundRect(x - 8, y - 8, size + 16, size + 16, 16), 'cream', { shade: 0.05 });
  const pane = roundRect(x, y, size, size, 10);
  a.clip(pane, () => {
    a.flat(pane, a.linear([[0, SKIES[kind][0]], [1, SKIES[kind][1]]]));
    if (kind === 'night') {
      scenery.sparkles(a, [[x + 18, y + 22, 4], [x + 30, y + 66, 3], [x + 76, y + 74, 3]]);
      moon(a, x + size * 0.62, y + size * 0.4, size * 0.17);
    } else if (kind === 'dawn') scenery.sun(a, x + size * 0.5, y + size * 0.84, size * 0.24);
    else scenery.cloud(a, x + size * 0.5, y + size * 0.6, 0.34);
  });
  a.line(`M${x + size / 2} ${y}V${y + size}M${x} ${y + size / 2}H${x + size}`, '#FFF3DC', 6);
}

/** A board on two legs, or a counter when it reaches down to the edge. */
export function table(a: Art, x: number, y: number, width: number, paint: Paint = 'wood') {
  a.pill(x + 16, y + 6, 15, HEIGHT - y, paint, { gloss: false }).pill(x + width - 31, y + 6, 15, HEIGHT - y, paint, { gloss: false });
  a.pill(x, y, width, 20, paint, { r: 10 });
}

export const heart = (x: number, y: number, s: number) => `M${x} ${y + s}C${x - s * 1.7} ${y - s * 0.1} ${x - s * 0.9} ${y - s * 1.2} ${x} ${y - s * 0.4}C${x + s * 0.9} ${y - s * 1.2} ${x + s * 1.7} ${y - s * 0.1} ${x} ${y + s}Z`;

export type Hair = 'short' | 'long' | 'bun' | 'curly' | 'none';

export interface Person {
  skin?: 'skinLight' | 'skinTan' | 'skinDeep';
  hair?: RampName;
  cut?: Hair;
  top?: Paint;
  legs?: Paint;
  shoes?: Paint;
  /** Where the hands are, seen from the feet. Hanging down when nothing is said. */
  left?: Point;
  right?: Point;
  closed?: boolean;
  flip?: boolean;
  /** Behind a table nobody has legs. */
  sits?: boolean;
  open?: boolean;
  /** Drawn on the body, before the arms. */
  dress?: (a: Art) => void;
  /** Drawn in the hands, in front of everything. */
  holds?: (a: Art) => void;
  /** A hat, a scarf. */
  wears?: (a: Art) => void;
}

/** Somebody of about 160 from the soles to the hair, with the feet on (x, y). */
export function person(a: Art, x: number, y: number, s = 1, o: Person = {}) {
  const { skin = 'skinLight', hair = 'bark', cut = 'short', top = 'coral', legs = 'blue', shoes = 'ink', left = [-40, -46], right = [40, -46] } = o;
  a.group(`translate(${x} ${y}) scale(${o.flip ? -s : s} ${s})`, () => {
    if (cut === 'long') a.solid(roundRect(-40, -156, 80, 84, 36), hair, { shade: 0.05 });
    if (cut === 'bun') a.ball(0, -164, 17, 16, hair, { gloss: false });
    if (cut === 'curly') for (const [cx, cy] of [[-30, -128], [30, -128], [-22, -148], [22, -148], [0, -156]]) a.ball(cx, cy, 17, 17, hair, { gloss: false });
    if (!o.sits) {
      a.pill(-19, -44, 17, 42, legs, { gloss: false }).pill(2, -44, 17, 42, legs, { gloss: false });
      a.ball(-13, -4, 13, 8, shoes, { gloss: false }).ball(13, -4, 13, 8, shoes, { gloss: false });
    }
    a.solid(roundRect(-26, -96, 52, 62, 22), top);
    o.dress?.(a);
    for (const [side, hand] of [[-1, left], [1, right]] as const) {
      const shoulder = [side * 21, -80];
      const elbow = [(shoulder[0] + hand[0]) / 2 + side * 7, (shoulder[1] + hand[1]) / 2 + 5];
      a.tube(`M${shoulder[0]} ${shoulder[1]}Q${elbow[0]} ${elbow[1]} ${hand[0]} ${hand[1]}`, 15, top, { gloss: false });
      a.ball(hand[0], hand[1], 9, 9, skin, { gloss: false });
    }
    a.ball(0, -122, 34, 32, skin, { gloss: false });
    if (cut !== 'none') a.solid('M-35 -120C-40 -166 40 -166 35 -120C26 -138 14 -143 -4 -141C-18 -140 -29 -134 -35 -120Z', hair, { shade: 0.05 });
    a.eyes(0, -118, 27, 4.4, { closed: o.closed }).cheeks(0, -108, 44, 7).smile(0, -106, 14, { open: o.open });
    o.wears?.(a);
    o.holds?.(a);
  });
}

/** Leaves of a stem: `side` -1 to the left, 1 to the right. */
export function leaf(a: Art, x: number, y: number, size: number, side: number, paint: Paint = 'leaf') {
  a.group(`translate(${x} ${y}) rotate(${side * -24}) scale(${side} 1)`, () => {
    a.solid(`M0 0C${size * 0.2} ${-size * 0.6} ${size * 0.8} ${-size * 0.55} ${size} 0C${size * 0.75} ${size * 0.4} ${size * 0.25} ${size * 0.4} 0 0Z`, paint, { shade: 0.1 });
    a.line(`M${size * 0.12} 0H${size * 0.8}`, '#1C7C61', Math.max(1.5, size * 0.05), 0.4);
  });
}

/** A puff of smoke, steam or dust. */
export const puff = (a: Art, x: number, y: number, r: number, opacity = 0.8) => a.group('', () => a.ball(x, y, r, r * 0.9, 'snow', { gloss: false }), opacity);

/** Whatever is drawn here has round holes in it: a leaf with bites, a half eaten apple. */
export function bitten(a: Art, bites: readonly (readonly number[])[], content: () => void) {
  const id = a.def((key) => `<mask id="${key}"><path d="M0 0H${WIDTH}V${HEIGHT}H0Z" fill="#fff"/>${bites.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</mask>`);
  a.raw(`<g mask="url(#${id})">`);
  content();
  a.raw('</g>');
}
