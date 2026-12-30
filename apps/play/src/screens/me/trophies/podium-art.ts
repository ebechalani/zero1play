import { draw, RAMPS, type Art, type RampName } from '@zero1/art';

/** A round block, seen a little from above. */
function drum(a: Art, top: number, rx: number, ry: number, height: number, side: RampName, lid: string) {
  a.solid(`M${300 - rx} ${top}A${rx} ${ry} 0 0 0 ${300 + rx} ${top}V${top + height}A${rx} ${ry} 0 0 1 ${300 - rx} ${top + height}Z`, side, { shade: 0.06 });
  a.dot(300, top, rx, ry, lid);
}

/** The stage for one trophy: two round blocks with a golden Zero on top. */
export const podiumSvg = draw(
  'podium',
  (a) => {
    a.shadow(300, 558, 292, 34, 0.3);
    drum(a, 482, 252, 40, 46, 'purple', RAMPS.purple.light);
    a.shadow(300, 488, 214, 32, 0.22, RAMPS.purple.shade);
    drum(a, 356, 180, 30, 124, 'snow', RAMPS.snow.base);
    a.ring(300, 354, 190, 37, 17, 'yellow');
    a.shadow(300, 360, 120, 15, 0.3);
  },
  600,
  600,
);

/** Light behind something that was won. */
export const raysSvg = draw('podium-rays', (a) => {
  const glow = a.radial([[0, '#FFF6D8', 0.95], [0.45, '#FFE9A6', 0.55], [1, '#FFE08A', 0]]);
  a.dot(256, 256, 256, 256, glow);
  const beam = a.radial([[0, '#FFFFFF', 0.9], [0.5, '#FFF3C4', 0.5], [1, '#FFE08A', 0]]);
  for (let i = 0; i < 12; i++) {
    a.raw(`<path d="M256 256L${256 - 30} 4H${256 + 30}Z" fill="${beam}" transform="rotate(${i * 30} 256 256)" opacity="${i % 2 ? 0.5 : 0.9}"/>`);
  }
});

const COLORS: readonly RampName[] = ['coral', 'yellow', 'turquoise', 'purple', 'leaf', 'orange', 'blue', 'pink', 'yellow'];
/** A string with Zeros and Ones above the stage. */
export const garlandSvg = draw(
  'podium-garland',
  (a) => {
    const at = (t: number) => ({ x: 20 + 600 * t, y: 16 + 220 * t * (1 - t) });
    a.line('M20 16Q320 126 620 16', '#FFFFFF', 7);
    a.line('M20 18Q320 128 620 18', RAMPS.snow.shade, 2, 0.6);
    COLORS.forEach((color, i) => {
      const { x, y } = at((i + 0.5) / COLORS.length);
      a.group(`rotate(${(4 - i) * 3} ${x} ${y})`, () => (i % 2 ? a.pill(x - 10, y + 2, 20, 56, color) : a.ring(x, y + 30, 22, 28, 13, color)));
    });
    for (const x of [20, 620]) a.ball(x, 16, 13, 13, 'coral');
  },
  640,
  150,
);
