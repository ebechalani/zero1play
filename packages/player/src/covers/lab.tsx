import type { ReactNode } from 'react';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** Light from the upper left on everything. */
const Ball = ({ id, colors: [light, base, deep] }: { id: string; colors: [string, string, string] }) => (
  <radialGradient id={`zp-lab-${id}`} cx="0.32" cy="0.24" r="0.9">
    <stop offset="0" stopColor={light} />
    <stop offset="0.5" stopColor={base} />
    <stop offset="1" stopColor={deep} />
  </radialGradient>
);
const Down = ({ id, colors }: { id: string; colors: string[] }) => (
  <linearGradient id={`zp-lab-${id}`} x1="0" y1="0" x2="0" y2="1">
    {colors.map((color, i) => (
      <stop key={color} offset={i / (colors.length - 1)} stopColor={color} />
    ))}
  </linearGradient>
);
const fill = (id: string) => `url(#zp-lab-${id})`;
const Paints = () => (
  <defs>
    <Ball id="coral" colors={['#FFB3A9', '#FF6B6B', '#E0455A']} />
    <Ball id="yellow" colors={['#FFE08A', '#FBBF24', '#F08C1A']} />
    <Ball id="orange" colors={['#FFD0A1', '#FF9640', '#E66A1F']} />
    <Ball id="turquoise" colors={['#7DE8DA', '#14B8A6', '#0E8F86']} />
    <Ball id="blue" colors={['#93B8FF', '#2563EB', '#1B46B8']} />
    <Ball id="drop" colors={['#A6E8FF', '#3FA9F5', '#1C64D0']} />
    <Ball id="leaf" colors={['#B7E77B', '#5CC45A', '#2E9E5B']} />
    <Ball id="snow" colors={['#FFFFFF', '#F1F5FF', '#C3D0F0']} />
    <Ball id="rock" colors={['#C4BEF2', '#8F8AD0', '#5F5AA8']} />
    <Ball id="wall" colors={['#FFF1DC', '#FFD9A8', '#EBAE6E']} />
    <Down id="sky" colors={['#6CC3FB', '#CFEFFF']} />
    <Down id="dusk" colors={['#5A4FBE', '#E77FA8', '#FFC58A']} />
    <Down id="sea" colors={['#6ED0FA', '#288CE0', '#1E69C8']} />
    <Down id="earth" colors={['#A8A2E4', '#6A63B8']} />
  </defs>
);

const Backdrop = ({ sky }: { sky: 'sky' | 'dusk' }) => <rect x="-40" y="-20" width="200" height="120" fill={fill(sky)} />;
const Shine = ({ x, y, rx }: { x: number; y: number; rx: number }) => <ellipse cx={x} cy={y} rx={rx} ry={rx * 0.42} fill="#fff" opacity="0.78" transform={`rotate(-30 ${x} ${y})`} />;
const Face = ({ x = 0, y = 0, size = 1 }: { x?: number; y?: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <circle cx="-3" cy="-0.6" r="1.15" fill="#1E2A5A" />
    <circle cx="3" cy="-0.6" r="1.15" fill="#1E2A5A" />
    <path d="M-2 1.8 Q0 4 2 1.8" fill="none" stroke="#1E2A5A" strokeWidth="1.1" strokeLinecap="round" />
    <ellipse cx="-5.2" cy="1.8" rx="1.3" ry="0.9" fill="#FF6B8B" opacity="0.55" />
    <ellipse cx="5.2" cy="1.8" rx="1.3" ry="0.9" fill="#FF6B8B" opacity="0.55" />
  </g>
);
const Cloud = ({ x, y, size, children }: { x: number; y: number; size: number; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-11 7 A6 6 0 0 1 -11 -4.4 A7.4 7.4 0 0 1 1 -8.4 A6.6 6.6 0 0 1 11 -3.4 A5.4 5.4 0 0 1 11 7 Z" fill={fill('snow')} />
    <Shine x={-5} y={-5} rx={2.6} />
    {children}
  </g>
);
const Sun = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    {Array.from({ length: 10 }, (_, i) => (
      <rect key={i} x="-1.2" y="-14" width="2.4" height="4.4" rx="1.2" fill="#FFD75E" transform={`rotate(${i * 36})`} />
    ))}
    <circle r="8.4" fill={fill('yellow')} />
    <Face y={0.6} />
    <Shine x={-3.4} y={-4.8} rx={1.9} />
  </g>
);

const Water = () => (
  <Scene>
    <Paints />
    <Backdrop sky="sky" />
    <path d="M62 66 C76 60 82 34 90 21 Q95 14 100 21 C108 34 116 58 160 66 Z" fill={fill('rock')} />
    <path d="M82.4 35 C86 28 88 24 90 21 Q95 14 100 21 C102 24 105 29 108.4 35.6 q-4 4 -7 0 q-3 5.6 -6.6 0.6 q-3.6 5.4 -7 -0.4 q-3 2 -5.4 -0.8 Z" fill={fill('snow')} />
    <path d="M97 38 C90 45 101 50 92 57 S84 64 80 68" fill="none" stroke="#1F9FE0" strokeWidth="6" strokeLinecap="round" />
    <path d="M97 38 C90 45 101 50 92 57 S84 64 80 68" fill="none" stroke="#A6EBFF" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="4 5" />
    <path d="M46 100 C52 74 66 62 92 63 S130 58 160 60 V100 Z" fill={fill('leaf')} />
    <path d="M97 38 C90 45 101 50 92 57 S80 66 60 72" fill="none" stroke="#3FB0EE" strokeWidth="5.4" strokeLinecap="round" />
    <path d="M-40 63 q5 -4 10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 q3 10 -8 40 H-40 Z" fill={fill('sea')} />
    <Sun x={20} y={18} size={1.12} />
    <Cloud x={68} y={18} size={1.1}>
      <Face y={0.6} />
    </Cloud>
    <g stroke="#2F7FE0" strokeWidth="1.9" strokeLinecap="round">
      <path d="M60 31 l-1.4 4.6 M67 32 l-1.4 4.6 M74 31 l-1.4 4.6 M63.4 40 l-1.4 4.6 M70.4 40.6 l-1.4 4.6" />
    </g>
    <g transform="translate(37 50) scale(1.72)">
      <path d="M0 -13 C3.4 -7.4 8.6 -3.4 8.6 2.4 A8.6 8.6 0 0 1 -8.6 2.4 C-8.6 -3.4 -3.4 -7.4 0 -13 Z" fill={fill('drop')} stroke="#fff" strokeWidth="1.5" />
      <Face y={2.4} size={1.05} />
      <Shine x={-3.4} y={-3.6} rx={2} />
    </g>
  </Scene>
);

const Lock = () => (
  <Scene>
    <Paints />
    <Backdrop sky="sky" />
    <Cloud x={24} y={14} size={0.7} />
    <Cloud x={104} y={11} size={0.55} />
    <ellipse cx="6" cy="62" rx="34" ry="20" fill="#A9DDB0" />
    <path d="M-40 54 H34 V100 H-40 Z M82 32 H160 V100 H82 Z" fill={fill('leaf')} />
    <g transform="translate(102 33)">
      <rect x="-7" y="-10" width="14" height="10.6" rx="2" fill={fill('wall')} />
      <path d="M-9.4 -8.6 Q-9.4 -10 -8.2 -11 L-1.4 -16 Q0 -17 1.4 -16 L8.2 -11 Q9.4 -10 9.4 -8.6 Z" fill={fill('coral')} />
      <rect x="-1.8" y="-5.6" width="3.6" height="6.2" rx="1.8" fill={fill('blue')} />
    </g>
    <rect x="32" y="27" width="52" height="50" fill="#EADFD6" />
    <g fill="#fff" opacity="0.6">
      <rect x="40" y="33" width="8" height="3.6" rx="1.6" />
      <rect x="66" y="34" width="8" height="3.6" rx="1.6" />
    </g>
    <path d="M-40 60 H33 V74 H-40 Z M83 38 H160 V50 H83 Z" fill={fill('sea')} />
    <path d="M-40 73 H84 V49 H160 V100 H-40 Z" fill={fill('earth')} />
    <g transform="translate(58 36) scale(1.72)">
      <rect x="-9.6" y="-11" width="4" height="8" rx="1.6" fill={fill('snow')} />
      <rect x="-9.6" y="-9.6" width="4" height="2.4" fill="#FF6B6B" />
      <rect x="-5" y="-8" width="9.4" height="6" rx="2.2" fill={fill('snow')} />
      <circle cy="-11" r="4.6" fill={fill('orange')} />
      <Face y={-10.4} size={0.72} />
      <path d="M-4.5 -12.8 Q-3.9 -17 0 -17 T4.5 -12.8 Q0 -14.4 -4.5 -12.8 Z" fill={fill('blue')} />
      <path d="M-13 -3.4 Q-13 -4.4 -12 -4.4 H12.4 Q13.6 -4.2 13.2 -3 C12.4 1.2 10 4 6 4 H-7.6 C-11 4 -12.8 1 -13 -3.4 Z" fill={fill('coral')} />
      <path d="M-12.8 -2.4 Q0 -0.8 13 -2.4" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </g>
    <path d="M33 39 q3 -2.4 6.2 0 t6.2 0 t6.2 0 t6.2 0 t6.2 0 t6.2 0 t6.2 0 t6.2 0 V74 H33 Z" fill={fill('sea')} opacity="0.9" />
    <path d="M58 68 V54 M52 59 L58 52 L64 59" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    {[33, 83].map((x, i) => (
      <g key={x}>
        <rect x={x - 3} y="24" width="6" height={i ? 27 : 51} rx="2.4" fill={fill('coral')} />
        <path d={i ? `M${x - 3} 40 h6 M${x - 3} 47 h6` : `M${x - 3} 40 h6 M${x - 3} 52 h6 M${x - 3} 64 h6`} stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx={x} cy="22" r="6" fill={fill(i ? 'leaf' : 'yellow')} />
        <Shine x={x - 2} y={19.6} rx={1.6} />
      </g>
    ))}
  </Scene>
);

const Energy = () => (
  <Scene>
    <Paints />
    <Backdrop sky="dusk" />
    <g fill="#fff">
      <circle cx="12" cy="8" r="0.9" />
      <circle cx="58" cy="7" r="0.7" />
      <circle cx="108" cy="12" r="0.9" />
      <circle cx="74" cy="15" r="0.6" />
    </g>
    <ellipse cx="96" cy="70" rx="60" ry="24" fill="#6FAE96" />
    <path d="M-40 60 Q0 50 40 57 T110 57 T160 54 V100 H-40 Z" fill={fill('leaf')} />
    <path d="M29 68 H67 Q71 68 71 64 V61" fill="none" stroke="#26346F" strokeWidth="3" strokeLinecap="round" />
    <path d="M36 68 H66" fill="none" stroke="#FFE24D" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.1 7" />
    <path d="M26.6 28 H31.4 L34 69 Q29 72 24 69 Z" fill={fill('snow')} />
    <g transform="translate(29 28)">
      {[14, 134, 254].map((turn) => (
        <path key={turn} d="M-2.6 0 C-4.8 -11 -2.6 -23 0.6 -25 C3.8 -21 4 -8 2.6 0 Z" fill={fill('coral')} transform={`rotate(${turn})`} />
      ))}
      <circle r="4.6" fill={fill('yellow')} />
      <Shine x={-1.4} y={-1.8} rx={1.4} />
    </g>
    {([[71, 50, 1.2, 'turquoise'], [95, 47, 1.55, 'coral']] as const).map(([x, y, size, roof]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
        <circle cy="2" r="13" fill="#FFE98A" opacity="0.28" />
        <rect x="-8" y="-3" width="16" height="13" rx="2.6" fill={fill('wall')} />
        <path d="M-10.4 -1.6 Q-10.6 -3 -9.4 -3.8 L-1.4 -10 Q0 -11 1.4 -10 L9.4 -3.8 Q10.6 -3 10.4 -1.6 Z" fill={fill(roof)} />
        <rect x="-6" y="0" width="4.6" height="5" rx="1.6" fill="#FFE24D" />
        <rect x="1.4" y="0" width="4.6" height="5" rx="1.6" fill="#FFE24D" />
        <path d="M-3.7 0.4 V4.8 M-5.8 2.5 H-1.6 M3.7 0.4 V4.8 M1.6 2.5 H5.8" stroke="#fff" strokeWidth="0.7" />
        <Shine x={-4} y={-5.6} rx={1.8} />
      </g>
    ))}
    <Sun x={63} y={20} size={0.86} />
  </Scene>
);

const SCENES = { water: Water, lock: Lock, energy: Energy };

/** The drop and the sky, the boat, and the windmill with the houses. */
const LOOKS = new Map([[Water, { x: 52, y: 41, width: 80 }], [Energy, { x: 53, y: 40, width: 88 }]]);

function Cover({ config }: CoverProps) {
  const Drawing = SCENES[config.scene as keyof typeof SCENES] ?? Water;
  return <Look {...LOOKS.get(Drawing)}><Drawing /></Look>;
}

export const cover: EngineCover = { icon: 'lab', Cover };
