import type { CSSProperties, ReactNode } from 'react';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { CORE_CHARACTER, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** Something on the drawing of 120 x 80 that is no part of it. Its feet stand at a point, also when the edges are cut off. */
const At = ({ x, y, width, height, children }: { x: number; y: number; width: number; height: number; children: ReactNode }) => {
  const units = (value: number) => `${(value / 1.2).toFixed(2)}cqw`;
  const style: CSSProperties = { position: 'absolute', left: `calc(50% + ${units(x - 60 - width / 2)})`, top: `calc(50% + ${units(y - 40 - height)})`, width: units(width), height: units(height) };
  return <span style={style}>{children}</span>;
};

const Paints = () => (
  <defs>
    {(
      [
        ['yellow', '#FFF0BF', '#FFD355', '#F2A41F'],
        ['coral', '#FFB7AE', '#F4525C', '#B52A55'],
        ['purple', '#C4A6FF', '#8453EE', '#5224B4'],
        ['blue', '#B6D0FF', '#3F78F2', '#1B46B8'],
        ['leaf', '#B4F0E4', '#1FBBAA', '#0B6470'],
        ['stone', '#FFFFFF', '#E9E4FB', '#B0A4E4'],
        ['water', '#8BE8F0', '#38BFE0', '#1C8FCB'],
      ] as const
    ).map(([id, light, base, deep]) => (
      <radialGradient key={id} id={`nlc-${id}`} cx=".3" cy=".18" r="1">
        <stop offset="0" stopColor={light} />
        <stop offset=".5" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
    ))}
  </defs>
);

const Text = ({ x, y, size, fill = '#1E2A5A', children }: { x: number; y: number; size: number; fill?: string; children: string }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize={size} fill={fill}>{children}</text>
);

/** Its number is on a large sign. The house in the middle has lost it. */
const House = ({ x, paint, deep, wall, number }: { x: number; paint: string; deep: string; wall: string; number: string | null }) => (
  <g transform={`translate(${x} 0)`}>
    <rect x="-13" y="36" width="26" height="33" rx="5" fill={wall} />
    <path d="M6 36h7v28a5 5 0 0 1-5 5H4C8 60 8 48 6 36Z" fill={deep} opacity=".18" />
    <path d="M0 18 14 34H-14Z" fill={deep} stroke={deep} strokeWidth="6" strokeLinejoin="round" transform="translate(0 1.6)" />
    <path d="M0 18 14 34H-14Z" fill={`url(#nlc-${paint})`} stroke={`url(#nlc-${paint})`} strokeWidth="6" strokeLinejoin="round" />
    <circle cy="28.5" r="5" fill="#FFF" />
    <circle cy="28.5" r="3.6" fill={number ? '#FFE27A' : '#27327C'} />
    <path d="M-4 69v-6a4 4 0 0 1 8 0v6Z" fill={deep} />
    <rect x="-14.5" y="42" width="29" height="15.5" rx="5.5" fill={deep} opacity=".45" />
    <rect x="-14.5" y="40.5" width="29" height="15.5" rx="5.5" fill={number ? '#FFF' : '#FFE37A'} />
    <Text x={0} y={53} size={13.5}>{number ?? '?'}</Text>
  </g>
);

function StreetScene() {
  const { n } = useLocale();
  return (
    <>
      <rect x="6" y="66" width="108" height="9" rx="4.5" fill="#8F7BD0" />
      <rect x="6" y="65" width="108" height="8" rx="4" fill="#EAE2FF" />
      <House x={27} paint="coral" deep="#B52A55" wall="#FFE4BD" number={n(4)} />
      <House x={60} paint="leaf" deep="#0B6470" wall="#D4F5EE" number={null} />
      <House x={93} paint="purple" deep="#5224B4" wall="#FFDCEA" number={n(6)} />
    </>
  );
}

const Flag = ({ x, y, size, text }: { x: number; y: number; size: number; text: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M1-38c8-5 14-3 20-1s13 2 20-1c-1 9-1 17 0 25-7 4-13 4-20 2s-13-3-20 0Z" transform="translate(.6 1.8)" fill="#8E1F45" />
    <path d="M1-38c8-5 14-3 20-1s13 2 20-1c-1 9-1 17 0 25-7 4-13 4-20 2s-13-3-20 0Z" fill="url(#nlc-coral)" />
    <path d="M5-36.500q4-2 9-1.5" stroke="#FFF" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity=".75" />
    <rect x="-2" y="-42" width="4" height="42" rx="2" fill="#E3EAFB" />
    <rect x=".4" y="-42" width="1.6" height="42" rx=".8" fill="#8593C4" />
    <circle cy="-43" r="3.8" fill="#FBBF24" />
    <circle cx="-1.2" cy="-44.3" r="1.1" fill="#FFF" opacity=".9" />
    <Text x={21} y={-20} size={18} fill="#FFF">{text}</Text>
  </g>
);

/** Reading: every mark has a number, and the flag asks. */
function RulerScene() {
  const { n } = useLocale();
  return (
    <g transform="rotate(-5 60 50)">
      <rect x="-12" y="47" width="144" height="26" rx="6" fill="#C9620F" />
      <rect x="-12" y="45" width="144" height="25" rx="6" fill="url(#nlc-yellow)" />
      {Array.from({ length: 13 }, (_, i) => -3 + i * 10.5).map((x, i) => (
        <path key={x} d={`M${x} 46.500v${i % 2 === 0 ? 8 : 4.5}`} stroke={i === 5 ? '#D6304F' : '#8A4712'} strokeWidth={i === 5 ? 2.6 : 1.7} strokeLinecap="round" />
      ))}
      {[[18, 5], [39, 6], [60, 7], [81, 8], [102, 9]].map(([x, value]) => <Text key={x} x={x} y={66} size={10} fill="#4A2306">{n(value)}</Text>)}
      <Flag x={49.5} y={46} size={0.92} text="?" />
    </g>
  );
}

/** Planting: the number is on the flag, and there are only the two ends. */
function PlaceScene() {
  const { n } = useLocale();
  return (
    <>
      <rect x="8" y="58" width="96" height="17" rx="5.5" fill="#C9620F" />
      <rect x="8" y="56" width="96" height="16.5" rx="5.5" fill="url(#nlc-yellow)" />
      {[18, 102].map((x) => <path key={x} d={`M${x} 57.500v5`} stroke="#8A4712" strokeWidth="2" strokeLinecap="round" />)}
      <Text x={18} y={70.8} size={8} fill="#4A2306">{n(0)}</Text>
      <Text x={90} y={70.8} size={8} fill="#4A2306">{n(100)}</Text>
      <path d="M31 50Q41 30 55 43" fill="none" stroke="#FFF" strokeWidth="2.8" strokeLinecap="round" strokeDasharray=".1 5" />
      <ellipse cx="61" cy="57.5" rx="6" ry="1.7" fill="#8A4712" opacity=".5" />
      <g transform="rotate(9 61 53)"><Flag x={61} y={53} size={0.86} text={n(60)} /></g>
      <path d="M18 54C13 46 13 40 18 40s5 6 0 14Z" fill="url(#nlc-blue)" />
      <circle cx="18" cy="37.5" r="5" fill="url(#nlc-blue)" />
    </>
  );
}

const Shell = () => (
  <g>
    <path d="M-4 7h8l2 3h-12Z" fill="#E45C99" stroke="#E45C99" strokeWidth="2" strokeLinejoin="round" />
    <path d="M0 9C-9 7-13 0-12-6c.5-3 3.5-3.5 5-2.500C-7-12-4-14 0-14s7 2 7 5.500c1.5-1 4.5-.5 5 2.5 1 6-3 13-12 15Z" fill="#FF8FBC" />
    <path d="M12-6C13 0 9 7 0 9 4 5 7 0 7-8.500c1.5-1 4.5-.5 5 2.500Z" fill="#E45C99" opacity=".5" />
    <path d="M0 6V-9M-2.5 5.5-6-5M2.5 5.5 6-5" stroke="#FFE3EE" strokeWidth="1.7" strokeLinecap="round" />
    <ellipse cx="-6" cy="-9.5" rx="2.2" ry="1.1" transform="rotate(-34 -6 -9.5)" fill="#FFF" opacity=".85" />
  </g>
);

/** Stones in the water, three jumps, and something nice at the end. */
function PondScene({ pictures, show }: CoverProps) {
  const { n } = useLocale();
  const stones = [[24, 57], [48, 61], [72, 57], [96, 61]];
  return (
    <>
      <Scene>
        <rect x="-10" y="48" width="140" height="40" rx="0" fill="url(#nlc-water)" />
        <path d="M4 53q4-3 8 0t8 0M98 52q4-3 8 0t8 0M36 74q4-3 8 0t8 0M78 75q4-3 8 0t8 0" fill="none" stroke="#FFF" strokeWidth="1.7" strokeLinecap="round" opacity=".7" />
        {stones.map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <ellipse cy="4" rx="12.5" ry="7.6" fill="#FFF" opacity=".35" />
            <ellipse cy="2.4" rx="11" ry="7" fill={i === 3 ? '#A92B55' : '#8E86C9'} />
            <ellipse rx="11" ry="7" fill={`url(#nlc-${i === 3 ? 'coral' : 'stone'})`} />
            <Text x={0} y={4} size={9.5} fill={i === 3 ? '#FFF' : undefined}>{n(i + 2)}</Text>
          </g>
        ))}
        {[24, 48, 72].map((x) => <path key={x} d={`M${x + 2} 46Q${x + 12} 24 ${x + 22} 46`} fill="none" stroke="#FFF" strokeWidth="3" strokeLinecap="round" />)}
        {[24, 48].map((x, i) => (
          <g key={x} transform={`translate(${x + 12} 27)`}>
            <circle cy="1" r="6" fill="#5224B4" />
            <circle r="6" fill="url(#nlc-purple)" />
            <Text x={0} y={3.2} size={9} fill="#FFF">{n(i + 1)}</Text>
          </g>
        ))}
        {!pictures[0] && <g transform="translate(96 47)"><Shell /></g>}
      </Scene>
      {pictures[0] && <At x={96} y={59} width={23} height={23}>{show(pictures[0])}</At>}
      <At x={24} y={59} width={25} height={31}><CharacterView id={CORE_CHARACTER} expression="happy" still /></At>
    </>
  );
}

function Cover(props: CoverProps) {
  const { mode } = props.config;
  if (mode === 'jump') return <><Scene><Paints /></Scene><PondScene {...props} /></>;
  return (
    <Scene>
      <Paints />
      {mode === 'read' ? <RulerScene /> : mode === 'place' ? <PlaceScene /> : <StreetScene />}
    </Scene>
  );
}

export const cover: EngineCover = { icon: 'number-line', Cover };
