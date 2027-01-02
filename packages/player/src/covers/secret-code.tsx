import { Art, star, type Paint } from '@zero1/art';
import { Asking, Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const GOLD: Paint = { light: '#FFF3B8', base: '#FFC93A', deep: '#E48E12', shade: '#A35A06' };
const STEEL: Paint = { light: '#EEF3FF', base: '#B7C4E6', deep: '#8593C4', shade: '#56639A' };
const DOOR: Paint = { light: '#8DB3FF', base: '#2F6BF0', deep: '#1D49BD', shade: '#1E2F86' };

/** The signs of the pegs, in a box of 100. */
const SIGNS: [Paint, string][] = [
  ['yellow', star(50, 52, 31, 15.5)],
  ['red', 'M50 76C33 63 22 53 22 41C22 31 29 25 37 25C43 25 48 29 50 34C52 29 57 25 63 25C71 25 78 31 78 41C78 53 67 63 50 76Z'],
  ['blue', 'M50 19C58 32 72 45 72 58A22 22 0 0 1 28 58C28 45 42 32 50 19Z'],
  ['purple', 'M60 21A30 30 0 1 0 78 62A25 25 0 0 1 60 21Z'],
];

function peg(a: Art, x: number, y: number, r: number, sign: number | null) {
  a.dot(x, y, r * 1.16, r * 1.16, '#111E5C');
  // What nobody knows yet is drawn below, because it looks another way in Arabic.
  if (sign === null) return a;
  const [paint, path] = SIGNS[sign]!;
  a.ball(x, y, r, r, paint, { gloss: false, shade: 0.1 });
  a.raw(`<path d="${path}" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round" transform="translate(${x - r} ${y - r}) scale(${r / 50})"/>`);
  return a.shine(x - r * 0.46, y - r * 0.6, r * 0.18, r * 0.09, -38, 0.8);
}
/** 0: a tick, 1: another place. */
function lamp(a: Art, x: number, y: number, kind: number) {
  a.dot(x, y, 5.2, 5.2, '#FFFFFF').dot(x, y, 4.3, 4.3, kind === 0 ? '#1F9D55' : '#E8740C');
  a.line(kind === 0 ? `M${x - 2} ${y + 0.2}L${x - 0.5} ${y + 1.8}L${x + 2.2} ${y - 1.6}` : `M${x - 2.4} ${y - 1.1}H${x + 2.2}M${x + 1} ${y - 2.4}L${x + 2.4} ${y - 1.1}M${x + 2.4} ${y + 1.2}H${x - 2.2}M${x - 1} ${y + 2.5}L${x - 2.4} ${y + 1.2}`, '#FFFFFF', 1.1);
}

function box(name: string): Art {
  const a = new Art(name, 120, 80);
  a.shadow(60, 76, 46, 5, 0.3);
  a.pill(16, 4, 88, 71, STEEL, { r: 15, gloss: false, shade: 0.06 });
  a.pill(21, 9, 78, 61, DOOR, { r: 11, gloss: false, shade: 0.06 });
  a.pill(17.5, 16, 5.5, 13, GOLD, { gloss: false }).pill(17.5, 50, 5.5, 13, GOLD, { gloss: false });
  return a;
}
/** A lock whose answer is seen on every sign, with a key that waits. */
const lock = box('cover-code-lock');
[1, 0, null].forEach((sign, i) => peg(lock, 38 + i * 22, 23, 8.6, sign));
lamp(lock, 38, 37, 0);
lamp(lock, 60, 37, 1);
lock.ball(60, 56, 11.8, 11.8, STEEL, { gloss: false }).dot(60, 56, 8, 8, '#111E5C');
lock.pill(58.2, 55, 3.6, 11, GOLD, { gloss: false }).pill(60.5, 59.5, 5.5, 2.3, GOLD, { gloss: false }).pill(60.5, 63, 4, 2.3, GOLD, { gloss: false }).ring(60, 52, 6, 5.8, 3.6, GOLD);

/** The clever one only tells numbers. */
const clever = box('cover-code-clever');
[2, 3, 0, 1].forEach((sign, i) => peg(clever, 33.5 + i * 17.7, 25, 7.2, sign));
clever.pill(31, 40, 58, 23, { light: '#FFFFFF', base: '#F1F5FF', deep: '#CBD6F5', shade: '#A9B7E2' }, { r: 11.5, gloss: false });
lamp(clever, 41, 51.5, 0);
lamp(clever, 67, 51.5, 1);
clever.line('M50.500 47.500Q51 44.800 54 45Q57.500 45.600 56.500 48.800Q55 52 50.500 57.500H57.500', '#1E2A5A', 2.3).line('M76.500 47.500L79.500 45.200V57.800', '#1E2A5A', 2.3);

/** A balloon with a question, on its way up, and the line below it. */
const balloon = new Art('cover-code-number', 120, 80);
balloon.dot(23, 27, 11, 6, '#FFFFFF', 0.85).dot(31, 29, 9, 5, '#FFFFFF', 0.85).dot(97, 45, 12, 6, '#FFFFFF', 0.85).dot(88, 47, 8, 4.5, '#FFFFFF', 0.85);
balloon.pill(10, 65, 100, 8, 'snow', { gloss: false, shade: 0.12 });
[20, 40, 80, 100].forEach((x) => balloon.pill(x - 1.3, 63, 2.6, 12, 'ink', { gloss: false }));
balloon.ball(60, 69, 6.4, 6.4, 'coral', { gloss: false });
const SILK = 'M60 2C77 2 87 13 87 27C87 40 75 47 67 54H53C45 47 33 40 33 27C33 13 43 2 60 2Z';
balloon.solid(SILK, 'coral', { shade: 0.06, inside: (a) => void a.flat('M60 2C52 9 47 18 47 28C47 40 53 50 57 54H63C67 50 73 40 73 28C73 18 68 9 60 2Z', '#FFD36B') });
balloon.dot(60, 27, 19, 14, '#FFFCF5').shine(43, 12.5, 5, 2.4, -45, 0.8);
balloon.pill(53.5, 55, 13, 8, 'wood', { r: 3, gloss: false });
balloon.ball(96, 21, 10, 10, 'orange', { gloss: false }).line('M96 27V15.500M91 20L96 15L101 20', '#FFFFFF', 3);

const Question = ({ x, y, size, color }: { x: number; y: number; size: number; color: string }) => (
  <Asking x={x}>
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-.3-.3q.05-.4.35-.36q.42.08.3.46q-.32.16-.32.46" fill="none" stroke={color} strokeWidth=".24" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx=".04" cy=".58" r=".14" fill={color} />
    </g>
  </Asking>
);

const Cover = ({ config: { mode, levels } }: CoverProps) => {
  const drawing = mode === 'number' ? balloon : levels?.[1]?.tells === 'count' ? clever : lock;
  return (
    <Look x={62} width={84}>
      <Scene>
        <g dangerouslySetInnerHTML={{ __html: drawing.inner() }} />
        {drawing === balloon && <Question x={60} y={26.5} size={16.5} color="#1E2A5A" />}
        {drawing === lock && <Question x={82} y={23} size={8.6} color="#FFD95A" />}
      </Scene>
    </Look>
  );
};

export const cover: EngineCover = { icon: 'secret-code', Cover };
