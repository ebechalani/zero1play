import type { CSSProperties, ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

const PAINTS = {
  white: ['#FFFFFF', '#FFFAF0', '#E9DDF8'],
  coral: ['#FFB9AE', '#FF6166', '#CC3458'],
  teal: ['#9CF0E4', '#1FBDAC', '#0B7C79'],
  purple: ['#D3C0FF', '#8F63F5', '#5B2FC4'],
  orange: ['#FFD3A6', '#FF9640', '#DE6420'],
  yellow: ['#FFF0BC', '#FBBF24', '#DE7415'],
} as const;
type Paint = keyof typeof PAINTS;

const Paints = () => (
  <defs>
    {Object.entries(PAINTS).map(([id, [light, base, deep]]) => (
      <radialGradient key={id} id={`cmc-${id}`} cx=".3" cy=".18" r="1">
        <stop offset="0" stopColor={light} />
        <stop offset=".5" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
    ))}
  </defs>
);

/** The hungry sign, with its corner at one side. */
function Creature({ x, y, size, opens }: { x: number; y: number; size: number; opens: 'left' | 'right' }) {
  const turn = opens === 'left' ? 25 : -25;
  const jaw = (
    <>
      <rect x="-46" y="-9" width="92" height="23" rx="11.5" fill="#A92B55" />
      <rect x="-46" y="-12" width="92" height="23" rx="11.5" fill="url(#cmc-coral)" />
    </>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <g transform={`translate(0 24) rotate(${-turn})`}>{jaw}</g>
      <g transform={`translate(0 -12) rotate(${turn})`}>
        {[-13, 13].map((eye) => <circle key={eye} cx={eye} cy="-14" r="12.5" fill="url(#cmc-coral)" />)}
        {jaw}
        <rect x="-38" y="-8.500" width="17" height="4.500" rx="2.200" fill="#FFF" opacity=".75" />
        {[-13, 13].map((eye) => (
          <g key={eye} transform={`translate(${eye} -14)`}>
            <circle r="8.800" fill="#FFF7F2" />
            <ellipse cx={opens === 'left' ? -2 : 2} rx="4.700" ry="5.600" fill="#1E2A5A" />
            <circle cx={opens === 'left' ? -3.600 : 0.400} cy="-2.200" r="1.700" fill="#FFF" />
          </g>
        ))}
      </g>
    </g>
  );
}

const Tray = ({ x, y, width, height, paint, deep }: { x: number; y: number; width: number; height: number; paint: Paint; deep: string }) => (
  <g>
    <rect x={x} y={y + 2.5} width={width} height={height} rx="7" fill={deep} />
    <rect x={x} y={y} width={width} height={height} rx="7" fill={`url(#cmc-${paint})`} />
    <rect x={x + 2.4} y={y + 2.4} width={width - 4.8} height={height - 4.8} rx="5" fill="url(#cmc-white)" />
  </g>
);

const Ball = ({ x, y, r, paint }: { x: number; y: number; r: number; paint: Paint }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={`url(#cmc-${paint})`} />
    <ellipse cx={-r * 0.35} cy={-r * 0.48} rx={r * 0.26} ry={r * 0.14} transform={`rotate(-34 ${-r * 0.35} ${-r * 0.48})`} fill="#FFF" opacity=".85" />
  </g>
);

/** Something of the library on the drawing of 120 x 80, also when the edges are cut off. The point is its middle. */
const At = ({ x, y, size, children }: { x: number; y: number; size: number; children: ReactNode }) => {
  const units = (value: number) => `${(value / 1.2).toFixed(2)}cqw`;
  const style: CSSProperties = { position: 'absolute', left: `calc(50% + ${units(x - 60 - size / 2)})`, top: `calc(50% + ${units(y - 40 - size / 2)})`, width: units(size), height: units(size) };
  return <span style={style}>{children}</span>;
};

const FEW = [[30, 34], [30, 52]];
const MANY = [[84, 27], [96, 27], [84, 41], [96, 41], [84, 55], [96, 55]];

/** Two big ones here, six small ones there. */
function MoreScene({ pictures: [small, big], show }: CoverProps) {
  return (
    <>
      <Scene>
        <Paints />
        <Tray x={13} y={16} width={34} height={50} paint="teal" deep="#0B7C79" />
        <Tray x={73} y={16} width={34} height={50} paint="purple" deep="#5B2FC4" />
        <Creature x={60} y={41} size={0.25} opens="right" />
        {!small && FEW.map(([x, y]) => <Ball key={y} x={x} y={y} r={8} paint="coral" />)}
        {!small && MANY.map(([x, y]) => <Ball key={`${x} ${y}`} x={x} y={y} r={5} paint="yellow" />)}
      </Scene>
      {small && FEW.map(([x, y]) => <At key={y} x={x} y={y} size={19}>{show(big ?? small)}</At>)}
      {small && MANY.map(([x, y]) => <At key={`${x} ${y}`} x={x} y={y} size={12}>{show(small)}</At>)}
    </>
  );
}

function SignScene() {
  const { n } = useLocale();
  const number = (x: number, value: number) => (
    <text x={x} y="51" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize="28" fill="#1E2A5A">{n(value)}</text>
  );
  return (
    <Scene>
      <Paints />
      <Tray x={11} y={21} width={29} height={41} paint="teal" deep="#0B7C79" />
      <Tray x={80} y={21} width={29} height={41} paint="purple" deep="#5B2FC4" />
      {number(25.5, 7)}
      {number(94.5, 3)}
      <Creature x={60} y={41} size={0.4} opens="left" />
    </Scene>
  );
}

const Door = ({ x, paint, deep, leaf, dots }: { x: number; paint: Paint; deep: string; leaf: Paint; dots: [number, number, string][] }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-19 69V32a19 19 0 0 1 38 0V69Z" fill={deep} />
    <path d="M-19 67V30a19 19 0 0 1 38 0V67Z" fill={`url(#cmc-${paint})`} />
    <rect x="-12" y="17.500" width="24" height="15" rx="7.500" fill="#FFF" />
    {dots.map(([dx, dy, fill]) => <circle key={`${dx} ${dy}`} cx={dx} cy={25 + dy} r="2.700" fill={fill} />)}
    <path d="M-11.500 67V44a5 5 0 0 1 5-5H6.500a5 5 0 0 1 5 5V67Z" fill={deep} />
    <path d="M-10 67V44.500a4 4 0 0 1 4-4H-.4V67ZM10 67V44.500a4 4 0 0 0-4-4H.4V67Z" fill={`url(#cmc-${leaf})`} />
    <circle cx="-2.500" cy="54.500" r="1.200" fill={deep} /><circle cx="2.500" cy="54.500" r="1.200" fill={deep} />
  </g>
);

/** Two doors, and in front of them five who want to go in. */
function EvenScene({ pictures: [a], show }: CoverProps) {
  const crowd = [[51, 58], [51, 71], [63, 58], [63, 71], [74, 64.5]];
  return (
    <>
      <Scene>
        <Paints />
        <Door x={29} paint="teal" deep="#0B6470" leaf="yellow" dots={[[-5, -3.2, '#0B7C79'], [-5, 3.2, '#0B7C79'], [4, -3.2, '#0B7C79'], [4, 3.2, '#0B7C79']]} />
        <Door x={91} paint="orange" deep="#A9431A" leaf="purple" dots={[[-5, -3.2, '#DE6420'], [-5, 3.2, '#DE6420'], [4.5, 0, '#E0455A']]} />
        {!a && crowd.map(([x, y]) => <Ball key={`${x} ${y}`} x={x} y={y} r={5.4} paint="yellow" />)}
      </Scene>
      {a && crowd.map(([x, y]) => <At key={`${x} ${y}`} x={x} y={y} size={14}>{show(a)}</At>)}
    </>
  );
}

const Cover = (props: CoverProps) => {
  if (props.config.mode === 'sign') return <SignScene />;
  return props.config.mode === 'even' ? <EvenScene {...props} /> : <MoreScene {...props} />;
};

export const cover: EngineCover = { icon: 'compare', Cover };
