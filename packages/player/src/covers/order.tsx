import type { ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { Look, Scene, type EngineCover } from './parts.tsx';

const INK = '#1E2A5A';
/** The light comes from the upper left, so every body has a lighter half and a deeper edge below. */
const Block = ({ x, y, width, height, round = 4, light, base, deep }: { x: number; y: number; width: number; height: number; round?: number; light: string; base: string; deep: string }) => (
  <>
    <rect x={x} y={y + 1.6} width={width} height={height} rx={round} fill={deep} />
    <rect x={x} y={y} width={width} height={height} rx={round} fill={base} />
    <rect x={x + 1.4} y={y + 1.2} width={width - 2.8} height={height * 0.34} rx={Math.min(round, height * 0.17)} fill={light} opacity="0.75" />
  </>
);
const Shadow = ({ cx, cy, rx }: { cx: number; cy: number; rx: number }) => <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.09} fill={INK} opacity="0.2" />;

const Wheel = ({ x }: { x: number }) => (
  <>
    <circle cx={x} cy="59" r="4.6" fill={INK} />
    <circle cx={x} cy="59" r="2.6" fill="#B7C4E6" />
    <circle cx={x} cy="59" r="1" fill="#FBBF24" />
  </>
);

/** Wagons that carry more and more balls. */
function Train() {
  const wagons = [
    { x: 45, light: '#7DE8DA', base: '#14B8A6', deep: '#0E8F86', balls: 1 },
    { x: 66.5, light: '#CDB8FF', base: '#8B5CF6', deep: '#6938D9', balls: 2 },
    { x: 88, light: '#FFD0A1', base: '#FF9640', deep: '#E66A1F', balls: 3 },
  ];
  return (
    <>
      <Shadow cx={60} cy={67} rx={52} />
      <rect x="6" y="63.4" width="108" height="2.2" rx="1.1" fill="#8593C4" />
      {[14, 9, 5].map((r, i) => (
        <circle key={r} cx={22 + i * 7} cy={17 - i * 5 + (14 - r) * 0.5} r={r * 0.42} fill="#FFFFFF" opacity={0.95 - i * 0.18} />
      ))}
      <Block x={17} y={24} width={6} height={13} round={2} light="#5E6BA3" base="#3B4A86" deep={INK} />
      <Block x={11} y={35} width={24} height={18} round={8} light="#FFB3A9" base="#FF6B6B" deep="#E0455A" />
      <Block x={29} y={26} width={13} height={27} round={3} light="#FF9C9C" base="#EF4444" deep="#B92B3E" />
      <rect x="32" y="30" width="7.5" height="8" rx="2" fill="#D9F2FF" />
      <circle cx="17" cy="43" r="1.3" fill={INK} />
      <circle cx="23" cy="43" r="1.3" fill={INK} />
      <path d="M18 46.6Q20 48.8 22 46.6" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
      <rect x="9" y="53" width="34" height="4" rx="2" fill={INK} />
      {wagons.map(({ x, balls, ...paint }) => (
        <g key={x}>
          <rect x={x - 4} y="53.4" width="6" height="2.4" rx="1.2" fill="#FBBF24" />
          {Array.from({ length: balls }, (_, i) => (
            <g key={i}>
              <circle cx={x + 9.5 + (i === 2 ? 0 : balls === 1 ? 0 : i * 7.6 - 3.8)} cy={i === 2 ? 29.4 : 36} r="4.1" fill="#F08C1A" />
              <circle cx={x + 9.2 + (i === 2 ? 0 : balls === 1 ? 0 : i * 7.6 - 3.8)} cy={i === 2 ? 28.9 : 35.5} r="3.6" fill="#FFE08A" />
            </g>
          ))}
          <Block x={x} y={39} width={19} height={16} {...paint} />
          <Wheel x={x + 4.5} />
          <Wheel x={x + 14.5} />
        </g>
      ))}
      <Wheel x={15} />
      <Wheel x={25} />
      <Wheel x={36.5} />
    </>
  );
}

/** A caterpillar whose last piece is still on its way. */
function Caterpillar() {
  const { lang } = useLocale();
  const marks = lang === 'ar' ? 'ابتث' : 'ABCD';
  const pieces = [44, 63, 82, 101];
  return (
    <>
      <Shadow cx={62} cy={63} rx={50} />
      {pieces.map((x, i) => (
        <g key={x} transform={i === 3 ? 'translate(1 -17) rotate(14 101 45)' : undefined}>
          {i < 3 && [-4, 4].map((dx) => <ellipse key={dx} cx={x + dx} cy="59.6" rx="3.2" ry="2.2" fill="#E66A1F" />)}
          <circle cx={x} cy="47.4" r="12.4" fill={i % 2 ? '#79AD2A' : '#2E9E5B'} />
          <circle cx={x} cy="45.8" r="12" fill={i % 2 ? '#B4DD4B' : '#5CC45A'} />
          <circle cx={x} cy="45.4" r="9" fill="#FFFFFF" />
          <text x={lang === 'ar' ? -x : x} y={lang === 'ar' ? 49 : 50} transform={lang === 'ar' ? 'scale(-1 1)' : undefined} textAnchor="middle" fontSize="13" fontWeight="600" fontFamily="var(--font-display)" fill={INK}>
            {marks[i]}
          </text>
        </g>
      ))}
      <path d="M17 28Q14 21 10 19M27 27Q29 20 34 18" fill="none" stroke="#A8693F" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="10" cy="18.6" r="2.8" fill="#FF6B6B" />
      <circle cx="34" cy="17.6" r="2.8" fill="#FF6B6B" />
      <circle cx="23" cy="43.8" r="16.5" fill="#F08C1A" />
      <circle cx="23" cy="42" r="16" fill="#FBBF24" />
      <ellipse cx="16.5" cy="33" rx="4.4" ry="2.2" fill="#FFFFFF" opacity="0.65" transform="rotate(-28 16.5 33)" />
      <circle cx="17.5" cy="41" r="2.3" fill={INK} />
      <circle cx="28.5" cy="41" r="2.3" fill={INK} />
      <path d="M18 47.5Q23 53.5 28 47.5Z" fill="#A92B55" />
    </>
  );
}

/** Words that click together. Lines stand for the writing of any language. */
function Sentence() {
  const words = [
    { x: 14, y: 26, width: 26, tilt: 0, light: '#7DE8DA', base: '#14B8A6', deep: '#0E8F86' },
    { x: 41, y: 26, width: 34, tilt: 0, light: '#CDB8FF', base: '#8B5CF6', deep: '#6938D9' },
    { x: 80, y: 30, width: 24, tilt: 12, light: '#FFD0A1', base: '#FF9640', deep: '#E66A1F' },
  ];
  return (
    <>
      <Block x={7} y={14} width={106} height={36} round={6} light="#FFFFFF" base="#FFFCF5" deep="#F2C078" />
      <rect x="14" y="42" width="92" height="1.4" fill="#93B8FF" />
      {words.map(({ x, y, width, tilt, ...paint }) => (
        <g key={x} transform={`rotate(${tilt} ${x} ${y})`}>
          <circle cx={x + width} cy={y + 7} r="3" fill={paint.deep} />
          <Block x={x} y={y} width={width} height={14} round={4} {...paint} />
          <rect x={x + 5} y={y + 5.4} width={width - 10} height="3.6" rx="1.8" fill="#FFFFFF" />
        </g>
      ))}
      <circle cx="99.6" cy="42.6" r="1.8" fill="#FFFFFF" />
      {[24, 60, 88].map((x, i) => (
        <rect key={x} x={x - 12} y="59" width={[22, 26, 18][i]} height="10" rx="3.5" fill={INK} opacity="0.14" />
      ))}
    </>
  );
}

const Frame = ({ x, children, tilt = 0, y = 25 }: { x: number; y?: number; tilt?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt} 14 11)`}>
    <rect y="1.4" width="29" height="24" rx="3" fill="#8593C4" />
    <rect width="29" height="24" rx="3" fill="#FFFFFF" />
    <rect x="1.8" y="1.8" width="25.4" height="20.4" rx="2" fill="#8FD3FF" />
    <path d="M1.8 16.5Q14 13 27.2 16.5V20.2Q27.2 22.2 25.2 22.2H3.8Q1.8 22.2 1.8 20.2Z" fill="#5CC45A" />
    {children}
  </g>
);

/** An egg, a chick that looks out, and a chicken, on a strip of film. */
const Story = () => (
  <>
    <rect x="3" y="18" width="114" height="42" rx="5" fill={INK} opacity="0.25" transform="translate(0 2)" />
    <rect x="3" y="17" width="114" height="42" rx="5" fill="#3B4A86" />
    {Array.from({ length: 12 }, (_, i) => [19.4, 53.4].map((y) => <rect key={`${i}-${y}`} x={8 + i * 9} y={y} width="5" height="3" rx="1.2" fill="#FFFFFF" opacity="0.85" />))}
    <Frame x={9} y={26}>
      <ellipse cx="14.5" cy="12" rx="5" ry="6.6" fill="#FFF6E0" />
      <path d="M6.5 16H22.5Q21 20.6 14.5 20.6T6.5 16Z" fill="#C98A4B" />
    </Frame>
    <Frame x={45.5} y={26}>
      <circle cx="14.5" cy="9.6" r="4.8" fill="#FBBF24" />
      <circle cx="12.7" cy="9" r="0.9" fill={INK} />
      <circle cx="16.3" cy="9" r="0.9" fill={INK} />
      <path d="M13.4 10.8H15.6L14.5 12.4Z" fill="#E66A1F" />
      <path d="M9 11.5L11 14L13 11.6L15 14L17 11.6L20 12.4Q20.4 19.4 14.5 19.4T9 11.5Z" fill="#FFF6E0" />
    </Frame>
    <Frame x={82} y={20} tilt={9}>
      <ellipse cx="14.5" cy="13.4" rx="6.6" ry="5.6" fill="#F08C1A" />
      <ellipse cx="14.2" cy="13" rx="6.2" ry="5.2" fill="#FBBF24" />
      <circle cx="11.4" cy="7.4" r="4" fill="#FBBF24" />
      <circle cx="10.4" cy="6.8" r="0.9" fill={INK} />
      <path d="M7.6 7.4L5 8.4L7.8 9.2Z" fill="#E66A1F" />
      <path d="M13 18.4V20.6M16 18.4V20.6" stroke="#E66A1F" strokeWidth="1.1" />
    </Frame>
  </>
);

/** A line of time: a wheel, a ship and a rocket. */
const History = () => (
  <>
    <path d="M4 62H112" stroke="#1B46B8" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M110 57L116 62L110 67" fill="none" stroke="#1B46B8" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    {[23, 59, 95].map((x) => (
      <g key={x}>
        <circle cx={x} cy="62" r="4.6" fill="#1B46B8" />
        <circle cx={x} cy="61.6" r="3" fill="#FFE08A" />
      </g>
    ))}
    <circle cx="23" cy="38.4" r="14.4" fill="#8E5A34" />
    <circle cx="23" cy="37" r="14" fill="#C98A4B" />
    <circle cx="23" cy="37" r="10" fill="#FFE9C2" />
    <path d="M23 25V49M11 37H35M14.6 28.6L31.4 45.4M31.4 28.6L14.6 45.4" stroke="#A8693F" strokeWidth="2.6" />
    <circle cx="23" cy="37" r="3.6" fill="#8E5A34" />
    <path d="M59 14V42" stroke="#8E5A34" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M57.4 17Q44 26 43 37H57.4Z" fill="#FFFFFF" />
    <path d="M61 15Q75 26 76 37H61Z" fill="#FFE9E6" />
    <path d="M41 41H78Q76 52 66 52H52Q43 52 41 41Z" fill="#A8693F" />
    <path d="M42 44H77" stroke="#FFD0A1" strokeWidth="1.8" />
    <g transform="rotate(16 95 34)">
      <path d="M91 48Q88 53 95 60Q102 53 99 48Z" fill="#FF9640" />
      <path d="M88 36Q81 42 82 50L90 46ZM102 36Q109 42 108 50L100 46Z" fill="#E0455A" />
      <path d="M95 9Q106 22 102 48H88Q84 22 95 9Z" fill="#F1F5FF" />
      <path d="M95 9Q101 16 102.4 24H87.6Q89 16 95 9Z" fill="#FF6B6B" />
      <circle cx="95" cy="31.6" r="4.4" fill="#2563EB" />
      <circle cx="94.4" cy="31" r="2.8" fill="#8FD3FF" />
    </g>
  </>
);

/** All of them go in the direction of reading. */
function InOrder({ look: { x, ...look }, children }: { look: { x: number; y?: number; width: number }; children: ReactNode }) {
  const isFromRight = useLocale().dir === 'rtl';
  return (
    <Look x={isFromRight ? 120 - x : x} {...look}>
      <Scene>
        <g transform={isFromRight ? 'translate(120 0) scale(-1 1)' : undefined}>{children}</g>
      </Scene>
    </Look>
  );
}

/** What the round window of an island shows of each, where one reads from the left. */
const LOOKS: Record<string, { x: number; y?: number; width: number }> = { numbers: { x: 50, y: 42, width: 92 }, letters: { x: 55, width: 100 }, sentence: { x: 60, width: 104 }, story: { x: 60, y: 39, width: 106 }, history: { x: 60, width: 104 } };

const DRAWINGS: Record<string, () => ReactNode> = {
  numbers: Train,
  letters: Caterpillar,
  sentence: Sentence,
  story: Story,
  history: History,
};

export const cover: EngineCover = {
  icon: 'order',
  Cover: ({ config: { mode } }) => {
    const Drawing = DRAWINGS[mode] ?? Train;
    return (
      <InOrder look={LOOKS[mode] ?? LOOKS.numbers}>
        <Drawing />
      </InOrder>
    );
  },
};
