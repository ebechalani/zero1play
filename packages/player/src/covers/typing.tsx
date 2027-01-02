import type { ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { ArabicLetter, Look, Scene, type EngineCover } from './parts.tsx';

/** Light, middle, dark side. */
type Paint = readonly [light: string, base: string, deep: string];
const CORAL: Paint = ['#FFA59E', '#FF6B6B', '#C93A52'];
const YELLOW: Paint = ['#FFE08A', '#FBBF24', '#E07A16'];
const BLUE: Paint = ['#7FA8FF', '#2563EB', '#1B3FA0'];
const PURPLE: Paint = ['#C0A2FF', '#8B5CF6', '#5B2CC4'];
const LEAF: Paint = ['#A5E58F', '#5CC45A', '#2E8E4E'];
const TURQUOISE: Paint = ['#7FE6D6', '#14B8A6', '#0B7C78'];
const WHITE: Paint = ['#FFFFFF', '#F6F8FF', '#B9C7EE'];
const INK = '#1E2A5A';

const Shadow = ({ width = 46 }: { width?: number }) => <ellipse cx="60" cy="74.5" rx={width} ry="4.5" fill={INK} opacity=".22" />;

/** Letters are drawn as lines, so they look the same in every browser. */
const Sign = ({ d, color, width = 3.4 }: { d: string; color: string; width?: number }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);
const A = 'M-4.5 5.5 0-5.5 4.5 5.5M-2.8 1.8h5.6';
const B = 'M-3.6-5.5v11h4a3 3 0 0 0 0-6h-4h3.4a2.5 2.5 0 0 0 0-5Z';
const C = 'M4-3.6a5 5.5 0 1 0 0 7.2';

/** Draws one sign or another. Arabic is written from the right, so its first letter stands there. */
function Letter({ d, ar, color, width }: { d: string; ar: string; color: string; width?: number }) {
  return useLocale().lang === 'ar' ? <ArabicLetter color={color}>{ar}</ArabicLetter> : <Sign d={d} color={color} width={width} />;
}

/** A key of a keyboard, whose middle is at 0, 0. */
const Key = ({ x, y, size = 16, paint = WHITE, children }: { x: number; y: number; size?: number; paint?: Paint; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-size / 2} y={-size / 2 + size * 0.12} width={size} height={size} rx={size * 0.28} fill={paint[2]} />
    <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={size * 0.28} fill={paint[1]} />
    <rect x={-size * 0.36} y={-size * 0.42} width={size * 0.3} height={size * 0.1} rx={size * 0.05} fill="#fff" opacity=".8" />
    {children}
  </g>
);

/** Three rows of keys, as at the lower edge of a stage. */
const Keys = ({ y = 52 }: { y?: number }) => (
  <>
    <rect x="14" y={y + 3} width="92" height="40" rx="8" fill="#1B3FA0" />
    <rect x="14" y={y} width="92" height="40" rx="8" fill="#3B74F2" />
    {[0, 1, 2, 3, 4, 5, 6].map((at) => <Key key={at} x={23.4 + at * 12.2} y={y + 10} size={10.5} paint={at === 3 ? YELLOW : WHITE} />)}
    {[0, 1, 2, 3, 4, 5].map((at) => <Key key={at} x={29.5 + at * 12.2} y={y + 22} size={10.5} />)}
  </>
);

const Parachute = ({ x, y, size = 1, paint, children }: { x: number; y: number; size?: number; paint: Paint; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-13-17-5-8M13-17 5-8M-4-17-2-8M4-17 2-8" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M-15-16c0-18 30-18 30 0-2.5-2.5-6.5-2.5-9 0-2.5-2.5-9.5-2.5-12 0-2.5-2.5-6.5-2.5-9 0Z" fill={paint[1]} />
    <path d="M-6-16c0-9 2-13.5 6-13.5S6-25 6-16c-2.5-2.5-9.5-2.5-12 0Z" fill="#fff" opacity=".85" />
    <ellipse cx="-8" cy="-24.5" rx="3" ry="1.3" transform="rotate(-36 -8 -24.5)" fill="#fff" opacity=".85" />
    <circle cy="3.5" r="11" fill={paint[2]} />
    <circle cy="2" r="11" fill={paint[1]} />
    <ellipse cx="-4" cy="-4.5" rx="3.2" ry="1.5" transform="rotate(-28 -4 -4.5)" fill="#fff" opacity=".85" />
    <g transform="translate(0 2.5)">{children}</g>
  </g>
);

const Free = () => (
  <>
    <Shadow width={42} />
    <Key x={43} y={39} size={54} paint={CORAL}>
      <g transform="scale(3)">
        <Letter d={A} ar="ت" color={INK} width={2.9} />
      </g>
    </Key>
    <g transform="translate(90 45)">
      <path d="M2-14c0-5 2-8 5-10" stroke="#8E5A34" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M4-17c2-6 8-7 12-5-2 5-7 7-12 5Z" fill={LEAF[1]} />
      <path d="M0-14c-5-4-17-2-17 11S-7 21 0 18c7 3 17-8 17-21S5-18 0-14Z" fill={CORAL[2]} />
      <path d="M0-15c-5-4-17-2-17 11S-7 19 0 16c7 3 17-7 17-20S5-19 0-15Z" fill="#F4455A" />
      <ellipse cx="-9" cy="-8" rx="3.5" ry="5" transform="rotate(24 -9 -8)" fill="#fff" opacity=".7" />
    </g>
  </>
);

const Letters = () => (
  <>
    <Keys />
    <Parachute x={32} y={31} size={1.05} paint={CORAL}><Letter d={A} ar="ت" color={INK} width={2.8} /></Parachute>
    <Parachute x={63} y={40} paint={YELLOW}><Letter d={B} ar="ب" color={INK} width={2.8} /></Parachute>
    <Parachute x={92} y={28} size={0.9} paint={PURPLE}><Letter d={C} ar="ا" color="#fff" width={2.8} /></Parachute>
  </>
);

const Words = () => (
  <>
    <rect x="35" y="9" width="50" height="41" rx="11" fill={WHITE[2]} />
    <rect x="35" y="6" width="50" height="41" rx="11" fill="#fff" />
    <path d="M74 26.5 83 18c1.5 5 1.5 12 0 17Z" fill="#E07A16" />
    <path d="M40 27c6-13 27-15 37-1-9 15-31 14-37 1Z" fill="#FF8A3D" />
    <path d="M42 24c7-9 22-11 31-3-9-4-21-4-31 3Z" fill="#FFC38A" />
    <circle cx="49.5" cy="25" r="3.3" fill="#fff" />
    <circle cx="49" cy="25.2" r="1.9" fill={INK} />
    <path d="M47 31.5c2 1.5 4 1.5 5.5.5M61 20c4 4 4 10 0 14" fill="none" stroke="#C8540F" strokeWidth="1.7" strokeLinecap="round" />
    <Typed />
  </>
);

/** The word below the fish: two letters are there, and the third one is next. */
function Typed() {
  const isArabic = useLocale().lang === 'ar';
  const x = (left: number) => (isArabic ? 109.5 - left : left);
  return (
    <>
      <Key x={x(33)} y={61} size={18} paint={LEAF}><Letter d={A} ar="س" color={INK} /></Key>
      <Key x={x(55)} y={61} size={18} paint={LEAF}><Letter d={B} ar="م" color={INK} /></Key>
      <rect x={x(76.5) - 11.5} y="50" width="23" height="23" rx="7" fill={YELLOW[1]} />
      <Key x={x(76.5)} y={61} size={18}><Letter d={C} ar="ك" color="#A9B4DC" /></Key>
      <rect x={x(100) - 8} y="53" width="16" height="16" rx="5" fill="#fff" opacity=".55" />
    </>
  );
}

/** Seen a little from the side, with six dots. */
const Die = ({ x, y, turn, paint, dots }: { x: number; y: number; turn: number; paint: Paint; dots: [number, number][] }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <rect x="-18" y="-15" width="36" height="36" rx="9" fill={paint[2]} />
    <rect x="-18" y="-18" width="36" height="36" rx="9" fill={paint[1]} />
    <rect x="-13" y="-15.5" width="11" height="2.8" rx="1.4" fill="#fff" opacity=".75" />
    {dots.map(([left, top]) => <circle key={`${left}${top}`} cx={left} cy={top} r="3.5" fill="#fff" />)}
  </g>
);
const Dice = () => (
  <>
    <Shadow />
    <Die x={35} y={50} turn={-9} paint={CORAL} dots={[[-8, 8], [0, 0], [8, -8]]} />
    <Die x={84} y={48} turn={8} paint={BLUE} dots={[[-8, -8], [8, -8], [0, 0], [-8, 8], [8, 8]]} />
    <Die x={59} y={24} turn={-3} paint={YELLOW} dots={[[0, 0]]} />
  </>
);

function Write() {
  const isArabic = useLocale().lang === 'ar';
  return (
    <>
      <Shadow />
      <g transform="rotate(-4 60 40)">
        <rect x="24" y="8" width="72" height="64" rx="8" fill={WHITE[2]} />
        <rect x="24" y="5" width="72" height="64" rx="8" fill="#fff" />
        <path d="M32 27h56M32 43h56M32 59h56" stroke="#D5DEFA" strokeWidth="1.6" strokeLinecap="round" />
        <g transform={`translate(${isArabic ? 53 : 39} 20.5)`}><Letter d={A} ar="ت" color="#F4455A" /></g>
        <g transform={`translate(${isArabic ? 67 : 53} 20.5)`}><Letter d={B} ar="ب" color={BLUE[1]} /></g>
        <g transform={`translate(${isArabic ? 81 : 67} 20.5)`}><Letter d={C} ar="ا" color={TURQUOISE[1]} /></g>
        <g transform={isArabic ? 'translate(120 0) scale(-1 1)' : undefined}>
          <path d="M34 38c3-6 6-6 7 0s4 6 7 0 6-6 8 0 4 5 7 0M34 54c4-5 7-4 9 0s6 4 9-1" fill="none" stroke={PURPLE[1]} strokeWidth="3" strokeLinecap="round" />
          <path d="M58 47v11" stroke="#FF8A3D" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      </g>
      <Key x={92} y={60} size={22} paint={YELLOW}><Sign d="M4.5-4v4.5h-9M-1.5-2.8l-3.3 3.3 3.3 3.3" color={INK} width={3} /></Key>
    </>
  );
}

const DRAWINGS: Record<string, () => ReactNode> = { free: Free, letters: Letters, words: Words, dice: Dice, write: Write };
/** What the round window of an island shows of each. */
const LOOKS: Record<string, { x?: number; y?: number; width: number }> = { free: { x: 61, width: 96 }, letters: { x: 61, width: 84 }, words: { x: 56, y: 42, width: 78 }, dice: { width: 90 }, write: { x: 62, width: 86 } };

export const cover: EngineCover = {
  icon: 'typing',
  Cover: ({ config }) => {
    const Drawing = DRAWINGS[config.mode] ?? Letters;
    return (
      <Look {...(LOOKS[config.mode] ?? LOOKS.letters)}>
        <Scene>
          <Drawing />
        </Scene>
      </Look>
    );
  },
};
