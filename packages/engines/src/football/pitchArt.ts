// The pitch, drawn for one shape and one angle: a tub of grass with thick boards of vinyl, and the goal.
// 100 units of a drawing are one unit of the pitch. (0, 0) is the left end of the goal line.
import { draw, mix, roundRect, type Art, type Ramp } from '@zero1/art';
import { BALL, NET, SHAPES } from './pitch.ts';
import { ABOVE, RIM, WALL, type Place } from './place.ts';

const U = 100;
const GRASS: Ramp = { light: '#A9E573', base: '#74CC4C', deep: '#3DA653', shade: '#1B7256' };
const RIBBON: Ramp = { light: '#8FB4FF', base: '#3B74F0', deep: '#1F4EC4', shade: '#1E2F86' };
const LINE = '#FFFFFF';
/** The front of the crossbar is so high above the grass, and the back of the net a little lower. */
export const BAR = 1.72;
export const NET_BACK = 1.02;

/** Drawings of a pitch begin here, seen from the left end of the goal line. */
export const FRAME = { left: RIM, top: ABOVE };
export const frameOf = ({ shape, tilt }: Pick<Place, 'shape' | 'tilt'>) => {
  const { width, depth } = SHAPES[shape];
  return { width: width + 2 * RIM, height: ABOVE + (depth + RIM) * tilt + 0.2 };
};

/** A box on the grass with round corners, as it looks from above at an angle. */
function plot(x: number, y: number, width: number, depth: number, r: number, tilt: number, up = 0): string {
  const [w, h, ry] = [width * U, depth * tilt * U, r * tilt * U];
  const rx = r * U;
  const arc = (dx: number, dy: number) => `a${rx} ${ry} 0 0 1 ${dx} ${dy}`;
  return `M${x * U + rx} ${(y * tilt - up) * U}h${w - 2 * rx}${arc(rx, ry)}v${h - 2 * ry}${arc(-rx, ry)}h${2 * rx - w}${arc(-rx, -ry)}v${2 * ry - h}${arc(rx, -ry)}Z`;
}

/** Mown stripes and the white lines. */
function grass(a: Art, width: number, depth: number, goal: number, tilt: number) {
  const floor = plot(0, 0, width, depth, BALL, tilt);
  a.clip(floor, () => {
    a.raw(`<rect x="0" y="0" width="${width * U}" height="${depth * tilt * U}" fill="${a.linear([[0, '#8BD85E'], [1, GRASS.base]], 80)}"/>`);
    const bands = 8;
    for (let i = 0; i < bands; i += 2) a.flat(`M0 ${(i / bands) * depth * tilt * U}h${width * U}v${(depth * tilt * U) / bands}h${-width * U}Z`, '#5DBB45', 0.5);
    // Clover: little Zeros that keep the green from looking like paper.
    for (let i = 0; i < width * depth * 0.8; i++) {
      const [x, y] = [((i * 0.618) % 1) * width, ((i * 0.7549) % 1) * depth];
      a.dot(x * U, y * tilt * U, 5, 5 * tilt, i % 3 ? '#4CAB45' : '#C4F08A', 0.5);
    }
    const middle = width / 2;
    const box = goal / 2 + 0.75;
    const lines = [
      `M${(middle - box) * U} 0V${1.95 * tilt * U}H${(middle + box) * U}V0`,
      `M${(middle - 1.1) * U} ${1.95 * tilt * U}A${1.3 * U} ${1.3 * tilt * U} 0 0 0 ${(middle + 1.1) * U} ${1.95 * tilt * U}`,
      `M${(middle - 1.7) * U} ${depth * tilt * U}A${1.7 * U} ${1.7 * tilt * U} 0 0 1 ${(middle + 1.7) * U} ${depth * tilt * U}`,
      `M0 ${0.8 * tilt * U}A${0.8 * U} ${0.8 * tilt * U} 0 0 0 ${0.8 * U} 0M${(width - 0.8) * U} 0A${0.8 * U} ${0.8 * tilt * U} 0 0 0 ${width * U} ${0.8 * tilt * U}`,
    ];
    for (const line of lines) a.line(line, LINE, 8, 0.88);
    a.line(`M${(middle - goal / 2) * U} 4H${(middle + goal / 2) * U}`, LINE, 9, 0.95);
    // The boards throw a soft shadow, because the sun stands on the upper left.
    a.raw(`<rect x="0" y="0" width="${width * U}" height="${0.55 * U}" fill="${a.linear([[0, '#12694C', 0.42], [1, '#12694C', 0]])}"/>`);
    a.raw(`<rect x="0" y="0" width="${0.4 * U}" height="${depth * tilt * U}" fill="${a.linear([[0, '#12694C', 0.36], [1, '#12694C', 0]], 0)}"/>`);
  });
}

/** The boards, one thick ribbon all around. Its front is seen at the lower end. */
function boards(a: Art, width: number, depth: number, tilt: number) {
  const outer = (up: number) => plot(-RIM, -RIM, width + 2 * RIM, depth + 2 * RIM, BALL + RIM, tilt, up);
  const inner = plot(0, 0, width, depth, BALL, tilt, WALL);
  a.raw(`<path fill-rule="evenodd" fill="${a.linear([[0, RIBBON.light], [0.3, RIBBON.base], [1, RIBBON.base]], 60)}" d="${outer(WALL)}${inner}"/>`);
  // One line of light on the outer edge, one of shade on the inner one.
  const middle = plot(-RIM * 0.62, -RIM * 0.62, width + RIM * 1.24, depth + RIM * 1.24, BALL + RIM * 0.62, tilt, WALL);
  a.line(middle, '#DCE8FF', 7, 0.55);
  a.line(plot(-0.05, -0.05, width + 0.1, depth + 0.1, BALL + 0.05, tilt, WALL), RIBBON.shade, 5, 0.3);
}

/** The side of the boards that faces us, with Zeros and Ones on it. */
function face(a: Art, x: number, y: number, width: number, height: number, ramp: Ramp, every: number) {
  a.raw(`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${a.linear([[0, ramp.base], [1, ramp.deep]])}"/>`);
  const count = Math.floor(width / every);
  for (let i = 0; i < count; i++) {
    const at = x + (width - (count - 1) * every) / 2 + i * every;
    const r = height * 0.2;
    if (i % 2) a.line(`M${at} ${y + height * 0.5 - r}v${2 * r}`, '#FFFFFF', height * 0.13, 0.5);
    else a.line(`M${at - r * 0.8} ${y + height * 0.5}a${r * 0.8} ${r} 0 1 0 ${r * 1.6} 0a${r * 0.8} ${r} 0 1 0 ${-r * 1.6} 0`, '#FFFFFF', height * 0.12, 0.5);
  }
}

const canvas = (name: string, place: Place, content: (a: Art, width: number, depth: number) => void) => {
  const { width, height } = frameOf(place);
  const shape = SHAPES[place.shape];
  return draw(name, (a) => a.group(`translate(${FRAME.left * U} ${FRAME.top * U})`, () => content(a, shape.width, shape.depth)), width * U, height * U);
};

/** Everything that lies below the toys. */
export const trayArt = (place: Place, goal: number) =>
  canvas('football-tray', place, (a, width, depth) => {
    const { tilt } = place;
    const foot = (depth + RIM) * tilt;
    a.dot((width / 2) * U, (foot + 0.02) * U, (width / 2 + RIM * 0.86) * U, 0.17 * U, '#1E2A5A', 0.2);
    a.flat(plot(-RIM, -RIM, width + 2 * RIM, depth + 2 * RIM, BALL + RIM, tilt), RIBBON.deep);
    grass(a, width, depth, goal, tilt);
    a.clip(plot(0, -1, width, depth, 0.01, tilt), () => face(a, 0, -WALL * U, width * U, WALL * U + 1, { ...RIBBON, base: RIBBON.deep, deep: mix(RIBBON.deep, RIBBON.shade, 0.6) }, 62));
    boards(a, width, depth, tilt);
    // The gap of the goal: grass goes on behind the line.
    const [left, right] = [(width - goal) / 2, (width + goal) / 2];
    a.raw(`<path d="M${left * U} 2V${-NET * tilt * U}H${right * U}V2Z" fill="${a.linear([[0, '#3E9A4A'], [1, '#6DC64B']])}"/>`);
    a.raw(`<path d="M${left * U} 2V${-NET * tilt * U}h${0.34 * U}L${(left + 0.14) * U} 2Z" fill="#12694C" opacity=".3"/>`);
  });

/** The board in front, which hides a ball that lies right behind it. */
export const frontArt = (place: Place) =>
  canvas('football-front', place, (a, width, depth) => {
    const { tilt } = place;
    const top = depth * tilt - WALL - BALL * tilt;
    a.clip(`M${-RIM * U} ${top * U}H${(width + RIM) * U}V${(depth + RIM + 1) * tilt * U}H${-RIM * U}Z`, () => {
      a.clip(`M${-RIM * U} ${(depth * tilt - WALL) * U}h${(width + 2 * RIM) * U}v${2 * U}h${-(width + 2 * RIM) * U}Z`, () => a.flat(plot(-RIM, -RIM, width + 2 * RIM, depth + 2 * RIM, BALL + RIM, tilt), RIBBON.deep));
      const corner = (BALL + RIM) * U;
      face(a, corner - RIM * U, ((depth + RIM) * tilt - WALL) * U, (width + 2 * RIM) * U - 2 * corner, WALL * U, { ...RIBBON, base: RIBBON.deep, deep: RIBBON.deep }, 90);
      boards(a, width, depth, tilt);
    });
  });

/** The posts and the bar. They stand in front of the net and of a ball that is in. */
export const goalArt = (goal: number) =>
  draw('football-goal', (a) => {
    const [left, right, foot, bar] = [30, goal * U + 30, BAR * U + 30, 30];
    for (const x of [left, right]) a.dot(x + 6, foot + 2, 24, 10, '#12694C', 0.35);
    a.tube(`M${left} ${foot}V${bar + 30}Q${left} ${bar} ${left + 30} ${bar}H${right - 30}Q${right} ${bar} ${right} ${bar + 30}V${foot}`, 25, 'snow');
    for (const x of [left, right]) a.pill(x - 18, foot - 16, 36, 26, 'coral', { gloss: false });
  }, goal * U + 60, BAR * U + 60);

export const goalBox = (goal: number) => ({ width: goal + 0.6, height: BAR + 0.6, foot: BAR + 0.3 });

/** A plate for counting goals or saves. */
export const PLATE = draw('football-plate', (a) => a.solid(roundRect(4, 4, 192, 132, 40), 'snow', { shade: 0.08 }), 200, 140);
