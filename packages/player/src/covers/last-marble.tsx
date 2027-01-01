import { Art, type Paint } from '@zero1/art';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const GLASS: Paint[] = [
  { light: '#A9D3FF', base: '#3D8BF2', deep: '#1D4FC4', shade: '#173A93' },
  { light: '#FFC1B0', base: '#FF7A5C', deep: '#D13F31', shade: '#9B2C25' },
  { light: '#BDF0C4', base: '#3FBF6B', deep: '#1C8248', shade: '#145F36' },
  { light: '#E0CBFF', base: '#9A6BF5', deep: '#5E35C2', shade: '#45258F' },
  { light: '#B4F3EA', base: '#23BFB0', deep: '#0E7F7F', shade: '#0A5C5C' },
];
const NIGHT: Paint = { light: '#A79DEB', base: '#5A4BBF', deep: '#2C2374', shade: '#1D1750' };
const GOLD: Paint = { light: '#FFF4BF', base: '#FFCB3D', deep: '#DE8A0C', shade: '#A86404' };
const WOOD: Paint = { light: '#FFE0B0', base: '#F2B264', deep: '#C97F34', shade: '#A9622A' };

const groove = (a: Art, x: number, y: number, width: number, height: number) => a.pill(x, y, width, height, { light: '#8A4C1E', base: '#A86A30', deep: '#C08044', shade: '#6E3A14' }, { r: height / 2, gloss: false, shade: 0 });

/** The one that matters lies at the end of its row, and the others roll away from it. */
function row(name: string, hero: Paint): Art {
  const a = new Art(name, 120, 80);
  a.shadow(60, 73, 54, 5, 0.28);
  a.pill(-14, 20, 148, 48, WOOD, { r: 14, gloss: false, shade: 0.05 });
  groove(a, 12, 27, 140, 34);
  a.ball(33, 43.5, 17.5, 17.5, hero);
  a.ball(67, 46, 12.5, 12.5, GLASS[1]!).ball(93, 46, 12.5, 12.5, GLASS[0]!).ball(117, 43, 12.5, 12.5, GLASS[2]!);
  return a;
}
const [loses, wins] = [row('cover-marble-sleepy', NIGHT), row('cover-marble-golden', GOLD)];

const heaps = new Art('cover-marble-heaps', 120, 80);
heaps.shadow(60, 77, 46, 4, 0.28);
heaps.pill(14, 5, 92, 70, WOOD, { r: 12, gloss: false, shade: 0.05 });
[2, 4, 3].forEach((count, j) => {
  groove(heaps, 20, 11 + j * 20, 80, 18);
  for (let i = 0; i < count; i++) heaps.ball(29.5 + i * 18.5, 19.6 + j * 20, 8.4, 8.4, GLASS[(i * 2 + j) % 5]!);
});

const Face = () => (
  <g fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22.5 43.5Q26 47 29.5 43.5M36.5 43.5Q40 47 43.5 43.5M30.6 51Q33 53 35.4 51" />
    <path d="M44 23H50L44 29H50M52 13.5H56.5L52 18H56.5" stroke="#5A4BBF" />
  </g>
);
const Star = () => <path d="M33 33L36.3 40.2L44.2 41.2L38.4 46.6L39.9 54.4L33 50.5L26.1 54.4L27.6 46.6L21.8 41.2L29.7 40.2Z" fill="#fff" stroke="#DE8A0C" strokeWidth="1.2" strokeLinejoin="round" />;

const Cover = ({ config: { mode, last } }: CoverProps) => (
  <Look {...(mode === 'heaps' ? { x: 56, width: 80 } : { x: 44, y: 43, width: 70 })}>
    <Scene>
      <g dangerouslySetInnerHTML={{ __html: (mode === 'heaps' ? heaps : last === 'wins' ? wins : loses).inner() }} />
      {mode !== 'heaps' && (last === 'wins' ? <Star /> : <Face />)}
    </Scene>
  </Look>
);

export const cover: EngineCover = { icon: 'last-marble', Cover };
