import { Art, type Paint } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const WOOD: Paint = { light: '#E59A5B', base: '#C8733A', deep: '#A4522A', shade: '#6B2D14' };
const HOLLOW: Paint = { light: '#4A1B0D', base: '#7A3517', deep: '#B4683A', shade: '#4A1B0D' };
const CREAM: Paint = { light: '#FFFDF2', base: '#F6E3B8', deep: '#D9AE6C', shade: '#A9763B' };
const CORAL: Paint = { light: '#FFB9A3', base: '#EE5D49', deep: '#B92F3A', shade: '#861F33' };
const SAGE: Paint = { light: '#E6F3DC', base: '#A9C9A4', deep: '#6B9783', shade: '#436A62' };
const HONEY: Paint = { light: '#FFEFA8', base: '#F9BE3B', deep: '#D9801A', shade: '#A2530F' };
const BLUE: Paint = { light: '#A6E9FF', base: '#1F9BF0', deep: '#1660CF', shade: '#1E2F86' };
const ORANGE: Paint = { light: '#FFD98A', base: '#FF9A1F', deep: '#E8590C', shade: '#A43D12' };

const BEAN = 'M-23 -32C-11 -37 -7 -23 2 -23C11 -23 16 -37 28 -31C43 -24 49 -6 44 10C38 28 19 36 0 36C-19 36 -39 28 -44 10C-49 -7 -39 -26 -23 -32Z';
/** A bean around a middle, `size` wide. */
function bean(a: Art, x: number, y: number, size: number, paint: Paint, turn: number) {
  a.dot(x + size * 0.06, y + size * 0.22, size * 0.5, size * 0.3, '#3A1006', 0.35);
  a.group(`translate(${x} ${y}) rotate(${turn}) scale(${size / 90})`, (art) => {
    art.solid(BEAN, paint, { shade: 0.13 });
    art.dot(0, -22, 9, 4, '#7A4320', 0.45);
    if (paint === CREAM) for (const [cx, cy] of [[-20, 6], [-2, -4], [10, 16], [26, -2], [-8, 22]] as const) art.dot(cx, cy, 4, 3.2, '#A85F35', 0.7);
  });
  a.shine(x - size * 0.2, y - size * 0.2, size * 0.1, size * 0.05, -34, 0.85);
}
function pit(a: Art, x: number, y: number, rx: number, ry: number, rim: Paint) {
  a.dot(x + 0.4, y + rx * 0.08, rx, ry, '#FFD3A1', 0.8);
  a.ball(x, y, rx, ry, rim, { gloss: false, shade: 0 });
  a.ball(x, y, rx * 0.88, ry * 0.88, HOLLOW, { gloss: false, shade: 0 });
}
function board(a: Art, x: number, y: number, width: number, height: number, r: number) {
  a.shadow(60, y + height + 3, width / 2, 5, 0.3);
  a.pill(x, y + 3, width, height, { light: '#6B2D14', base: '#6B2D14', deep: '#5A2410', shade: '#4A1B0D' }, { r, gloss: false, shade: 0 });
  a.pill(x, y, width, height, WOOD, { r, gloss: false, shade: 0.04 });
}

/** The last seed is on its way out of the hand. */
const small = new Art('cover-mancala', 120, 80);
board(small, 12, 25, 96, 48, 12);
pit(small, 37, 49, 20, 18, ORANGE);
pit(small, 82, 49, 20, 18, ORANGE);
bean(small, 30, 45, 14, CORAL, 20);
bean(small, 43, 44, 14, CREAM, -30);
bean(small, 37, 56, 14, HONEY, 160);
bean(small, 76, 54, 14, SAGE, 60);
bean(small, 87, 47, 14, HONEY, 10);
bean(small, 77, 28, 14, CORAL, -20);
small.solid('M88 27C80 24 74 17 77 12C80 9 86 13 90 18Z', BLUE, { shade: 0.1 });
small.solid('M84 18C82 6 91 -3 103 0C114 3 119 14 115 24C111 33 102 35 94 32C88 30 85 25 84 18Z', BLUE, { shade: 0.07 });
small.shine(93, 7, 4.5, 2, -40, 0.65);
small.pill(105, 3, 10, 26, 'snow', { rotate: 28, shade: 0.12 });

/** The whole board, with seeds everywhere. */
const great = new Art('cover-mancala-great', 120, 80);
board(great, 5, 14, 110, 52, 12);
const HANDFUL = [CREAM, CORAL, SAGE, HONEY];
[[1, 3, 0, 2, 4, 1], [3, 0, 2, 5, 1, 3]].forEach((row, j) =>
  row.forEach((count, i) => {
    const [x, y] = [18.5 + i * 16.6, 28 + j * 23.5];
    pit(great, x, y, 7.7, 10, j === 0 ? ORANGE : BLUE);
    for (let k = 0; k < count; k++) {
      const [angle, r] = [i * 1.3 + j + (k / count) * Math.PI * 2, count === 1 ? 0 : 3.7];
      bean(great, x + Math.cos(angle) * r, y + Math.sin(angle) * r * 1.25, 6.8, HANDFUL[(i * 3 + k + j) % 4]!, i * 50 + k * 70);
    }
  }),
);

/** One, two, three: a seed for every pit. */
const counted = new Art('cover-mancala-counted', 120, 80);
board(counted, 4, 38, 112, 34, 12);
const ROW = [[24, CORAL], [60, HONEY], [96, CREAM]] as const;
ROW.forEach(([x, paint], i) => {
  pit(counted, x, 55, 15.5, 13, BLUE);
  bean(counted, x, 54, 15, paint, i * 40 - 20);
});

/** One pit with the hand above it, the first two numbers with their seeds, and only whole pits of the large board. */
const LOOKS = new Map([[small, { x: 82, y: 38, width: 78 }], [counted, { x: 42, y: 40, width: 70 }], [great, { x: 60, y: 40, width: 70 }]]);

function Cover({ config }: CoverProps) {
  const { n } = useLocale();
  const drawing = config.aloud ? counted : config.levels?.[1]?.cols === 6 ? great : small;
  return (
    <Look {...LOOKS.get(drawing)}>
      <Scene>
        <g dangerouslySetInnerHTML={{ __html: drawing.inner() }} />
        {drawing === counted &&
          ROW.map(([x], i) => (
            <g key={x} transform={`translate(${x} ${24 - i * 3})`}>
              <circle cy="1.6" r="11.5" fill="#8E4A22" opacity=".45" />
              <circle r="11.5" fill="#FFFFFF" />
              <text y="5.6" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize="16" fill="#1E2A5A">{n(i + 1)}</text>
            </g>
          ))}
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'mancala', Cover };
