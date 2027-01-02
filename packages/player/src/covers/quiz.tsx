import type { ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { Look, Scene, type EngineCover } from './parts.tsx';

const INK = '#1E2A5A';
const Shadow = ({ cx, cy, rx }: { cx: number; cy: number; rx: number }) => <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.08} fill={INK} opacity="0.2" />;

/** The light comes from the upper left, so every toy has a lighter upper part and a deeper edge below. */
const Card = ({ x, y, width, height, deep = '#A9BBE8', base = '#F1F5FF', light = '#FFFFFF' }: { x: number; y: number; width: number; height: number; deep?: string; base?: string; light?: string }) => (
  <>
    <rect x={x} y={y + 1.8} width={width} height={height} rx={height * 0.32} fill={deep} />
    <rect x={x} y={y} width={width} height={height} rx={height * 0.32} fill={base} />
    <rect x={x + 1.2} y={y + 1} width={width - 2.4} height={height * 0.4} rx={height * 0.2} fill={light} opacity="0.8" />
  </>
);

/** The board of the show with its lamps. */
function Board({ x, y, width, height, sheet = '#FFFFFF', shade = '#DCE7FF' }: { x: number; y: number; width: number; height: number; sheet?: string; shade?: string }) {
  const across = Math.round(width / 10);
  const lamps = Array.from({ length: across }, (_, i) => x + 5 + ((width - 10) * i) / (across - 1));
  return (
    <>
      <rect x={x} y={y + 2.4} width={width} height={height} rx="8" fill="#1E2F86" />
      <rect x={x} y={y} width={width} height={height} rx="8" fill="#2563EB" />
      <rect x={x + 5} y={y + 0.9} width={width - 10} height="1.1" rx="0.5" fill="#C5D8FF" opacity="0.8" />
      <rect x={x + 5} y={y + 5} width={width - 10} height={height - 10} rx="4.6" fill={shade} />
      <rect x={x + 5} y={y + 5} width={width - 10} height={(height - 10) * 0.62} rx="4.6" fill={sheet} />
      {lamps.flatMap((lamp) => [y + 2.6, y + height - 2.4].map((row) => (
        <g key={`${lamp}-${row}`}>
          <circle cx={lamp} cy={row} r="1.7" fill="#F08C1A" />
          <circle cx={lamp - 0.2} cy={row - 0.2} r="1.3" fill="#FFE08A" />
        </g>
      )))}
    </>
  );
}

/** A thick toy that asks. In Arabic it looks the other way. */
function Question({ x, y, size, base = '#FBBF24', deep = '#E07A14', light = '#FFE9A8' }: { x: number; y: number; size: number; base?: string; deep?: string; light?: string }) {
  const { lang } = useLocale();
  const curve = 'M-7 -6.5C-7 -13.5 -2.6 -16 0.6 -16C5.4 -16 8 -12.8 8 -9C8 -3.4 0.6 -3.2 0.6 3';
  return (
    <g transform={`translate(${x} ${y}) scale(${lang === 'ar' ? -size : size} ${size})`}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={curve} transform="translate(0 1.6)" stroke={deep} strokeWidth="7" />
        <path d={curve} stroke={base} strokeWidth="7" />
        <path d="M-7.4 -8.4C-6.6 -13.6 -3 -16.4 0 -16.8" transform="translate(-0.6 -0.6)" stroke={light} strokeWidth="1.7" />
      </g>
      <circle cx="0.6" cy="13.2" r="4" fill={deep} />
      <circle cx="0.6" cy="11.8" r="4" fill={base} />
      <circle cx="-0.8" cy="10.4" r="1.2" fill={light} />
    </g>
  );
}

const Tick = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <>
    <circle cx={x} cy={y + r * 0.16} r={r} fill="#21774A" />
    <circle cx={x} cy={y} r={r} fill="#5CC45A" />
    <path d={`M${x - r * 0.45} ${y + r * 0.05}L${x - r * 0.08} ${y + r * 0.42}L${x + r * 0.48} ${y - r * 0.36}`} fill="none" stroke="#FFFFFF" strokeWidth={r * 0.32} strokeLinecap="round" strokeLinejoin="round" />
  </>
);

/** The Earth asks something, and three answers wait. */
const World = () => (
  <>
    <Shadow cx={60} cy={74} rx={46} />
    <Board x={16} y={7} width={88} height={42} />
    <circle cx="41" cy="29.4" r="13.4" fill="#1B46B8" />
    <circle cx="41" cy="28" r="13.4" fill="#4C9BFF" />
    <path d="M31 19.4C35 15.4 41 15 43 18S39 23 40 25S34 30 31.6 27S28.4 22.6 31 19.4ZM45 26C49 23.6 53.6 26 53.4 30S49 38 46.4 37S42.4 27.8 45 26ZM33 34C36 33 39 36 38 39.6C35.6 39 33 37 33 34Z" fill="#5CC45A" />
    <ellipse cx="34.4" cy="19" rx="4" ry="2" transform="rotate(-36 34.4 19)" fill="#FFFFFF" opacity="0.6" />
    <Question x={77} y={29.4} size={0.84} />
    {[['#FF6B6B', '#E0455A'], ['#8B5CF6', '#6938D9'], ['#FF9640', '#E66A1F']].map(([base, deep], i) => (
      <g key={base}>
        <Card x={16 + i * 30.4} y={55} width={27.2} height={15} />
        <circle cx={24 + i * 30.4} cy="63" r="4.4" fill={deep} />
        <circle cx={24 + i * 30.4} cy="62.2" r="4.4" fill={base} />
        <rect x={31 + i * 30.4} y="60.8" width="8.6" height="3.2" rx="1.6" fill={INK} />
      </g>
    ))}
    <Tick x={73.6} y={56} r={5} />
  </>
);

/** A class writes its own questions: a sheet on a board, and a big pencil. */
const Own = () => (
  <>
    <Shadow cx={60} cy={74} rx={44} />
    <path d="M36 48L29 73M84 48L91 73" stroke="#A8693F" strokeWidth="4.4" strokeLinecap="round" />
    <Board x={17} y={8} width={86} height={48} />
    <Question x={38} y={32} size={0.98} base="#FF6B6B" deep="#C93350" light="#FFD3CC" />
    {[20, 30.4, 40.8].map((y, i) => (
      <g key={y}>
        <circle cx="60" cy={y} r="3.4" fill={i === 1 ? '#5CC45A' : '#B7C8F2'} />
        <circle cx="59.8" cy={y - 0.4} r="2" fill={i === 1 ? '#FFFFFF' : '#F1F5FF'} />
        <rect x="67" y={y - 1.8} width={[23, 17, 20][i]} height="3.6" rx="1.8" fill={INK} opacity={i === 1 ? 1 : 0.55} />
      </g>
    ))}
    <g transform="rotate(38 92 56)">
      <path d="M86.4 30H97.6V62L92 72L86.4 62Z" fill="#E07A14" transform="translate(1 1.4)" />
      <rect x="86.4" y="30" width="11.2" height="32" fill="#FBBF24" />
      <rect x="86.4" y="30" width="3.6" height="32" fill="#FFE08A" />
      <path d="M86.4 62H97.6L92 72Z" fill="#FFE9C2" />
      <path d="M89.9 68.2H94.1L92 72Z" fill={INK} />
      <rect x="86.4" y="24.6" width="11.2" height="6" fill="#B7C4E6" />
      <rect x="86.4" y="18" width="11.2" height="7.4" rx="3" fill="#FF6B6B" />
    </g>
  </>
);

/** A magnifying glass over the word that does something. */
const Grammar = () => (
  <>
    <Shadow cx={60} cy={71} rx={46} />
    {[
      { x: 4, y: 33, width: 26, tilt: -3 },
      { x: 33, y: 31, width: 48, tilt: 0 },
      { x: 86, y: 33, width: 30, tilt: 3 },
    ].map(({ x, y, width, tilt }) => (
      <g key={x} transform={`rotate(${tilt} ${x + width / 2} ${y})`}>
        <Card x={x} y={y} width={width} height={21} />
        <rect x={x + 6} y={y + 8.4} width={width - 12} height="4.6" rx="2.3" fill={INK} />
      </g>
    ))}
    <path d="M73 55L88 69" stroke="#8E5A34" strokeWidth="9" strokeLinecap="round" />
    <path d="M73.6 54L87.4 67" stroke="#C98A4B" strokeWidth="6" strokeLinecap="round" />
    <circle cx="57" cy="40.6" r="24" fill="#E07A14" />
    <circle cx="57" cy="39" r="24" fill="#FBBF24" />
    <circle cx="57" cy="39" r="19.4" fill="#E0455A" />
    <circle cx="57" cy="39" r="18.4" fill="#FF6B6B" />
    <g fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.8">
      <path d="M59 35L54 43L60 47.4L58 54.6M54 43L50.4 48H44M59 35L52.4 34.2L48 38.4M59 35L63.4 39.6L68.4 38" />
    </g>
    <circle cx="62" cy="27.6" r="4" fill="#FFFFFF" />
    <path d="M42.6 32Q45.4 24.4 52.6 22.4" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.6" />
    <path d="M38 25Q43 17.4 51.6 16.2" fill="none" stroke="#FFF3C4" strokeWidth="1.8" strokeLinecap="round" />
  </>
);

/** Two wide eyes look at a word that is there for a moment. */
const Spot = () => (
  <>
    <Shadow cx={60} cy={74} rx={46} />
    <Board x={13} y={30} width={94} height={42} sheet="#33438C" shade="#26346F" />
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const [x, y] = [21.4 + (i % 3) * 26.6, 38.4 + Math.floor(i / 3) * 14];
      const isOpen = i === 4;
      return (
        <g key={i}>
          <rect x={x - 0.8} y={y - 0.8} width="25.6" height="12" rx="6" fill="#141C42" />
          <rect x={x} y={y} width="24" height="10.4" rx="5.2" fill={isOpen ? '#FFF3CC' : '#4A63C0'} />
          <rect x={x + 4} y={y + 1} width="16" height="2" rx="1" fill="#FFFFFF" opacity={isOpen ? 1 : 0.3} />
          {isOpen ? <rect x={x + 5} y={y + 3.6} width="14" height="3.8" rx="1.9" fill={INK} /> : <circle cx={x + 12} cy={y + 5.4} r="1.7" fill="none" stroke="#FFE08A" strokeWidth="1.3" />}
        </g>
      );
    })}
    {[45, 75].map((x) => (
      <g key={x}>
        <circle cx={x} cy="21.6" r="15.4" fill="#A9BBE8" />
        <circle cx={x} cy="20" r="15.4" fill="#FFFFFF" />
        <circle cx={60 + (x - 60) * 0.86} cy="26.4" r="8" fill="#14B8A6" />
        <circle cx={60 + (x - 60) * 0.86} cy="26.8" r="5" fill={INK} />
        <circle cx={60 + (x - 60) * 0.86 - 2} cy="24" r="1.9" fill="#FFFFFF" />
      </g>
    ))}
  </>
);

const DRAWINGS: Record<string, () => ReactNode> = { world: World, own: Own, grammar: Grammar, spot: Spot };
/** How much of them a round window shows. */
const WIDTHS: Record<string, number> = { world: 78, own: 78, grammar: 66, spot: 72 };

export const cover: EngineCover = {
  icon: 'quiz',
  Cover: ({ config: { mode } }) => {
    const Drawing = DRAWINGS[mode] ?? World;
    return (
      <Look width={WIDTHS[mode]}>
        <Scene>
          <Drawing />
        </Scene>
      </Look>
    );
  },
};
