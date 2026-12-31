// Everything that is three places long.
import type { Ramp } from '@zero1/art';
import { CHROME, GLASS, hull, type Chassis } from './chassis.ts';

export const bus = (c: Chassis, paint: Ramp) => {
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

export const fireEngine = (c: Chassis, paint: Ramp) => {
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
export const ballLorry = (c: Chassis, paint: Ramp) => {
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

export const timberLorry = (c: Chassis, paint: Ramp) => {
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
export const milkLorry = (c: Chassis, paint: Ramp) => {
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
