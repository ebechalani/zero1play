// Somebody with a left and a right side: seen from the front, and from the back without a face.
import { draw, ellipse, INK, roundRect, type Art, type Paint, type Ramp } from '@zero1/art';
import type { PersonId, Seen } from './places.ts';

export interface Pose {
  /** Which arm is up, as we see it in the picture. */
  raised?: 'left' | 'right';
  /** Colour of the hand that is up. */
  mitt?: Paint;
  /** On paper the raised hand is white with a clear edge, to be coloured with a pencil. */
  isBlank?: boolean;
}

/** Where the canvas lies, seen from the middle between the feet. */
export const PERSON_BOX = { x: -96, y: -192, width: 192, height: 206 };

const TEDDY: Ramp = { light: '#E9B27C', base: '#C98247', deep: '#A25E33', shade: '#74402A' };
const TEDDY_PALE: Ramp = { light: '#FFF3DC', base: '#FFE0B4', deep: '#EFBE85', shade: '#C98A4B' };
const HAIR: Ramp = { light: '#A8693F', base: '#7F4A33', deep: '#57312B', shade: '#3B211F' };

interface Arms {
  sleeve: Paint;
  hand: Paint;
  width: number;
  /** Where an arm begins, beside the middle and above the floor. */
  shoulder: [x: number, y: number];
}
function blank(a: Art, x: number, y: number, side: number) {
  a.dot(x - side * 14, y + 7, 10, 12, INK);
  a.dot(x, y, 20, 20, INK);
  a.dot(x - side * 14, y + 7, 7, 9, '#FFFFFF');
  a.dot(x, y, 17, 17, '#FFFFFF');
}

function arms(a: Art, { sleeve, hand, width, shoulder: [x, y] }: Arms, { raised, mitt, isBlank }: Pose) {
  for (const side of [-1, 1]) {
    const isUp = raised === (side < 0 ? 'left' : 'right');
    const [endX, endY] = isUp ? [side * 70, y - 56] : [side * (x + 20), y + 38];
    a.tube(`M${side * x} ${y}Q${side * (isUp ? x + 28 : x + 18)} ${isUp ? y - 6 : y + 8} ${endX} ${endY}`, width, sleeve, { gloss: false });
    if (isUp && isBlank) {
      blank(a, endX, endY - 8, side);
      continue;
    }
    a.ball(endX, endY + (isUp ? -8 : 5), isUp ? 17 : 13, isUp ? 17 : 13, (isUp && mitt) || hand, { shade: 0.12 });
    if (isUp) a.ball(endX - side * 13, endY - 2, 7, 9, mitt ?? hand, { rotate: side * 40, gloss: false });
  }
}

function robot(a: Art, seen: Seen, pose: Pose) {
  for (const x of [-38, 10]) a.pill(x, -16, 28, 19, 'orange');
  for (const x of [-30, 18]) a.pill(x, -34, 12, 24, 'metal', { gloss: false });
  arms(a, { sleeve: 'metal', hand: 'orange', width: 13, shoulder: [40, -84] }, pose);
  a.pill(-4, -182, 8, 26, 'metal', { gloss: false });
  a.ball(0, -181, 9, 9, 'coral');
  a.solid(roundRect(-44, -104, 88, 80, 30), 'turquoise', { shade: 0.09 });
  a.solid(roundRect(-56, -164, 112, 66, 32), 'turquoise', { shade: 0.08 });
  for (const side of [-1, 1]) a.ball(side * 58, -132, 8, 13, 'orange', { gloss: false });
  if (seen === 'front') {
    a.solid(roundRect(-43, -153, 86, 44, 21), { light: '#3B4A86', base: '#1E2A5A', deep: '#141C42', shade: '#141C42' }, { shade: 0.04 });
    for (const side of [-1, 1]) a.dot(side * 19, -134, 7, 9, '#7DE8DA');
    a.line('M-9 -121Q0 -113 9 -121', '#7DE8DA', 4);
    a.ball(0, -66, 15, 15, 'yellow');
    for (const x of [-24, 0, 24]) a.dot(x, -40, 4, 4, '#0E8F86', 0.8);
  } else {
    // The key with which one winds it up.
    a.solid(roundRect(-26, -88, 52, 48, 14), 'metal', { shade: 0.08 });
    a.ball(0, -64, 7, 7, 'orange', { gloss: false });
    a.ring(-13, -64, 12, 11, 7, 'yellow');
    a.ring(13, -64, 12, 11, 7, 'yellow');
    for (const y of [-142, -130, -118]) a.line(`M-22 ${y}H22`, '#0E8F86', 5, 0.75);
  }
  a.shine(-38, -152, 10, 4.6, -30, 0.75);
}

function child(a: Art, seen: Seen, pose: Pose) {
  for (const x of [-36, 6]) a.pill(x, -15, 30, 18, 'coral');
  for (const x of [-29, 9]) a.pill(x, -48, 20, 40, 'blue', { gloss: false });
  arms(a, { sleeve: 'yellow', hand: 'skinTan', width: 17, shoulder: [32, -84] }, pose);
  a.solid(roundRect(-37, -100, 74, 66, 24), 'yellow', { shade: 0.09 });
  if (seen === 'front') {
    a.solid('M-53 -140C-58 -186 58 -186 53 -140C56 -124 52 -108 44 -104H-44C-52 -108 -56 -124 -53 -140Z', HAIR, { shade: 0.05 });
    a.ball(-48, -128, 8, 10, 'skinTan', { gloss: false });
    a.ball(48, -128, 8, 10, 'skinTan', { gloss: false });
    a.solid(ellipse(0, -132, 46, 41), 'skinTan', { shade: 0.05 });
    a.solid('M-48 -136C-50 -178 50 -180 48 -136C40 -150 26 -154 12 -152C-8 -148 -30 -152 -48 -136Z', HAIR, { shade: 0.06 });
    a.eyes(0, -126, 40, 5.6);
    a.cheeks(0, -113, 60, 7);
    a.smile(0, -113, 18);
    // The straps of the bag that one sees from behind.
    for (const x of [-25, 25]) a.line(`M${x} -97V-46`, '#FF6B6B', 9);
    a.dot(0, -66, 9, 9, '#FF9640');
  } else {
    a.solid('M-52 -138C-58 -188 58 -188 52 -138C56 -116 46 -96 28 -92H-28C-46 -96 -56 -116 -52 -138Z', HAIR, { shade: 0.08 });
    a.line('M0 -174Q6 -150 0 -128', '#57312B', 5, 0.5);
    a.line('M-24 -166Q-30 -146 -26 -126', '#57312B', 5, 0.4);
    a.line('M24 -166Q30 -146 26 -126', '#57312B', 5, 0.4);
    a.solid(roundRect(-23, -88, 46, 48, 17), 'coral', { shade: 0.09 });
    a.solid(roundRect(-15, -63, 30, 18, 8), 'red', { shade: 0.1 });
    a.shine(-12, -78, 6, 3.4, -20, 0.7);
  }
  a.shine(-26, -164, 10, 4, -28, 0.45);
}

function bear(a: Art, seen: Seen, pose: Pose) {
  for (const x of [-42, 6]) a.pill(x, -26, 36, 30, TEDDY);
  arms(a, { sleeve: TEDDY, hand: TEDDY, width: 21, shoulder: [36, -80] }, pose);
  a.ball(0, -62, 46, 46, TEDDY, { gloss: false });
  for (const side of [-1, 1]) {
    a.ball(side * 40, -164, 18, 18, TEDDY, { gloss: false });
    if (seen === 'front') a.dot(side * 40, -162, 9.5, 9.5, '#FFC9A0');
  }
  if (seen === 'front') a.solid(ellipse(0, -56, 30, 32), TEDDY_PALE, { shade: 0.06 });
  else a.ball(0, -36, 14, 13, TEDDY_PALE);
  a.solid(ellipse(0, -132, 54, 45), TEDDY, { shade: 0.07 });
  if (seen === 'front') {
    a.solid(ellipse(0, -117, 26, 19), TEDDY_PALE, { shade: 0.06 });
    a.dot(0, -126, 8, 5.6, INK);
    a.line('M-9 -114Q0 -106 9 -114', INK, 3.6);
    a.eyes(0, -137, 50, 5.6);
    a.cheeks(0, -121, 78, 8);
  }
  // A scarf, tied at the back.
  a.solid('M-42 -98C-20 -86 20 -86 42 -98C48 -96 48 -84 42 -82C20 -72 -20 -72 -42 -82C-48 -84 -48 -96 -42 -98Z', 'purple', { shade: 0.14 });
  if (seen === 'back') {
    a.solid('M-4 -86C-22 -100 -34 -94 -30 -82C-28 -72 -14 -74 0 -84C14 -74 28 -72 30 -82C34 -94 22 -100 4 -86Z', 'purple', { shade: 0.12 });
    a.ball(0, -85, 7, 7, 'purple');
  }
  a.shine(-28, -160, 11, 5, -28, 0.6);
}

const DRAWN = { robot, child, bear };
const ready = new Map<string, string>();
export function personSvg(id: PersonId, seen: Seen, pose: Pose = {}): string {
  const key = [id, seen, pose.raised, pose.isBlank ? 'blank' : '', typeof pose.mitt === 'object' ? pose.mitt.base : pose.mitt].join('-').replace('#', '');
  let svg = ready.get(key);
  if (!svg) {
    svg = draw(`where-${key}`, (a) => a.group(`translate(${-PERSON_BOX.x} ${-PERSON_BOX.y})`, () => DRAWN[id](a, seen, pose)), PERSON_BOX.width, PERSON_BOX.height);
    ready.set(key, svg);
  }
  return svg;
}
