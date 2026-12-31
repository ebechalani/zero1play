// The vehicles, seen from above. Each is drawn once for every direction in which it can look, because the light
// always comes from the upper left. `along` runs from the tail to the nose, `side` from one flank to the other.
import { draw, ellipse, polygon, roundRect, type Art, type Paint, type Ramp } from '@zero1/art';

export type Heading = 'right' | 'left' | 'up' | 'down';
/** One place of the car park is so large in the drawings, and so much room for shadows is around each. */
const PLACE = 100;
export const MARGIN = 0.1;

const GLASS: Ramp = { light: '#7C93E0', base: '#33417F', deep: '#1E2A5A', shade: '#141C42' };
const CHROME: Ramp = { light: '#FFFFFF', base: '#DCE4FA', deep: '#A9B7E2', shade: '#7D8CC4' };
const LAMP: Ramp = { light: '#FFFFFF', base: '#FFF1B0', deep: '#FFC94A', shade: '#E08A1E' };

/** Places the parts of a vehicle whichever way it looks. */
class Chassis {
  readonly art: Art;
  private readonly heading: Heading;
  private readonly size: number;
  constructor(art: Art, heading: Heading, size: number) {
    this.art = art;
    this.heading = heading;
    this.size = size;
  }
  at(along: number, side: number): [number, number] {
    const edge = PLACE * MARGIN;
    const far = this.size - along;
    const [x, y] = { right: [along, side], left: [far, side], down: [side, along], up: [side, far] }[this.heading];
    return [x + edge, y + edge];
  }
  box(from: number, to: number, left: number, right: number, round: number): string {
    const [[x1, y1], [x2, y2]] = [this.at(from, left), this.at(to, right)];
    return roundRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1), round);
  }
  oval(along: number, side: number, length: number, width: number): string {
    const [x, y] = this.at(along, side);
    return this.isLying ? ellipse(x, y, length, width) : ellipse(x, y, width, length);
  }
  shape(corners: [number, number][], round: number): string {
    return polygon(corners.map(([along, side]) => this.at(along, side)), round);
  }
  line(from: [number, number], to: [number, number]): string {
    return `M${this.at(...from).join(' ')}L${this.at(...to).join(' ')}`;
  }
  get isLying() {
    return this.heading === 'right' || this.heading === 'left';
  }

  wheels(...places: number[]) {
    for (const along of places) for (const side of [9, 91]) this.art.flat(this.box(along - 17, along + 17, side - 8, side + 8, 8), '#1E2A5A');
  }
  /** The whole body: its shadow on the ground, the side that is seen below it, and its top. */
  body(d: string, paint: Ramp, inside?: (art: Art) => void) {
    this.art.raw(`<path d="${d}" fill="${paint.shade}" transform="translate(0 6)"/>`);
    this.art.solid(d, paint, { shade: 0.09, inside });
  }
  ground(d: string) {
    this.art.raw(`<g transform="translate(6 12)" opacity="0.3"><path d="${d}" fill="#1B1F5E"/></g>`);
  }
  lamps(nose: number, tail = 11, inset = 27) {
    for (const side of [inset, 100 - inset]) {
      this.art.solid(this.oval(nose, side, 7, 11), LAMP, { shade: 0.1 });
      this.art.flat(this.oval(tail, side, 4.5, 9), '#FF5D5D');
      this.art.flat(this.oval(tail - 1, side, 2, 5), '#FFC2B4', 0.8);
    }
  }
  /** Glass all around, and the roof on top of it. The windscreen is on the side of the nose. */
  cabin(from: number, to: number, roofFrom: number, roofTo: number, paint: Paint) {
    const { art } = this;
    art.solid(this.box(from, to, 17, 83, 22), GLASS, {
      shade: 0.05,
      inside: () => {
        art.line(this.line([to - 7, 30], [to - 7, 46]), '#FFFFFF', 4.5, 0.55);
        art.line(this.line([to - 7, 55], [to - 7, 59]), '#FFFFFF', 4.5, 0.4);
      },
    });
    const roof = this.box(roofFrom, roofTo, 21, 79, 18);
    art.raw(`<path d="${roof}" fill="#141C42" opacity="0.35" transform="translate(3 5)"/>`);
    art.solid(roof, paint, { shade: 0.08 });
    this.gleam(roofFrom, roofTo, 21);
  }
  /** One highlight, always in the upper left corner of what it lies on. */
  gleam(from: number, to: number, inset: number) {
    const [[x1, y1], [x2, y2]] = [this.at(from, inset), this.at(to, 100 - inset)];
    const [x, y] = [Math.min(x1, x2), Math.min(y1, y2)];
    if (this.isLying) this.art.shine(x + 21, y + 9, 11, 3.4, 0, 0.75);
    else this.art.shine(x + 9, y + 21, 3.4, 11, 0, 0.75);
  }
}

const hull = (c: Chassis, length: number, paint: Ramp, round = 30, inside?: (art: Art) => void) => {
  const d = c.box(5, length - 5, 9, 91, round);
  c.ground(d);
  c.wheels(46, length - 46);
  c.body(d, paint, inside);
};

const taxi = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  hull(c, 200, paint, 32, () => {
    // The chequered band of a taxi runs along both flanks.
    for (const side of [13, 80]) {
      art.flat(c.box(30, 168, side, side + 8, 0), '#FFF6E0');
      for (let i = 0; i < 17; i++) art.flat(c.box(30 + i * 8, 38 + i * 8, side + (i % 2) * 4, side + 4 + (i % 2) * 4, 0), '#1E2A5A');
    }
  });
  c.lamps(188);
  art.solid(c.box(30, 160, 24, 76, 22), GLASS, { shade: 0.05 });
  // Two eyes on the windscreen look forward to the gate.
  for (const side of [37, 63]) {
    art.dot(...c.at(143, side), 12.5, 12, '#FFFFFF');
    art.dot(...c.at(147, side), 7, 8, '#1E2A5A');
    const [x, y] = c.at(145, side - 3.5);
    art.dot(x, y, 2.6, 3, '#FFFFFF');
  }
  // Zero and One sit under a roof of yellow vinyl with two round windows.
  const roof = c.box(33, 126, 22, 78, 24);
  art.raw(`<path d="${roof}" fill="#141C42" opacity="0.35" transform="translate(3 5)"/>`);
  art.solid(roof, 'yellow', { shade: 0.08 });
  const [zeroX, y] = c.at(61, 50);
  art.dot(zeroX, y + 1, 19, 21, '#C9620F', 0.45);
  art.ring(zeroX, y, 17.5, 19.5, 7, { light: '#8FE6E0', base: '#2563EB', deep: '#1B46B8', shade: '#1E2F86' });
  art.dot(zeroX, y, 11, 13, '#18204C');
  art.dot(zeroX - 4, y - 2, 2.4, 3.2, '#BDF7F0');
  art.dot(zeroX + 4, y - 2, 2.4, 3.2, '#BDF7F0');
  art.line(`M${zeroX - 3.4} ${y + 4}q3.4 3.4 6.8 0`, '#BDF7F0', 2);
  const [oneX] = c.at(100, 50);
  art.dot(oneX, y + 1, 13, 22, '#C9620F', 0.45);
  art.solid(`M${oneX - 11} ${y - 8}L${oneX - 15} ${y - 10}Q${oneX - 17} ${y - 14} ${oneX - 12} ${y - 16}L${oneX} ${y - 21}Q${oneX + 11} ${y - 21} ${oneX + 11} ${y - 10}V${y + 12}Q${oneX + 11} ${y + 21} ${oneX} ${y + 21}Q${oneX - 11} ${y + 21} ${oneX - 11} ${y + 12}Z`, 'cream', { shade: 0.08 });
  art.flat(roundRect(oneX - 7.5, y - 13, 15, 23, 7.5), '#18204C');
  art.dot(oneX - 3, y - 4, 1.9, 2.8, '#FFE98A');
  art.dot(oneX + 3, y - 4, 1.9, 2.8, '#FFE98A');
  art.line(`M${oneX - 2.6} ${y + 2}q2.6 2.8 5.2 0`, '#FFE98A', 1.8);
};

const smallCar = (c: Chassis, paint: Ramp) => {
  hull(c, 200, paint);
  c.lamps(187);
  c.art.line(c.line([166, 34], [174, 34]), paint.deep, 3.5, 0.6);
  c.art.line(c.line([166, 66], [174, 66]), paint.deep, 3.5, 0.6);
  c.cabin(38, 154, 50, 124, paint);
  // Two stripes over the whole car.
  for (const side of [42, 58]) {
    c.art.flat(c.box(158, 180, side - 4, side + 4, 3), '#FFFFFF', 0.92);
    c.art.flat(c.box(56, 118, side - 4, side + 4, 3), '#FFFFFF', 0.92);
    c.art.flat(c.box(14, 32, side - 4, side + 4, 3), '#FFFFFF', 0.92);
  }
};

/** Round like a beetle, with spots. */
const beetle = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  const d = c.box(8, 192, 8, 92, 42);
  c.ground(d);
  c.wheels(46, 154);
  c.body(d, paint);
  c.lamps(180, 17, 31);
  art.solid(c.box(118, 158, 20, 80, 20), GLASS, { shade: 0.05, inside: () => art.line(c.line([150, 32], [150, 48]), '#FFFFFF', 4.5, 0.55) });
  const back = c.box(24, 136, 17, 83, 33);
  art.raw(`<path d="${back}" fill="#141C42" opacity="0.28" transform="translate(3 5)"/>`);
  art.solid(back, paint, {
    shade: 0.08,
    inside: () => {
      art.line(c.line([24, 50], [136, 50]), paint.shade, 4, 0.55);
      for (const [along, side, r] of [[52, 34, 9], [52, 66, 9], [84, 30, 10], [84, 70, 10], [114, 37, 7], [114, 63, 7]]) art.dot(...c.at(along, side), r, r, '#1E2A5A', 0.88);
    },
  });
  c.gleam(24, 136, 17);
};

/** Without a roof: two seats, a steering wheel and a beach ball. */
const cabrio = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  hull(c, 200, paint, 34);
  c.lamps(187);
  art.flat(c.box(40, 138, 18, 82, 20), paint.shade);
  art.flat(c.box(43, 136, 21, 81, 18), '#5A2F3E');
  for (const side of [35, 65]) {
    art.solid(c.box(74, 108, side - 13, side + 13, 9), 'cream', { shade: 0.1 });
    art.solid(c.box(66, 82, side - 13, side + 13, 8), 'sand', { shade: 0.12 });
  }
  const [x, y] = c.at(54, 50);
  art.solid(ellipse(x, y, 13, 13), 'snow', {
    shade: 0.12,
    inside: () => {
      art.flat(`M${x} ${y}L${x - 16} ${y - 7}L${x - 5} ${y - 16}Z`, '#FF6B6B');
      art.flat(`M${x} ${y}L${x + 5} ${y - 16}L${x + 16} ${y - 5}Z`, '#FBBF24');
      art.flat(`M${x} ${y}L${x + 14} ${y + 9}L${x + 1} ${y + 16}Z`, '#14B8A6');
      art.flat(`M${x} ${y}L${x - 9} ${y + 14}L${x - 16} ${y + 4}Z`, '#2563EB');
    },
  });
  art.shine(x - 4, y - 6, 3.4, 2, -30, 0.9);
  art.solid(c.box(124, 146, 15, 85, 10), GLASS, { shade: 0.06, inside: () => art.line(c.line([139, 28], [139, 48]), '#FFFFFF', 4.5, 0.6) });
  const [wheelX, wheelY] = c.at(116, 35);
  art.line(ellipse(wheelX, wheelY, 7.5, 7.5), '#1E2A5A', 4);
};

/** Pumpkins on the open bed. */
const pickup = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  hull(c, 200, paint, 24);
  c.lamps(188);
  art.flat(c.box(14, 92, 17, 83, 11), paint.shade);
  art.flat(c.box(18, 90, 22, 82, 9), '#6B4A3A');
  for (const [along, side, r] of [[37, 38, 16], [70, 36, 14], [36, 68, 14], [68, 66, 17]]) {
    const [x, y] = c.at(along, side);
    art.ball(x, y, r, r * 0.94, 'orange', { gloss: false, inside: () => {
      art.line(`M${x} ${y - r}V${y + r}`, '#B0441A', 2.4, 0.5);
      art.line(`M${x - r * 0.5} ${y - r}q${-r * 0.3} ${r} 0 ${r * 2}`, '#B0441A', 2.4, 0.4);
      art.line(`M${x + r * 0.5} ${y - r}q${r * 0.3} ${r} 0 ${r * 2}`, '#B0441A', 2.4, 0.4);
    } });
    art.shine(x - r * 0.42, y - r * 0.5, 3.6, 2.2, -30, 0.75);
    art.dot(x, y - 1, 3.6, 3.2, '#2E9E5B');
  }
  c.cabin(98, 166, 104, 144, paint);
};

/** Two suitcases on the roof rack. */
const van = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  hull(c, 200, paint, 22);
  c.lamps(189, 10, 25);
  art.solid(c.box(148, 182, 16, 84, 14), GLASS, { shade: 0.05, inside: () => art.line(c.line([174, 28], [174, 46]), '#FFFFFF', 4.5, 0.55) });
  const roof = c.box(16, 156, 16, 84, 15);
  art.raw(`<path d="${roof}" fill="#141C42" opacity="0.28" transform="translate(3 4)"/>`);
  art.solid(roof, 'cream', { shade: 0.06 });
  for (const side of [24, 76]) art.line(c.line([28, side], [144, side]), CHROME.shade, 5);
  for (const along of [34, 86, 138]) art.line(c.line([along, 24], [along, 76]), CHROME.shade, 5);
  const bag = (from: number, to: number, left: number, right: number, color: Paint, strap: string) => {
    const d = c.box(from, to, left, right, 8);
    art.raw(`<path d="${d}" fill="#141C42" opacity="0.3" transform="translate(4 6)"/>`);
    art.solid(d, color, { shade: 0.12, inside: () => {
      for (const share of [0.28, 0.72]) art.line(c.line([from + (to - from) * share, left], [from + (to - from) * share, right]), strap, 5);
    } });
  };
  bag(40, 90, 30, 72, 'bark', '#FFE08A');
  bag(98, 134, 30, 64, 'coral', '#FFF3DC');
  c.gleam(16, 156, 16);
};

/** An ice cream cone as large as the roof. */
const iceCream = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  hull(c, 200, paint, 24);
  c.lamps(189, 10, 25);
  art.solid(c.box(146, 180, 16, 84, 15), GLASS, { shade: 0.05, inside: () => art.line(c.line([172, 28], [172, 46]), '#FFFFFF', 4.5, 0.55) });
  const roof = c.box(14, 154, 14, 86, 14);
  art.raw(`<path d="${roof}" fill="#141C42" opacity="0.28" transform="translate(3 4)"/>`);
  // A striped awning, and a cream coloured roof in its middle.
  art.solid(roof, 'snow', { shade: 0.05, inside: () => {
    for (let i = 0; i < 5; i++) art.flat(c.box(14 + i * 28, 28 + i * 28, 10, 90, 0), '#FF6FA5');
  } });
  art.solid(c.box(20, 148, 27, 73, 14), 'cream', { shade: 0.08 });
  const cone = c.shape([[28, 50], [88, 32], [88, 68]], 0.12);
  art.raw(`<path d="${cone}" fill="#141C42" opacity="0.25" transform="translate(4 6)"/>`);
  art.solid(cone, { light: '#FFD79A', base: '#EDA84F', deep: '#C9772B', shade: '#9A5420' }, { shade: 0.1, inside: () => {
    for (const along of [44, 58, 72, 86]) {
      art.line(c.line([along - 18, 26], [along + 14, 74]), '#B8651F', 2.6, 0.6);
      art.line(c.line([along - 18, 74], [along + 14, 26]), '#B8651F', 2.6, 0.6);
    }
  } });
  art.ball(...c.at(98, 38), 17, 17, 'turquoise', { gloss: false });
  art.ball(...c.at(98, 62), 17, 17, 'pink', { gloss: false });
  art.ball(...c.at(116, 50), 18, 18, 'cream');
  art.ball(...c.at(133, 50), 7, 7, 'red');
};

const bus = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  hull(c, 300, paint, 22);
  c.lamps(289, 10, 25);
  for (const side of [15, 85]) for (let i = 0; i < 5; i++) art.flat(c.box(24 + i * 46, 62 + i * 46, side - 4, side + 4, 4), '#33417F');
  art.solid(c.box(254, 283, 16, 84, 13), GLASS, { shade: 0.05, inside: () => art.line(c.line([276, 28], [276, 46]), '#FFFFFF', 4.5, 0.55) });
  const roof = c.box(16, 262, 21, 79, 16);
  art.raw(`<path d="${roof}" fill="#141C42" opacity="0.28" transform="translate(3 4)"/>`);
  art.solid(roof, paint, { shade: 0.06 });
  art.flat(c.box(30, 248, 46, 54, 4), '#FFFFFF', 0.85);
  // Round windows in the roof: one Zero after the other.
  for (const along of [58, 139, 220]) {
    const [x, y] = c.at(along, 50);
    art.ring(x, y, 21, 21, 8, 'snow');
    art.dot(x, y, 13.5, 13.5, '#8FD3FF');
    art.shine(x - 4.5, y - 5, 5, 2.6, -35, 0.9);
  }
  c.gleam(16, 262, 21);
};

const fireEngine = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  hull(c, 300, paint, 20, () => {
    for (const side of [9, 84]) art.flat(c.box(16, 224, side, side + 7, 0), '#FFFFFF', 0.95);
  });
  c.lamps(290, 9, 25);
  // The reel of the hose at the back, the cab in front.
  const [x, y] = c.at(34, 50);
  art.ring(x, y, 23, 23, 9, 'yellow');
  art.ring(x, y, 13, 13, 6, 'orange');
  c.cabin(230, 283, 226, 262, paint);
  for (const side of [32, 68]) {
    const [lampX, lampY] = c.at(236, side);
    art.dot(lampX + 1.5, lampY + 3, 9, 9, '#141C42', 0.35);
    art.ball(lampX, lampY, 9, 9, { light: '#C9F1FF', base: '#3AA0FF', deep: '#1B62DB', shade: '#1B46B8' });
  }
  // The ladder lies on the roof and looks out over the cab.
  for (const [color, dx, dy, width, opacity] of [['#141C42', 4, 7, 7, 0.3], [CHROME.shade, 0, 1.5, 8, 1], ['#FFFFFF', 0, 0, 5.5, 1]] as const) {
    const rails = [34, 66].map((side) => c.line([66, side], [222, side]));
    const rungs = Array.from({ length: 7 }, (_, i) => c.line([76 + i * 23, 34], [76 + i * 23, 66]));
    art.raw(`<g transform="translate(${dx} ${dy})" opacity="${opacity}"><path d="${[...rails, ...rungs].join('')}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none"/></g>`);
  }
};

/** What all lorries have in common: a cab in front and an open or closed load behind it. */
const lorryBase = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  const [cab, frame] = [c.box(216, 295, 9, 91, 22), c.box(6, 224, 14, 86, 12)];
  c.ground(frame);
  c.ground(cab);
  c.wheels(34, 74, 256);
  art.flat(c.box(190, 230, 34, 66, 6), '#1E2A5A');
  c.body(cab, paint);
  c.lamps(288, 9, 25);
  c.cabin(228, 282, 222, 260, paint);
};

/** An open box full of balls. */
const ballLorry = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  lorryBase(c, paint);
  const box = c.box(6, 206, 9, 91, 13);
  c.body(box, { light: '#FFE9C2', base: '#F2C078', deep: '#C98A4B', shade: '#8E5A34' });
  art.flat(c.box(15, 197, 18, 82, 9), '#7F4A33');
  const colors = ['coral', 'yellow', 'turquoise', 'purple', 'leaf', 'sky', 'pink'] as const;
  art.clip(c.box(15, 197, 18, 82, 9), () => {
    for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) {
      const [x, y] = c.at(33 + i * 29.5 + (k ? 6 : -5), k ? 65 : 34);
      art.dot(x + 2, y + 4, 17, 17, '#3A1E1E', 0.4);
      art.ball(x, y, 17, 17, colors[(i * 3 + k * 2) % 7]);
    }
  });
};

const timberLorry = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  lorryBase(c, paint);
  c.body(c.box(6, 206, 12, 88, 9), { light: '#8FA0DC', base: '#5B6BB0', deep: '#3E4C8C', shade: '#2A3568' });
  for (const side of [28, 72, 50]) {
    const log = c.box(10, 202, side - 14, side + 14, 13);
    art.raw(`<path d="${log}" fill="#2A1A3A" opacity="0.35" transform="translate(3 6)"/>`);
    art.solid(log, 'bark', { shade: 0.12, inside: () => {
      art.line(c.line([30, side - 4], [104, side - 4]), '#7F4A33', 3, 0.55);
      art.line(c.line([88, side + 5], [180, side + 5]), '#7F4A33', 3, 0.55);
      art.line(c.line([140, side - 6], [186, side - 6]), '#D9A06E', 3, 0.7);
    } });
    art.solid(c.oval(17, side, 7, 11), 'wood', { shade: 0.1 });
    art.line(c.oval(17, side, 3, 5), '#C98A4B', 2.4);
  }
  for (const along of [62, 152]) {
    art.line(c.line([along + 1, 16], [along + 1, 84]), '#7A3B12', 9, 0.4);
    art.line(c.line([along, 14], [along, 86]), '#FBBF24', 7);
  }
};

/** A tank with the spots of a cow. */
const milkLorry = (c: Chassis, paint: Ramp) => {
  const { art } = c;
  lorryBase(c, paint);
  c.body(c.box(6, 208, 10, 90, 38), { light: '#FFFFFF', base: '#F7F9FF', deep: '#C3CFF0', shade: '#8593C4' }, () => {
    for (const [along, side, length, width] of [[42, 30, 24, 15], [96, 70, 27, 15], [150, 34, 22, 14], [186, 72, 15, 12], [30, 76, 13, 9]]) art.flat(c.oval(along, side, length, width), '#33417F');
    for (const [along, side, length, width] of [[58, 36, 12, 9], [112, 62, 13, 9], [138, 27, 10, 8]]) art.flat(c.oval(along, side, length, width), '#33417F');
  });
  const [x, y] = c.at(106, 50);
  art.dot(x + 2, y + 4, 15, 15, '#1E2A5A', 0.3);
  art.ring(x, y, 15, 15, 7, 'coral');
  art.dot(x, y, 8.5, 8.5, '#FFD9D0');
  c.gleam(16, 200, 12);
};

const ramp = (light: string, base: string, deep: string, shade: string): Ramp => ({ light, base, deep, shade });
export const PAINTS = {
  red: ramp('#FF9C8F', '#F0403F', '#C6223F', '#8E1840'),
  fire: ramp('#FFB08A', '#F2542D', '#CB3318', '#8F2420'),
  blue: ramp('#93B8FF', '#3474F5', '#1B46B8', '#1E2F86'),
  turquoise: ramp('#8FF0E2', '#1CC4B1', '#0E8F86', '#0B6470'),
  leaf: ramp('#C6EF8C', '#63CB58', '#2E9E5B', '#1B7256'),
  purple: ramp('#D6C4FF', '#9468FA', '#6938D9', '#47249E'),
  pink: ramp('#FFDCEB', '#FF9DC5', '#E45C99', '#A93A7C'),
  yellow: ramp('#FFECA8', '#FFC933', '#F08C1A', '#C9620F'),
  sky: ramp('#E3F6FF', '#86CDFB', '#4BA3EA', '#2F7DCB'),
} satisfies Record<string, Ramp>;
export type PaintName = keyof typeof PAINTS;

export const MODELS = { taxi, smallCar, beetle, cabrio, pickup, van, iceCream, bus, fireEngine, ballLorry, timberLorry, milkLorry };
export type Model = keyof typeof MODELS;
export const isLong = (model: Model) => ['bus', 'fireEngine', 'ballLorry', 'timberLorry', 'milkLorry'].includes(model);

const drawn = new Map<string, string>();
/** Every drawing is made once. */
export function vehiclePicture(model: Model, paint: PaintName, heading: Heading): string {
  const name = `traffic-${model}-${paint}-${heading}`;
  let svg = drawn.get(name);
  if (!svg) {
    const [length, width] = [(isLong(model) ? 3 : 2) * PLACE, PLACE].map((size) => size + 2 * PLACE * MARGIN);
    const isLying = heading === 'left' || heading === 'right';
    svg = draw(name, (art) => MODELS[model](new Chassis(art, heading, length - 2 * PLACE * MARGIN), PAINTS[paint]), isLying ? length : width, isLying ? width : length);
    drawn.set(name, svg);
  }
  return svg;
}
