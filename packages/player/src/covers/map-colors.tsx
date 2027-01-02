import type { ReactNode } from 'react';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const COLOURS = {
  coral: ['#ffb3a9', '#ff6b6b', '#e0455a'], yellow: ['#ffe694', '#fcc42e', '#f08c1a'], leaf: ['#bdea82', '#62c95c', '#2e9e5b'], blue: ['#a5cbff', '#4a8df8', '#1f5bd6'],
  snow: ['#ffffff', '#fbf5ea', '#e9dcc6'], glass: ['#ffffff', '#c9d5f6', '#7c8cc8'], sea: ['#a5f0ee', '#52c8e4', '#1f86cf'], night: ['#4a60c4', '#2a3786', '#1a2260'],
} as const;
type Colour = keyof typeof COLOURS;

const Paints = () => (
  <defs>
    {Object.entries(COLOURS).map(([name, [light, base, deep]]) => (
      <linearGradient key={name} id={`mcc-${name}`} x1="0.12" y1="0" x2="0.88" y2="1">
        <stop offset="0" stopColor={light} />
        <stop offset="0.45" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </linearGradient>
    ))}
  </defs>
);
const fill = (colour: Colour) => `url(#mcc-${colour})`;

const Tree = () => (
  <>
    <rect x="-1.3" y="0" width="2.6" height="7" rx="1.3" fill="#8e5a34" />
    <circle cy="-2.4" r="5.4" fill="#1b7a4a" />
    <path d="M-3.2-3.6Q-2.6-5.8-0.6-6.2" fill="none" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
  </>
);
const Flower = () => (
  <>
    {[0, 60, 120, 180, 240, 300].map((angle) => <ellipse key={angle} cy="-3.6" rx="2.3" ry="2.9" fill="#fff" transform={`rotate(${angle})`} />)}
    <circle r="2.7" fill="#f08c1a" />
  </>
);
const House = () => (
  <>
    <rect x="-4.6" y="-2" width="9.2" height="8" rx="1.8" fill="#fff1da" />
    <path d="M-5.6-1L0-6.4L5.6-1Z" fill="#a92b55" stroke="#a92b55" strokeWidth="1.6" strokeLinejoin="round" />
    <rect x="-1.4" y="1.4" width="2.8" height="4.6" rx="1.4" fill="#c98a4b" />
  </>
);
const Boat = () => (
  <>
    <path d="M-1-6.6V1.4H-5Q-4-4-1-6.6ZM0.6-6.6Q4.6-3.4 5 1.4H0.6Z" fill="#fff" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
    <path d="M-6 3H6Q5.4 6 3 6H-3Q-5.4 6-6 3Z" fill="#e0455a" stroke="#e0455a" strokeWidth="1.4" strokeLinejoin="round" />
  </>
);
const TOYS: Partial<Record<Colour, () => ReactNode>> = { leaf: Tree, yellow: Flower, coral: House, blue: Boat };
const Toy = ({ colour, x, y, size = 1 }: { colour: Colour; x: number; y: number; size?: number }) => {
  const Drawing = TOYS[colour];
  return Drawing && <g transform={`translate(${x} ${y}) scale(${size})`}><Drawing /></g>;
};

/** Coast and borders of a small island. Every region is closed under the lines of its neighbours. */
const COAST = 'M31 21C38 11 50 15 58 13C68 9 82 11 88 19C96 27 98 36 95 46C94 56 86 66 75 66C66 69 58 65 49 67C38 69 27 63 25 53C21 43 24 31 31 21Z';
const REGIONS: { colour: Colour; line: string; at: [number, number] }[] = [
  { colour: 'yellow', line: 'M31 21C38 11 50 15 58 13L60 30L45 37L24 40Q24 30 31 21Z', at: [42, 26] },
  { colour: 'leaf', line: 'M58 13C68 9 82 11 88 19C96 27 98 36 95 46L78 41L60 30Z', at: [78, 27] },
  { colour: 'snow', line: 'M60 30L78 41L73 52L55 53L45 37Z', at: [61, 42] },
  { colour: 'coral', line: 'M24 40L45 37L55 53L49 67C38 69 27 63 25 53Q23 47 24 40Z', at: [38, 53] },
  { colour: 'blue', line: 'M95 46C94 56 86 66 75 66C66 69 58 65 49 67L55 53L73 52L78 41Z', at: [76, 58] },
];
const BORDERS = 'M58 13Q58 22 60 30Q52 32 45 37Q35 40 24 40M60 30Q70 34 78 41Q86 45 95 46M78 41Q74 46 73 52Q64 54 55 53Q50 44 45 37M55 53Q50 60 49 67';

/** For whoever has to think ahead, the island lies the other way round and has other neighbours. */
const TRADED: Partial<Record<Colour, Colour>> = { yellow: 'blue', blue: 'leaf', leaf: 'coral', coral: 'yellow' };

const Island = ({ isTraded }: { isTraded: boolean }) => {
  const traded = (colour: Colour) => (isTraded && TRADED[colour]) || colour;
  return (
  <>
    <g strokeLinejoin="round" transform={isTraded ? 'matrix(-1 0 0 1 120 0)' : undefined}>
      <path d={COAST} fill="#1e2a5a" stroke="#1e2a5a" strokeWidth="9" opacity="0.18" transform="translate(1.5 5)" />
      <path d={COAST} fill="none" stroke={fill('sea')} strokeWidth="13" />
      <path d={COAST} fill="#c98a4b" stroke="#c98a4b" strokeWidth="5.4" transform="translate(0 2)" />
      <path d={COAST} fill="#ffe9c2" stroke="#ffe9c2" strokeWidth="5.4" />
      <clipPath id="mcc-coast"><path d={COAST} /></clipPath>
      <g clipPath="url(#mcc-coast)">{REGIONS.map(({ colour, line }) => <path key={colour} d={line} fill={fill(traded(colour))} stroke={fill(traded(colour))} strokeWidth="2" />)}</g>
      <path d={BORDERS} fill="none" stroke="#cf9f63" strokeWidth="2.6" strokeLinecap="round" />
      <path d={BORDERS} fill="none" stroke="#fff4dc" strokeWidth="1.6" strokeLinecap="round" />
    </g>
    {REGIONS.map(({ colour, at: [x, y] }) => <Toy key={colour} colour={traded(colour)} x={isTraded ? 120 - x : x} y={y} size={1.1} />)}
    {/* The next drop is on its way. */}
    <g transform={`translate(${isTraded ? 58 : 62} 38) rotate(${isTraded ? -8 : 8})`}>
      <path d="M0-15C4-8 10.5-3 10.5 4A10.5 10.5 0 0 1-10.5 4C-10.5-3-4-8 0-15Z" fill="#6938d9" transform="translate(0.6 1.6)" opacity="0.6" />
      <path d="M0-15C4-8 10.5-3 10.5 4A10.5 10.5 0 0 1-10.5 4C-10.5-3-4-8 0-15Z" fill="#9a6ff8" />
      <path d="M-6 4Q-6 0-3.4-3" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
    </g>
  </>
  );
};

const LAMPS: { colour: Colour; at: [number, number] }[] = [
  { colour: 'yellow', at: [37, 25] }, { colour: 'blue', at: [62, 23] }, { colour: 'glass', at: [86, 31] },
  { colour: 'coral', at: [46, 54] }, { colour: 'leaf', at: [72, 55] },
];
const ROPES = 'M37 25Q50 29 62 23M62 23Q75 31 86 31M37 25Q40 42 46 54M62 23Q56 42 46 54M62 23Q68 42 72 55M46 54Q59 61 72 55M86 31Q80 46 72 55';
const Lamps = () => (
  <>
    <rect x="20" y="12" width="82" height="60" rx="13" fill="#1e2a5a" opacity="0.22" />
    <rect x="19" y="8.4" width="82" height="60" rx="13" fill="#6f86c4" />
    <rect x="19" y="7" width="82" height="60" rx="13" fill="#eef3ff" />
    <rect x="21.4" y="9.4" width="77.2" height="55.2" rx="11" fill={fill('night')} />
    {[[28, 40], [50, 15], [92, 17], [30, 58], [90, 56], [59, 41]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.8" fill="#fff" opacity="0.8" />)}
    <g fill="none" strokeLinecap="round">
      <path d={ROPES} stroke="#8e5a34" strokeWidth="2.8" />
      <path d={ROPES} stroke="#ffd98a" strokeWidth="1.5" />
    </g>
    {LAMPS.map(({ colour, at: [x, y] }) => (
      <g key={colour} transform={`translate(${x} ${y})`}>
        {colour !== 'glass' && <circle r="13.4" fill={COLOURS[colour][0]} opacity="0.3" />}
        <rect x="-3" y="-12.4" width="6" height="4.4" rx="1.8" fill="#e09a2c" />
        <circle r="9.8" fill={fill(colour)} />
        <Toy colour={colour} x={0} y={0.4} size={0.92} />
        <path d="M-6.4-3Q-5-6.4-1.8-7.4" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
      </g>
    ))}
  </>
);

const Cover = ({ config }: CoverProps) => (
  <Look width={80}>
    <Scene>
      <Paints />
      {config.form === 'net' ? <Lamps /> : <Island isTraded={config.levels?.[1]?.colours !== 'spare'} />}
    </Scene>
  </Look>
);

export const cover: EngineCover = { icon: 'map-colors', Cover };
