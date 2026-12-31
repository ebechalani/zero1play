import { draw, INK, mix, RAMPS, roundRect } from '@zero1/art';

/** The magnifying glass: a Zero to look through, and a One to hold it. One can see through the lens. */
export const GLASS = draw(
  'differences-glass',
  (a) => {
    a.group('rotate(45 100 100)', (g) => {
      g.pill(176, 86, 34, 28, 'metal');
      g.pill(200, 80, 102, 40, 'coral');
      g.pill(212, 88, 60, 9, { light: '#fff', base: '#FFD2CC', deep: '#FFB3A9', shade: '#FFB3A9' }, { shade: 0, gloss: false });
    });
    a.dot(100, 100, 74, 74, '#EAF7FF', 0.1);
    a.ring(100, 100, 92, 92, 20, 'yellow');
    a.line('M46 84A58 58 0 0 1 84 46', '#FFFFFF', 11, 0.85);
    a.line('M156 118A60 60 0 0 1 138 146', '#FFFFFF', 7, 0.5);
  },
  260,
  260,
);
/** Closes around what was found. */
export const RING = draw(
  'differences-ring',
  (a) => {
    a.raw('<circle cx="100" cy="100" r="86" fill="none" stroke="#fff" stroke-width="25" opacity="0.95"/>');
    a.ring(100, 100, 94, 94, 16, 'yellow');
    a.raw(`<circle cx="100" cy="100" r="76" fill="none" stroke="${RAMPS.yellow.shade}" stroke-width="2.5" opacity="0.55"/>`);
  },
  200,
  200,
);

/** A ball for the spine of the album: one more was found. */
export const PEARL = draw(
  'differences-pearl',
  (a) => {
    a.ball(50, 50, 46, 46, 'yellow');
    a.line('M31 52L45 66L70 37', '#FFFFFF', 11);
  },
  100,
  100,
);

/** Hills for games without a scene. */
export const MEADOW = draw(
  'differences-meadow',
  (a) => {
    a.flat(roundRect(0, 0, 1600, 900, 0), a.linear([[0, '#7CC7F9'], [0.62, '#E3F6FF']]));
    a.ball(1280, 170, 74, 74, 'yellow', { gloss: false });
    for (const [x, y, size] of [[330, 190, 1], [860, 130, 0.7]]) {
      a.pill(x - 130 * size, y - 34 * size, 270 * size, 68 * size, { light: '#fff', base: '#fff', deep: '#F1F8FF', shade: '#DCEBFA' }, { shade: 0, gloss: false });
      a.dot(x - 38 * size, y - 34 * size, 56 * size, 56 * size, '#FFFFFF').dot(x + 44 * size, y - 24 * size, 44 * size, 44 * size, '#FFFFFF');
    }
    a.flat('M0 520C260 420 470 470 700 520S1200 430 1600 500V900H0Z', a.linear([[0, mix(RAMPS.leaf.light, '#E3F6FF', 0.45)], [1, RAMPS.leaf.light]]));
    a.flat('M0 590C300 520 620 610 900 585S1380 530 1600 590V900H0Z', a.linear([[0, '#C6EC93'], [1, RAMPS.leaf.base]]));
    a.flat('M0 760C380 700 760 790 1100 745S1480 730 1600 750V900H0Z', a.linear([[0, '#8FD96C'], [1, RAMPS.leaf.deep]]));
    for (const [x, y] of [[120, 820], [420, 850], [1180, 835], [1490, 815], [760, 862]]) {
      a.dot(x, y, 11, 11, '#FFFFFF', 0.95).dot(x, y, 5, 5, RAMPS.yellow.base);
    }
    a.dot(800, 905, 900, 26, INK, 0.05);
  },
  1600,
  900,
);

/** The frame around the enlarged detail: a big Zero with a glass in it. */
export const PORTHOLE = draw(
  'differences-porthole',
  (a) => {
    a.ring(200, 200, 194, 194, 38, 'purple');
    a.raw(`<circle cx="200" cy="200" r="156" fill="none" stroke="${RAMPS.purple.shade}" stroke-width="7" opacity="0.45"/>`);
    for (let i = 0; i < 8; i++) {
      const angle = ((i + 0.5) * Math.PI) / 4;
      a.ball(200 + Math.cos(angle) * 175, 200 + Math.sin(angle) * 175, 8, 8, 'yellow', { gloss: false });
    }
    a.line('M88 132A132 132 0 0 1 132 88', '#FFFFFF', 13, 0.7);
    a.line('M74 164L76 158', '#FFFFFF', 13, 0.7);
  },
  400,
  400,
);
