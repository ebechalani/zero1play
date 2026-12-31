// Everything that is two places long.
import { ellipse, roundRect, type Paint, type Ramp } from '@zero1/art';
import { CHROME, GLASS, hull, type Chassis } from './chassis.ts';

export const taxi = (c: Chassis, paint: Ramp) => {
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

export const smallCar = (c: Chassis, paint: Ramp) => {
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
export const beetle = (c: Chassis, paint: Ramp) => {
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
export const cabrio = (c: Chassis, paint: Ramp) => {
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
export const pickup = (c: Chassis, paint: Ramp) => {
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
export const van = (c: Chassis, paint: Ramp) => {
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
export const iceCream = (c: Chassis, paint: Ramp) => {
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
