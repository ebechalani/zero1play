import { Art, type Paint } from '@zero1/art';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const RING: Paint = { light: '#A6E9FF', base: '#1F9BF0', deep: '#1660CF', shade: '#1E2F86' };
const BAR: Paint = { light: '#FFD98A', base: '#FF9A1F', deep: '#E8590C', shade: '#A43D12' };
const FRAME: Paint = { light: '#B79BFF', base: '#8B5CF6', deep: '#5B2CC4', shade: '#47249E' };

/** A ring for 0, a bar for 1, around a middle. `r` is half of its height. */
function piece(a: Art, kind: string, x: number, y: number, r: number) {
  if (kind === '0') a.ring(x, y, r, r, r * 0.47, RING);
  if (kind === '1') a.pill(x - r * 0.52, y - r * 1.02, r * 1.04, r * 2.04, BAR, { shade: 0.16 });
}
const glow = (a: Art, x: number, y: number, r: number) => a.dot(x, y, r, r, '#FFE08A', 0.95);

/** A full row, and the tray is only half in the picture: whoever sees it wants to put the next piece. */
const three = new Art('cover-three', 120, 80);
three.shadow(61, 75, 40, 6, 0.3);
three.pill(24, 5, 72, 70, FRAME, { r: 11, gloss: false, shade: 0.05 });
['1.0', '10.', '0.1'].forEach((row, j) =>
  [...row].forEach((kind, i) => {
    const [x, y] = [39 + i * 21, 19 + j * 21];
    three.pill(x - 9.3, y - 9.3, 18.6, 18.6, { light: '#FFFFFF', base: '#EDE6FF', deep: '#CDBEF6', shade: '#A9B7E2' }, { r: 5, gloss: false, shade: 0 });
    if (i + j === 2) glow(three, x, y, 8.8);
    piece(three, kind, x, y, 7);
  }),
);

/** The last piece is on its way down. */
const four = new Art('cover-four', 120, 80);
const HOLES = ['.....', '..1..', '.01..', '10010'];
four.shadow(60, 77, 46, 5, 0.3);
four.pill(16, 21, 88, 55, FRAME, { r: 9, gloss: false, shade: 0.05 });
HOLES.forEach((row, j) =>
  [...row].forEach((kind, i) => {
    const [x, y] = [28 + i * 16, 30 + j * 12.6];
    four.dot(x, y, 5.8, 5.8, '#47249E', 0.75).dot(x + 0.4, y + 0.5, 5.3, 5.3, '#EDE6FF');
    piece(four, kind, x, y, 4.9);
  }),
);
for (const x of [11, 101]) four.pill(x, 14, 8, 62, 'wood');
piece(four, '1', 76, 11, 7);

function Cover({ config }: CoverProps) {
  const drawing = config.mode === 'four' ? four : three;
  return (
    <Look y={drawing === four ? 42 : 40} width={drawing === four ? 98 : 82}>
      <Scene>
        <g dangerouslySetInnerHTML={{ __html: drawing.inner() }} />
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'line-up', Cover };
