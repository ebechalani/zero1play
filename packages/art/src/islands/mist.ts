import { draw, ellipse, roundRect, type Art, type Ramp } from '../kit.ts';

const FRONT: Ramp = { light: '#FFFFFF', base: '#F5F9FF', deep: '#CBDAFA', shade: '#A3B6E8' };
const BACK: Ramp = { light: '#FFFFFF', base: '#E9F1FF', deep: '#BED0F8', shade: '#93A9E2' };

type Puff = [x: number, y: number, r: number];

/**
 * One bank of mist: many Zeros melted into one body. The puffs run from the left end to the right end,
 * so the bank closes with a round cloud on both sides and never touches the edge of the picture.
 */
function bank(a: Art, puffs: Puff[], floor: Puff[], paint: Ramp, opacity: number) {
  /* The body turns the same way round as the circles, or their overlap would become a hole. */
  const outline = [...floor, ...[...puffs].reverse()];
  const body = `M${outline.map(([x, y]) => `${x} ${y}`).join('L')}Z`;
  a.group('', () => {
    a.solid([...puffs, ...floor].map(([x, y, r]) => ellipse(x, y, r, r)).join('') + body, paint, { shade: 0.05, light: [-0.6, -1.2] });
    for (const [x, y, r] of puffs) a.line(`M${x - r * 0.66} ${y - r * 0.24}A${r * 0.74} ${r * 0.74} 0 0 1 ${x + r * 0.06} ${y - r * 0.73}`, '#FFFFFF', r * 0.1, 0.9);
  }, opacity);
}

/** The padlock that says "not yet". It is friendly: big, gold, round and warm. */
function padlock(a: Art, cx: number, cy: number) {
  a.dot(cx, cy, 116, 112, a.radial([[0, '#FFF6C9', 0.95], [0.5, '#FFE9A0', 0.5], [1, '#FFE08A', 0]]));
  a.dot(cx + 8, cy + 62, 62, 13, '#5F7BC8', 0.28);
  a.tube(`M${cx - 33} ${cy - 14}V${cy - 44}A33 33 0 0 1 ${cx + 33} ${cy - 44}V${cy - 14}`, 19, 'metal');
  a.pill(cx - 58, cy - 28, 116, 92, 'yellow', { r: 30 });
  a.dot(cx, cy + 10, 14, 14, '#1E2A5A');
  a.flat(roundRect(cx - 6.5, cy + 12, 13, 30, 6.5), '#1E2A5A');
}

let svg: string | undefined;

/** Mist and a padlock, laid over an island that is not open yet. Its landmark still looks out at the top. */
export function islandMistSvg(): string {
  svg ??= draw('island-mist', (a) => {
    /* A white veil, not a see-through island: over the blue sea that would turn yellow into olive. */
    a.dot(320, 306, 320, 293, a.radial([[0, '#EDF5FF', 0.66], [0.55, '#EDF5FF', 0.54], [0.82, '#EDF5FF', 0.26], [1, '#EDF5FF', 0]]));
    bank(
      a,
      [[86, 392, 40], [142, 362, 48], [206, 376, 38], [434, 378, 38], [496, 360, 50], [556, 392, 40]],
      [[100, 440, 40], [540, 440, 40]],
      BACK,
      0.82,
    );
    bank(
      a,
      [[52, 462, 40], [104, 440, 50], [170, 452, 48], [238, 468, 46], [322, 474, 52], [404, 468, 46], [470, 450, 50], [538, 440, 50], [588, 464, 40]],
      [[70, 502, 44], [132, 528, 46], [208, 542, 48], [298, 547, 50], [388, 547, 48], [468, 546, 48], [540, 545, 48], [588, 522, 46]],
      FRONT,
      1,
    );
    padlock(a, 320, 430);
  }, 640, 600);
  return svg;
}
