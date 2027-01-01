import type { ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { ArabicLetter, Asking, Look, Scene, type EngineCover } from './parts.tsx';

/** Light, middle, dark side. */
type Paint = readonly [light: string, base: string, deep: string];
const CORAL: Paint = ['#FFA59E', '#FF6B6B', '#C93A52'];
const YELLOW: Paint = ['#FFE08A', '#FBBF24', '#E07A16'];
const PURPLE: Paint = ['#C0A2FF', '#8B5CF6', '#5B2CC4'];
const TURQUOISE: Paint = ['#7FE6D6', '#1FC4B2', '#0B7C78'];
const PINK: Paint = ['#FFC9DF', '#FF8FBC', '#D94A8C'];
const INK = '#1E2A5A';

const Shadow = ({ width = 46 }: { width?: number }) => <ellipse cx="60" cy="75" rx={width} ry="4" fill={INK} opacity=".2" />;

/** Letters are drawn as lines, so they look the same in every browser. */
const SIGNS = {
  a: 'M-4.5 5.5 0-5.5 4.5 5.5M-2.8 1.8h5.6',
  b: 'M-3.6-5.5v11h4a3 3 0 0 0 0-6h-4h3.4a2.5 2.5 0 0 0 0-5Z',
  c: 'M4-3.6a5 5.5 0 1 0 0 7.2',
  m: 'M-5 5.5v-11L0 1.5 5-5.5v11',
};
/** In their places, so the first of them stands on the right. The fish and the sun have the last one in their Arabic names, too. */
const ARABIC = { a: 'ت', b: 'ب', c: 'ا', m: 'م' };
function Sign({ of, size = 1, color = INK, width = 3 }: { of: keyof typeof SIGNS; size?: number; color?: string; width?: number }) {
  if (useLocale().lang === 'ar') return <g transform={`scale(${size})`}><ArabicLetter color={color}>{ARABIC[of]}</ArabicLetter></g>;
  return <path d={SIGNS[of]} transform={`scale(${size})`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
}

const Cube = ({ x, y, size = 20, turn = 0, paint, children }: { x: number; y: number; size?: number; turn?: number; paint: Paint; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <rect x={-size / 2} y={-size * 0.38} width={size} height={size} rx={size * 0.28} fill={paint[2]} />
    <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={size * 0.28} fill={paint[1]} />
    <rect x={-size * 0.36} y={-size * 0.41} width={size * 0.34} height={size * 0.1} rx={size * 0.05} fill="#fff" opacity=".8" />
    <g transform={`scale(${size / 19})`}>{children}</g>
  </g>
);

/** A long wooden board with a light inside. */
const Board = ({ x, y, width, height }: { x: number; y: number; width: number; height: number }) => (
  <>
    <rect x={x} y={y + 3} width={width} height={height} rx={height / 2.4} fill="#B5743C" />
    <rect x={x} y={y} width={width} height={height} rx={height / 2.4} fill="#F2C078" />
    <rect x={x + 5} y={y + 1.6} width={width * 0.4} height="1.8" rx=".9" fill="#fff" opacity=".6" />
  </>
);

const Fish = () => (
  <>
    <path d="M14 0 24-9c1.5 6 1.5 12 0 18Z" fill="#E07A16" />
    <path d="M-21 0C-14-14 7-15 17-1 8 14-14 13-21 0Z" fill="#FF8A3D" />
    <path d="M-19-3c7-9 22-11 31-3-9-4-21-4-31 3Z" fill="#FFC38A" />
    <circle cx="-11" cy="-2.5" r="3.3" fill="#fff" />
    <circle cx="-11.5" cy="-2.3" r="1.9" fill={INK} />
    <path d="M-14 5c2 1.5 4 1.5 5.5.5" fill="none" stroke="#C8540F" strokeWidth="1.7" strokeLinecap="round" />
  </>
);
const Card = ({ x, y, size, children }: { x: number; y: number; size: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-size / 2 - 5} y={-size / 2 + 3} width={size + 10} height={size} rx="11" fill="#C98A4B" />
    <rect x={-size / 2 - 5} y={-size / 2} width={size + 10} height={size} rx="11" fill="#F7D49A" />
    <rect x={-size / 2 - 2} y={-size / 2 + 3} width={size + 4} height={size - 6} rx="8.5" fill="#FFFCF3" />
    {children}
  </g>
);

const Missing = () => (
  <>
    <Card x={60} y={24} size={35}><Fish /></Card>
    <Board x={19} y={47} width={82} height={26} />
    <rect x="24" y="51" width="72" height="18" rx="8" fill="#FFFCF3" />
    <g transform="translate(36 60)"><Sign of="a" /></g>
    <g transform="translate(84 60)"><Sign of="c" /></g>
    <rect x="50" y="49.5" width="21" height="21" rx="6" fill="#FFEEB0" stroke="#FBBF24" strokeWidth="2" />
    <Cube x={67} y={50} size={21} turn={9} paint={CORAL}><Sign of="b" /></Cube>
  </>
);

const Flower = ({ x, y, paint, petals }: { x: number; y: number; paint: Paint; petals: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M0 0C-1 ${(52 - y) / 2} 1 ${(52 - y) / 1.5} 0 ${54 - y}`} fill="none" stroke="#2E9E5B" strokeWidth="3" strokeLinecap="round" />
    <path d={`M0 ${46 - y}c-7 0-10-4-11-9 7 0 11 3 11 9ZM0 ${50 - y}c0-6 4-9 11-9-1 5-4 9-11 9Z`} fill="#5CC45A" />
    {Array.from({ length: petals }, (_, i) => <circle key={i} cy="-7" r={petals > 6 ? 3.8 : 4.8} transform={`rotate(${(360 / petals) * i})`} fill={i % 2 ? paint[1] : paint[0]} />)}
    <circle r="4.6" fill="#F08C1A" />
    <circle cx="-.4" cy="-.5" r="4" fill="#FBBF24" />
  </g>
);
const Guess = () => (
  <>
    <Shadow width={44} />
    <g transform="translate(86 6) scale(.27)">
      <path d="M22 62a18 18 0 0 1-3-36A24 24 0 0 1 64 17a21 21 0 0 1 21 12 17 17 0 0 1-5 33Z" fill="#8FA3DC" />
      <path d="M22 57a17 17 0 0 1-2-33A23 23 0 0 1 63 15a20 20 0 0 1 20 11c9 6 9 24-4 31Z" fill="#EEF3FF" />
      <circle cx="40" cy="38" r="4" fill="#3B4A86" />
      <circle cx="60" cy="38" r="4" fill="#3B4A86" />
      <path d="M44 45c3 4 9 4 12 0" fill="none" stroke="#3B4A86" strokeWidth="3.5" strokeLinecap="round" />
    </g>
    <Flower x={31} y={21} paint={CORAL} petals={8} />
    <Flower x={50.3} y={29} paint={PURPLE} petals={6} />
    <Flower x={89} y={33} paint={PINK} petals={5} />
    <path d="M69.7 51v-6M69.7 47c-4 0-6-2-6.5-5 4 0 6.5 2 6.5 5ZM69.7 47c0-4 2-5.5 6-5.5-.5 3.5-2.5 5.5-6 5.5Z" fill="#5CC45A" stroke="#2E9E5B" strokeWidth="1.2" />
    <Board x={17} y={48} width={86} height={24} />
    {[31, 50.3, 69.7, 89].map((x, i) => <rect key={x} x={x - 8.6} y="51" width="17.2" height="18" rx="4.5" fill={i === 2 ? '#F1DFBA' : '#FFFCF3'} />)}
    <g transform="translate(31 60)"><Sign of="b" /></g>
    <g transform="translate(50.3 60)"><Sign of="a" /></g>
    <g transform="translate(69.7 60) scale(.9)"><Asking><path d="M-2.8-2.6c.2-4 6-4 5.7 0-.2 2.6-2.9 2.3-2.9 4.8M0 5.8v.1" fill="none" stroke="#8B5CF6" strokeWidth="2.8" strokeLinecap="round" /></Asking></g>
    <g transform="translate(89 60)"><Sign of="c" /></g>
  </>
);

const Balloon = ({ x, y, size, paint, children }: { x: number; y: number; size: number; paint: Paint; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M0 24c-2 6 3 9 0 16" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M-3.5 26h7L1 20h-2Z" fill={paint[2]} />
    <ellipse rx="19" ry="22" fill={paint[2]} />
    <ellipse cx="-1" cy="-1.2" rx="17.8" ry="20.6" fill={paint[1]} />
    <ellipse cx="-9.5" cy="-13" rx="4.2" ry="2.3" transform="rotate(-42 -9.5 -13)" fill="#fff" opacity=".85" />
    <circle r="12.5" cy="-.5" fill="#FFFCF3" />
    {children}
  </g>
);
const InWord = () => (
  <>
    <Balloon x={32} y={33} size={0.95} paint={CORAL}><g transform="scale(.48)"><Fish /></g></Balloon>
    <Balloon x={89} y={30} size={0.9} paint={PURPLE}>
      <circle r="6.5" fill="#FBBF24" />
      {Array.from({ length: 8 }, (_, i) => <path key={i} d="M0-8.5v-1.8" transform={`rotate(${i * 45})`} stroke="#F08C1A" strokeWidth="2.2" strokeLinecap="round" />)}
    </Balloon>
    <Balloon x={60} y={35} size={1.28} paint={YELLOW}><Sign of="m" size={1.15} color="#E0455A" width={3.2} /></Balloon>
  </>
);

const Build = () => (
  <>
    <Shadow width={40} />
    <Cube x={36} y={58} size={27} turn={-3} paint={TURQUOISE}><Sign of="b" /></Cube>
    <Cube x={65} y={59} size={27} turn={2} paint={PURPLE}><Sign of="c" color="#fff" /></Cube>
    <Cube x={51} y={29} size={27} turn={-6} paint={YELLOW}><Sign of="a" /></Cube>
    <Cube x={89} y={37} size={24} turn={16} paint={CORAL}><Sign of="m" /></Cube>
  </>
);

const DRAWINGS: Record<string, () => ReactNode> = { missing: Missing, guess: Guess, 'in-word': InWord, build: Build };
/** How much of them a round window shows. */
const WIDTHS: Record<string, number> = { missing: 76, guess: 82, 'in-word': 76, build: 80 };

export const cover: EngineCover = {
  icon: 'letters',
  Cover: ({ config }) => {
    const Drawing = DRAWINGS[config.mode] ?? Missing;
    return (
      <Look width={WIDTHS[config.mode]}>
        <Scene>
          <Drawing />
        </Scene>
      </Look>
    );
  },
};
