// Drawn with the kit: hands, and what lies over a picture.
import { blob, draw, ellipse, RAMPS, roundRect, star, stretched, type Art, type Paint } from '@zero1/art';
import type { Blanket } from './logic.ts';

type Finger = [x: number, y: number, width: number, height: number, turn: number, gloss: boolean];

/** A white glove with a blue cuff. Its shadow is part of the drawing, so that it can be seen on snow as well. */
function glove(name: string, cuff: [number, number, number], back: Finger[], palm: string, front: Finger[]) {
  return draw(name, (a) => {
    const [x, y, width] = cuff;
    const flat = ([fx, fy, w, h, turn]: Finger) => `<path d="${roundRect(fx, fy, w, h, w / 2)}" transform="rotate(${turn} ${fx + w / 2} ${fy + h / 2})"/>`;
    a.raw(`<g fill="#33407c" opacity=".34" transform="translate(9 11)"><path d="${roundRect(x, y, width, 46, 20)}"/><path d="${palm}"/>${[...back, ...front].map(flat).join('')}</g>`);
    const finger = ([fx, fy, w, h, turn, gloss]: Finger) => a.pill(fx, fy, w, h, 'snow', { rotate: turn, gloss });
    a.pill(x, y, width, 46, 'blue', { r: 20 });
    back.forEach(finger);
    a.solid(palm, 'snow', { shade: 0.09 });
    front.forEach(finger);
  }, 200, 256);
}

/** It points up. The tip of its finger is at 41 % and 4 % of the picture. */
export const POINTING = glove('ptr-pointing', [62, 196, 96], [[24, 110, 40, 84, -38, false]], roundRect(50, 100, 118, 108, 46), [
  [136, 92, 36, 62, 0, false], [106, 84, 38, 66, 0, false], [60, 8, 42, 136, 0, true],
]);

/** The same glove, flat, for wiping. */
export const WIPING = glove('ptr-wiping', [56, 186, 92], [
  [14, 84, 42, 92, -42, false], [48, 34, 38, 100, -7, true], [82, 16, 38, 110, 0, true], [116, 26, 37, 104, 7, false], [144, 56, 33, 84, 15, false],
], roundRect(46, 90, 122, 110, 46), []);

export const SPONGE = draw('ptr-sponge', (a) => {
  a.solid(blob([[18, 46], [60, 22], [140, 18], [186, 44], [190, 104], [160, 136], [60, 140], [14, 110]], 0.8), 'yellow', {
    shade: 0.1,
    inside: () => {
      for (const [x, y, r] of [[54, 60, 9], [92, 44, 6], [130, 62, 11], [160, 90, 7], [104, 92, 8], [66, 104, 6], [36, 84, 5], [146, 118, 6], [88, 122, 5]] as const) a.dot(x, y, r, r * 0.85, RAMPS.yellow.deep, 0.55);
    },
  });
  a.shine(58, 36, 24, 7, -14, 0.6);
}, 204, 160);

/* ---------- What lies over a picture. Every piece hides the whole circle around its middle. ---------- */

const LEAF = 'M0 -40C24 -30 30 2 14 28C8 36 -8 36 -14 28C-30 2 -24 -30 0 -40Z';

function leaf(a: Art, x: number, y: number, angle: number, size: number, paint: Paint) {
  a.group(`translate(${x} ${y}) rotate(${angle}) scale(${size})`, () => {
    a.solid(LEAF, paint, { shade: 0.1 });
    const vein = typeof paint === 'string' ? RAMPS[paint].deep : paint.deep;
    a.line('M0 -26V40M0 -4L12 -14M0 -4L-12 -14M0 14L13 4M0 14L-13 4', vein, 3, 0.5);
  });
}

function leaves(name: string, paints: Paint[]) {
  return draw(name, (a) => {
    a.dot(100, 104, 74, 72, RAMPS.orange.shade);
    for (let i = 0; i < 11; i++) {
      const turn = (i * 360) / 11 + (i % 3) * 6;
      const at = (turn * Math.PI) / 180;
      leaf(a, 100 + Math.sin(at) * 60, 100 - Math.cos(at) * 60, turn + (i % 2 ? 14 : -10), 1, paints[i % paints.length]);
    }
    for (let i = 0; i < 5; i++) {
      const turn = i * 72 + 20;
      const at = (turn * Math.PI) / 180;
      leaf(a, 100 + Math.sin(at) * 26, 100 - Math.cos(at) * 26, turn + 30, 1.02, paints[(i + 1) % paints.length]);
    }
    leaf(a, 98, 98, -28, 1.05, paints[0]);
  }, 200, 200);
}

function snow(name: string, base: string, balls: [number, number, number][]) {
  return draw(name, (a) => {
    // The blue edge below keeps one heap apart from the next.
    for (const [x, y, r] of balls) a.dot(x + 4, y + 9, r, r * 0.96, '#93A6DF');
    for (const [x, y, r] of balls) a.ball(x, y, r, r * 0.96, { light: '#FFFFFF', base, deep: '#C3D0F5', shade: '#A9B7E2' }, { gloss: false, shade: 0.13 });
    a.shine(76, 56, 17, 8, -28, 1);
    for (const [x, y, r] of [[60, 104, 7], [128, 88, 8], [104, 142, 6]] as const) a.flat(star(x, y, r, r * 0.3, 4, -90, 0.1), '#93B8FF', 0.8);
  }, 200, 200);
}

function foam(name: string, bubbles: [number, number, number][]) {
  return draw(name, (a) => {
    a.dot(100, 102, 80, 78, '#BFE3FA');
    for (const [x, y, r] of bubbles) {
      const skin = a.radial([[0, '#FFFFFF', 1], [0.55, '#EAF7FF', 1], [0.82, '#CBE6FB', 1], [0.94, '#D9CFFB', 1], [1, '#FFFFFF', 1]], 0.42, 0.38, 0.62);
      a.flat(ellipse(x, y, r, r), skin);
      a.line(`M${x + r * 0.2} ${y + r * 0.72}A${r * 0.75} ${r * 0.75} 0 0 0 ${x + r * 0.72} ${y + r * 0.2}`, '#FFC9DF', r * 0.1, 0.9);
      a.shine(x - r * 0.38, y - r * 0.42, r * 0.24, r * 0.14, -38, 1);
    }
  }, 200, 200);
}

/** The wooden frame of a little door. Through the arch one sees what is behind. All frames together are a wall without gaps. */
const ARCH = 'M34 184V96C34 52 64 24 100 24S166 52 166 96V184Z';
export const DOOR_FRAME = stretched(draw('ptr-frame', (a) => {
  const wall = `${roundRect(0, 0, 200, 200, 4)}${ARCH}`;
  a.raw(`<path d="${wall}" fill-rule="evenodd" fill="${a.linear([[0, '#FFE9C2'], [1, '#F2C078']], 60)}"/>`);
  a.line('M34 184V96C34 52 64 24 100 24S166 52 166 96V184', RAMPS.wood.deep, 12);
  a.line('M31 180V95C31 50 62 21 98 21', RAMPS.wood.light, 4, 0.9);
  a.pill(20, 178, 160, 20, 'wood', { r: 9, gloss: false });
}, 200, 200));

function door(name: string, paint: Paint) {
  return stretched(draw(name, (a) => {
    a.solid('M38 184V96C38 55 66 28 100 28S162 55 162 96V184Z', paint, { shade: 0.06 });
    const { deep, light } = RAMPS[paint as keyof typeof RAMPS];
    a.solid(ellipse(100, 82, 27, 27), { ...RAMPS.yellow, light: '#FFFFFF', base: '#FFF3C4' }, { shade: 0.1 });
    a.line('M100 57V107M75 82H125', deep, 6);
    a.ring(100, 82, 31, 31, 8, paint);
    a.line('M58 124V168M86 128V168M114 128V168', deep, 5, 0.45);
    a.line('M61 124V168', light, 3, 0.5);
    a.ball(142, 138, 10, 10, 'yellow');
  }, 200, 200));
}

export const BLANKET_ART: Record<Blanket, string[]> = {
  leaves: [
    leaves('ptr-leaves-a', ['orange', 'yellow', 'coral']),
    leaves('ptr-leaves-b', ['yellow', 'orange', 'lime']),
    leaves('ptr-leaves-c', ['coral', 'orange', 'yellow']),
    leaves('ptr-leaves-d', ['lime', 'yellow', 'leaf']),
  ],
  snow: [
    snow('ptr-snow-a', '#F1F5FF', [[52, 72, 40], [148, 76, 42], [44, 122, 38], [156, 126, 38], [100, 148, 46], [100, 62, 48], [98, 104, 50]]),
    snow('ptr-snow-b', '#E2EBFF', [[60, 60, 42], [140, 58, 40], [40, 108, 36], [160, 108, 38], [70, 148, 40], [134, 148, 42], [100, 98, 56]]),
    snow('ptr-snow-c', '#EAF6FF', [[100, 50, 40], [52, 84, 44], [150, 88, 42], [56, 140, 40], [144, 142, 40], [100, 150, 40], [104, 100, 48]]),
  ],
  bubbles: [
    foam('ptr-foam-a', [[56, 56, 36], [142, 50, 32], [160, 108, 32], [42, 116, 32], [66, 158, 30], [132, 156, 34], [100, 34, 24], [100, 102, 46], [148, 78, 16], [70, 92, 15]]),
    foam('ptr-foam-b', [[64, 48, 32], [128, 46, 36], [166, 100, 28], [36, 100, 30], [52, 146, 34], [104, 162, 30], [150, 146, 32], [86, 98, 42], [130, 100, 28], [112, 134, 18]]),
    foam('ptr-foam-c', [[48, 74, 36], [104, 44, 36], [154, 70, 34], [156, 126, 32], [106, 152, 38], [50, 134, 32], [100, 98, 38], [72, 108, 18], [134, 98, 20]]),
  ],
  doors: [door('ptr-door-a', 'blue'), door('ptr-door-b', 'coral'), door('ptr-door-c', 'turquoise'), door('ptr-door-d', 'purple')],
};

export const SPARK = draw('ptr-spark', (a) => {
  a.dot(100, 100, 92, 92, a.radial([[0, '#FFF6C9', 0.95], [0.45, '#FFE08A', 0.5], [1, '#FFE08A', 0]]));
  a.flat(star(100, 100, 88, 20, 4, -90, 0.06), '#FFFFFF');
  a.flat(star(100, 100, 42, 13, 4, -45, 0.06), '#FFFFFF');
  a.dot(100, 100, 13, 13, '#FFF3B0');
}, 200, 200);
