import { draw, ellipse } from '@zero1/art';

/** The glass of the mirror inside its drawing, 600 by 720: where somebody stands who looks into it. */
const GLASS = { x: 300, y: 312, rx: 186, ry: 252 };
const opening = ellipse(GLASS.x, GLASS.y, GLASS.rx, GLASS.ry);

/** A mirror as tall as a child: a golden Zero that hangs between two wooden Ones. */
export const mirrorSvg = draw(
  'mirror',
  (a) => {
    a.shadow(300, 690, 270, 26, 0.28);
    a.pill(64, 618, 472, 40, 'wood');
    for (const x of [44, 512]) {
      a.pill(x - 34, 660, 112, 36, 'wood', { gloss: false });
      a.pill(x, 150, 44, 528, 'wood');
      a.ball(x + 22, 142, 28, 28, 'coral');
    }
    for (const x of [84, 516]) a.ball(x, GLASS.y, 18, 18, 'yellow', { gloss: false });
    // The room behind whoever looks into the mirror.
    a.clip(opening, () => {
      a.flat(opening, a.linear([[0, '#F4FBFF'], [0.55, '#D3ECFF'], [1, '#B9DEFB']], 70));
      a.dot(300, 600, 300, 118, a.linear([[0, '#F8E2C0'], [1, '#EBC48F']]));
    });
    a.ring(GLASS.x, GLASS.y, GLASS.rx + 30, GLASS.ry + 30, 32, 'yellow');
    a.ball(300, 38, 26, 24, 'turquoise');
  },
  600,
  720,
);

/** The light on the glass, in front of whoever looks into it. */
export const glassSvg = draw(
  'mirror-glass',
  (a) => {
    a.clip(opening, () => {
      a.flat('M60 330L290 40H372L60 440Z', '#FFFFFF', 0.34);
      a.flat('M60 500L440 40H474L60 546Z', '#FFFFFF', 0.24);
    });
  },
  600,
  720,
);
