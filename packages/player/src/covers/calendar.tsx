import type { ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const Paints = () => (
  <defs>
    {(
      [
        ['band', '#FFC08C', '#EC6A2C', '#C94A1D'],
        ['ring', '#FF9C8F', '#F4525C', '#B52A55'],
        ['page', '#FFFFFF', '#FFFDF8', '#EFEAF8'],
        ['green', '#8ED964', '#2E9E5B', '#23865A'],
        ['metal', '#FFFFFF', '#C9D4F1', '#6F7DB2'],
      ] as const
    ).map(([id, light, base, deep]) => (
      <linearGradient key={id} id={`cvr-cal-${id}`} x1=".2" y1="0" x2=".5" y2="1">
        <stop offset="0" stopColor={light} />
        <stop offset=".45" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </linearGradient>
    ))}
  </defs>
);

const RedRing = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y})`} fill="none" strokeWidth={r * 0.28}>
    <circle cy={r * 0.12} r={r} stroke="#7E1F4A" opacity=".55" />
    <circle r={r} stroke="url(#cvr-cal-ring)" />
    <path d={`M${-r * 0.9} ${-r * 0.44}A${r} ${r} 0 0 1 ${-r * 0.3} ${-r * 0.95}`} stroke="#FFF" strokeWidth={r * 0.09} strokeLinecap="round" opacity=".9" />
  </g>
);

/** A wall calendar on its rings, seen from the front. Its upper left corner is the origin. */
const Sheet = ({ width, picture }: { width: number; picture: ReactNode }) => (
  <g>
    <rect y="4" width={width} height="62" rx="7" fill="#1E2A5A" opacity=".25" />
    <rect y="2.5" width={width} height="60.5" rx="7" fill="#8F9FD2" />
    <rect y="1.2" width={width} height="60" rx="7" fill="#EEF2FF" />
    <rect width={width} height="59.5" rx="7" fill="url(#cvr-cal-page)" />
    <path d={`M0 16V7A7 7 0 0 1 7 0H${width - 7}A7 7 0 0 1 ${width} 7V16Z`} fill="url(#cvr-cal-band)" />
    <path d={`M0 16H${width}v1.4H0Z`} fill="#8A3216" />
    <circle cx={width / 2} cy="8.6" r="6.6" fill="#FFF" />
    <g transform={`translate(${width / 2} 8.6)`}>{picture}</g>
    {[0.12, 0.27, 0.73, 0.88].map((share) => <rect key={share} x={width * share - 1.5} y="-4" width="3" height="9" rx="1.5" fill="url(#cvr-cal-metal)" />)}
  </g>
);

const Leaf = () => (
  <g><path d="M0-5.2 1.3-2.9 4.4-3.6 3.3-.8 4.9.9 1.5 1.7.6 2.8-.6 2.8-1.5 1.7-4.9.9-3.3-.8-4.4-3.6-1.3-2.9Z" fill="#F47A2E" stroke="#F47A2E" strokeWidth=".8" strokeLinejoin="round" /><path d="M0-3V5" stroke="#A33F14" strokeWidth=".9" strokeLinecap="round" /></g>
);
const Flake = () => (
  <g stroke="#3F78F2" strokeWidth="1.3" strokeLinecap="round" fill="none">{[0, 60, 120].map((turn) => <path key={turn} d="M0-4.7V4.7M-1.5-3.9 0-2.5 1.5-3.9M-1.5 3.9 0 2.5 1.5 3.9" transform={`rotate(${turn})`} />)}</g>
);
const Flower = () => (
  <g>{[0, 72, 144, 216, 288].map((turn) => <circle key={turn} cy="-3.2" r="2.3" fill="#FF8FBC" transform={`rotate(${turn})`} />)}<circle r="2" fill="#FFC83A" /></g>
);
const Sun = () => (
  <g><g stroke="#F59A1C" strokeWidth="1.5" strokeLinecap="round">{[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => <path key={turn} d="M0-4.3V-5.3" transform={`rotate(${turn})`} />)}</g><circle r="3.3" fill="#FFC22E" /></g>
);

/** A day of the month. */
const Day = ({ x, y, size, isRight, children }: { x: number; y: number; size: number; isRight?: boolean; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-size / 2} y={-size / 2 + 0.9} width={size} height={size} rx={size * 0.32} fill={isRight ? '#155844' : '#D5DCF2'} />
    <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={size * 0.32} fill={isRight ? 'url(#cvr-cal-green)' : '#F3F6FF'} />
    <text y={size * 0.18} fontSize={size * 0.52} fontFamily="var(--font-display)" fontWeight="600" textAnchor="middle" fill={isRight ? '#FFF' : '#1E2A5A'}>{children}</text>
  </g>
);

function Find() {
  const { n, dir } = useLocale();
  const way = dir === 'rtl' ? -1 : 1;
  const found = { row: 1, column: 1 };
  const at = (row: number, column: number) => ({ x: 36 + way * (column * 13.6 - 27.2), y: 24.5 + row * 13 });
  return (
    <g transform="translate(24 13)">
      <Sheet width={72} picture={<Leaf />} />
      {[0, 1, 2].flatMap((row) => [0, 1, 2, 3, 4].map((column) => (
        <Day key={`${row} ${column}`} {...at(row, column)} size={11} isRight={row === found.row && column === found.column}>{n(row * 7 + column + 6)}</Day>
      )))}
      <RedRing {...at(found.row, found.column)} r={8.4} />
    </g>
  );
}

/** From today to the party, day by day. */
function Count() {
  const { n, dir } = useLocale();
  const way = dir === 'rtl' ? -1 : 1;
  const xs = [-30, -10, 10, 30].map((x) => 60 + way * x);
  return (
    <g>
      <rect x="15" y="39" width="90" height="29" rx="9" fill="#1E2A5A" opacity=".22" />
      <rect x="15" y="36.5" width="90" height="28.5" rx="9" fill="#8F9FD2" />
      <rect x="15" y="34.5" width="90" height="28.5" rx="9" fill="url(#cvr-cal-page)" />
      {xs.map((x, i) => <Day key={x} x={x} y={48.5} size={16}>{i < 3 && n(4 + i)}</Day>)}
      {[0, 1, 2].map((i) => (
        <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M${xs[i] + way * 2} 34Q${(xs[i] + xs[i + 1]) / 2} 17 ${xs[i + 1] - way * 2} 33`} stroke="#FFF" strokeWidth="5.5" />
          <path d={`M${xs[i] + way * 2} 34Q${(xs[i] + xs[i + 1]) / 2} 17 ${xs[i + 1] - way * 2} 33M${xs[i + 1] - way * 6.5} 31 ${xs[i + 1] - way * 2} 33 ${xs[i + 1] - way * 1.2} 28`} stroke="#7C4DF0" strokeWidth="2.6" />
        </g>
      ))}
      <RedRing x={xs[0]} y={48.5} r={11} />
      <g transform={`translate(${xs[3]} 47)`}>
        <ellipse cy="10.5" rx="12" ry="2.6" fill="#B9C7EC" />
        <path d="M-9.5-1V8.5Q0 12 9.5 8.5V-1Z" fill="#FF8FBC" />
        <path d="M-9.5 3.5Q0 7 9.5 3.5V8.5Q0 12-9.5 8.5Z" fill="#C9447F" opacity=".35" />
        <path d="M-9.5-1.5A9.5 3 0 0 1 9.5-1.5V1Q8 4.5 6 1.7 4 6 1.5 2.5-1 6.5-3.5 2.2-6 5-7.5 1.5-9.5 2.5-9.5-1.5Z" fill="#FFF6E4" />
        {[-4.5, 0, 4.5].map((x, i) => <g key={x} transform={`translate(${x} ${i === 1 ? -2 : -2.6})`}><path d="M0 0V-6" stroke={['#2F6AF0', '#F4525C', '#36A85A'][i]} strokeWidth="1.9" strokeLinecap="round" /><path d="M0-11.5Q2.6-7.5 0-7Q-2.6-7.5 0-11.5Z" fill="#FFB21F" /></g>)}
      </g>
    </g>
  );
}

const SEASONS = [
  { color: '#6FA0FF', deep: '#1E3F9E', ground: '#E0EBFF', picture: <Flake /> },
  { color: '#8ED964', deep: '#23865A', ground: '#E9F8DA', picture: <Flower /> },
  { color: '#FFD04A', deep: '#D97A10', ground: '#FFF6D6', picture: <Sun /> },
  { color: '#FF9D55', deep: '#B5460F', ground: '#FFEBD9', picture: <Leaf /> },
];
const RADIUS = 23;
const at = (turn: number, radius: number) => `${(60 + Math.sin(turn * 2 * Math.PI) * radius).toFixed(2)} ${(40 - Math.cos(turn * 2 * Math.PI) * radius).toFixed(2)}`;

/** The four seasons around the year. */
const Year = () => (
  <g>
    <circle cx="60" cy="43" r={RADIUS} fill="none" stroke="#1E2A5A" strokeWidth="14" opacity=".22" />
    {SEASONS.map(({ deep }, i) => <path key={deep} d={`M${at(i / 4 - 0.125, RADIUS)}A${RADIUS} ${RADIUS} 0 0 1 ${at(i / 4 + 0.126, RADIUS)}`} stroke={deep} strokeWidth="13" fill="none" transform="translate(0 2)" />)}
    {SEASONS.map(({ color }, i) => <path key={color} d={`M${at(i / 4 - 0.125, RADIUS)}A${RADIUS} ${RADIUS} 0 0 1 ${at(i / 4 + 0.126, RADIUS)}`} stroke={color} strokeWidth="13" fill="none" />)}
    {SEASONS.map(({ ground, picture }, i) => (
      <g key={ground} transform={`translate(${at(i / 4, RADIUS)})`}>
        <circle cy="1.4" r="11" fill="#1E2A5A" opacity=".3" /><circle r="11" fill="#FFF" /><circle r="9.4" fill={ground} /><g transform="scale(1.45)">{picture}</g>
      </g>
    ))}
    <g fill="none" stroke="#FFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M55 44.5A6.5 6.5 0 1 1 65.6 43.5" /><path d="M67.8 39.8 65.6 43.8 61.6 41.8" /></g>
  </g>
);

const DRAWINGS: Record<string, () => ReactNode> = { find: Find, count: Count, year: Year };

function Cover({ config }: CoverProps) {
  const Drawing = DRAWINGS[config.mode] ?? Find;
  return <Look width={Drawing === Count ? 92 : 74}><Scene><Paints /><Drawing /></Scene></Look>;
}

export const cover: EngineCover = { icon: 'calendar', Cover };
