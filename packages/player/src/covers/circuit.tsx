import type { ReactNode } from 'react';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

const Paints = () => (
  <defs>
    <linearGradient id="circuit-cover-board" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#4a53a4" />
      <stop offset="1" stopColor="#232862" />
    </linearGradient>
    <radialGradient id="circuit-cover-glow">
      <stop offset="0" stopColor="#fff3b8" stopOpacity="0.95" />
      <stop offset="0.4" stopColor="#ffd85a" stopOpacity="0.5" />
      <stop offset="1" stopColor="#ffb92e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="circuit-cover-glass" cx="0.36" cy="0.28" r="0.85">
      <stop offset="0" stopColor="#ffffff" />
      <stop offset="0.45" stopColor="#ffe98a" />
      <stop offset="1" stopColor="#f59b1c" />
    </radialGradient>
    <linearGradient id="circuit-cover-snow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ffffff" />
      <stop offset="1" stopColor="#a3b2df" />
    </linearGradient>
    <linearGradient id="circuit-cover-green" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#a5e37a" />
      <stop offset="1" stopColor="#3f9e4a" />
    </linearGradient>
    <linearGradient id="circuit-cover-red" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffb3a9" />
      <stop offset="1" stopColor="#e24a5e" />
    </linearGradient>
    <linearGradient id="circuit-cover-door" x1="0" y1="0" x2="1" y2="0.6">
      <stop offset="0" stopColor="#93b8ff" />
      <stop offset="0.5" stopColor="#2f6bf0" />
      <stop offset="1" stopColor="#1b46b8" />
    </linearGradient>
  </defs>
);

/** Lies like a board on a table, with studs in rows. */
const Board = ({ x, y, width, height, studs = [], children }: { x: number; y: number; width: number; height: number; studs?: number[][]; children: ReactNode }) => (
  <>
    <rect x={x} y={y + 3} width={width} height={height} rx="8" fill="#1a1e4e" />
    <rect x={x} y={y} width={width} height={height} rx="8" fill="#5560b4" />
    <rect x={x + 1.4} y={y + 1.4} width={width - 2.8} height={height - 2.8} rx="6.8" fill="url(#circuit-cover-board)" />
    {studs.map(([cx, cy]) => (
      <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r="2" fill="#6d78c8" />
    ))}
    {children}
  </>
);

/** A cable, with current in it or without. */
const Cable = ({ d, tone = 'blue', isLive = true }: { d: string; tone?: 'blue' | 'orange'; isLive?: boolean }) => (
  <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={d} stroke={tone === 'blue' ? '#1b46b8' : '#b94a0e'} strokeWidth="4.8" />
    <path d={d} stroke={tone === 'blue' ? '#4a83f7' : '#ff9640'} strokeWidth="3.6" />
    {isLive && <path d={d} stroke="#fff2a8" strokeWidth="1.9" strokeDasharray="0.01 5" />}
  </g>
);

const Lamp = ({ x, y, size = 1, isAsleep = false }: { x: number; y: number; size?: number; isAsleep?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    {!isAsleep && <circle cy="-1" r="25" fill="url(#circuit-cover-glow)" />}
    <path d="M-4 9V6Q-10 2 -10 -5a10 10 0 0 1 20 0Q10 2 4 6V9Z" fill={isAsleep ? 'url(#circuit-cover-snow)' : 'url(#circuit-cover-glass)'} />
    <path d="M-4 8H4V12Q4 14 0 14T-4 12Z" fill="#8b99c9" />
    <path d="M-4 10.5H4" stroke="#5b699f" strokeWidth="1.2" />
    {isAsleep ? (
      <path d="M-5.4 -4.6q1.9 1.7 3.8 0M1.6 -4.6q1.9 1.7 3.8 0M-1.6 -0.4h3.2" fill="none" stroke="#1e2a5a" strokeWidth="1.2" strokeLinecap="round" />
    ) : (
      <>
        <circle cx="-3.4" cy="-4.5" r="1.3" fill="#1e2a5a" />
        <circle cx="3.4" cy="-4.5" r="1.3" fill="#1e2a5a" />
        <path d="M-2.4 -1.6Q0 0.8 2.4 -1.6" fill="none" stroke="#1e2a5a" strokeWidth="1.2" strokeLinecap="round" />
      </>
    )}
  </g>
);

const Battery = ({ x, y, tilt = 0 }: { x: number; y: number; tilt?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <rect x="11" y="-2.6" width="4" height="5.2" rx="1.2" fill="url(#circuit-cover-snow)" />
    <path d="M-7.5 -6.5H5V6.500H-7.5A5 5 0 0 1 -12.5 1.5V-1.5A5 5 0 0 1 -7.5 -6.5Z" fill="url(#circuit-cover-green)" />
    <path d="M5 -6.500H8.500A4 4 0 0 1 12.5 -2.500V2.500A4 4 0 0 1 8.5 6.500H5Z" fill="url(#circuit-cover-red)" />
    <path d="M7 0H10.600M8.8 -1.800V1.800M-10.3 0H-7" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx="-3.8" cy="-1" r="1" fill="#1e2a5a" />
    <circle cx="1.4" cy="-1" r="1" fill="#1e2a5a" />
    <path d="M-2.7 1.400Q-1.2 3 0.3 1.4" fill="none" stroke="#1e2a5a" strokeWidth="0.9" strokeLinecap="round" />
  </g>
);

const Switch = ({ x, y, isOn }: { x: number; y: number; isOn: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-10" y="-5" width="20" height="12" rx="6" fill="#141845" />
    <rect x="-10" y="-6" width="20" height="12" rx="6" fill={isOn ? '#2fb36b' : '#6c7bb4'} />
    <circle cx={isOn ? 4 : -4} r="5.2" fill="url(#circuit-cover-snow)" />
    {isOn ? <rect x="2.9" y="-2.8" width="2.2" height="5.6" rx="1.1" fill="#e07c12" /> : <circle cx="-4" r="2" fill="none" stroke="#7f8ec6" strokeWidth="1.2" />}
  </g>
);

const Fan = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="11" cy="1" fill="#1a1e4e" />
    <circle r="11" fill="url(#circuit-cover-snow)" />
    {[0, 120, 240].map((turn) => (
      <path key={turn} d="M0 0Q-6.5 -4 -3.5 -9.300Q3 -9.3 0 0Z" fill="#14b8a6" stroke="#0d8478" strokeWidth="0.5" transform={`rotate(${turn})`} />
    ))}
    <circle r="2" fill="#fbbf24" />
  </g>
);

/** The lamp sleeps, because one piece is missing. Here it comes. */
const Loop = () => (
  <Board x={16} y={9} width={88} height={60} studs={[[60, 39], [38, 39], [82, 39]]}>
    <Cable d="M48 60H28V20H60M60 20H92V29M92 51V60H74" isLive={false} />
    <rect x="83" y="31" width="18" height="18" rx="6" fill="#fbbf24" fillOpacity="0.25" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 2.6" />
    <Cable d="M96 33L87 46" tone="orange" isLive={false} />
    <Lamp x={60} y={22} size={1.2} isAsleep />
    <Battery x={60} y={60} />
  </Board>
);

/** One switch for two lamps side by side. */
const Lamps = () => (
  <Board x={12} y={8} width={96} height={62}>
    <Cable d="M28 40V18H92V60H28V40M61 18V60" />
    <Battery x={28} y={38} tilt={-90} />
    <Lamp x={61} y={37} size={1.05} />
    <Lamp x={92} y={37} size={1.05} />
    <Switch x={45} y={60} isOn />
  </Board>
);

const Doors = () => (
  <Board x={8} y={10} width={104} height={60}>
    <Cable d="M24 26H36V34H50M24 54H36V46H50M70 40H94" />
    <path d="M45 64V38a15 15 0 0 1 30 0V64Z" fill="url(#circuit-cover-snow)" />
    <path d="M49 64V38a11 11 0 0 1 22 0V64Z" fill="#ffd85a" />
    <path d="M49 50V38a11 11 0 0 1 22 0V50Z" fill="url(#circuit-cover-door)" />
    {[56, 64].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy="39.5" rx="2.7" ry="3.3" fill="#fff" />
        <ellipse cx={x} cy="40" rx="1.4" ry="1.9" fill="#1e2a5a" />
      </g>
    ))}
    <path d="M57 45Q60 47.5 63 45" fill="none" stroke="#1e2a5a" strokeWidth="1.2" strokeLinecap="round" />
    <rect x="52" y="13" width="16" height="10" rx="4" fill="#fff" />
    <rect x="56" y="15.2" width="2.2" height="5.6" rx="1.1" fill="#fbbf24" />
    <rect x="61.8" y="15.2" width="2.2" height="5.6" rx="1.1" fill="#fbbf24" />
    <Switch x={24} y={26} isOn />
    <Switch x={24} y={54} isOn />
    <Lamp x={95} y={38} size={0.95} />
  </Board>
);

/** Two ways for the current, with orange cables, like everything that children lay themselves. */
const Workshop = () => (
  <Board x={12} y={7} width={96} height={64} studs={[[42, 20], [78, 20]]}>
    <Cable d="M24 58V20H96V58H24M24 39H96" tone="orange" />
    <Lamp x={60} y={18} size={0.85} />
    <Fan x={60} y={41} />
    <Battery x={42} y={58} />
    <Switch x={78} y={58} isOn />
  </Board>
);

function Cover({ config }: CoverProps) {
  const { mode, levels } = config as { mode?: string; levels?: Record<number, { tasks?: string[] }> };
  /** A game that begins with a switch shows one. */
  const light = levels?.[1]?.tasks?.includes('switch') ? <Lamps /> : <Loop />;
  return (
    <Scene>
      <Paints />
      {mode === 'gates' ? <Doors /> : mode === 'free' ? <Workshop /> : light}
    </Scene>
  );
}

export const cover: EngineCover = { icon: 'circuit', Cover };
