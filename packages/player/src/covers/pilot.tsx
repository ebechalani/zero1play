import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** Light from the upper left on every ball. */
const Ball = ({ id, colors: [light, base, deep] }: { id: string; colors: [string, string, string] }) => (
  <radialGradient id={`zp-pilot-${id}`} cx="0.32" cy="0.24" r="0.85">
    <stop offset="0" stopColor={light} />
    <stop offset="0.5" stopColor={base} />
    <stop offset="1" stopColor={deep} />
  </radialGradient>
);
const fill = (id: string) => `url(#zp-pilot-${id})`;
const Paints = () => (
  <defs>
    <Ball id="coral" colors={['#FFB3A9', '#FF6B6B', '#E0455A']} />
    <Ball id="yellow" colors={['#FFE08A', '#FBBF24', '#F08C1A']} />
    <Ball id="orange" colors={['#FFD0A1', '#FF9640', '#E66A1F']} />
    <Ball id="turquoise" colors={['#7DE8DA', '#14B8A6', '#0E8F86']} />
    <Ball id="purple" colors={['#CDB8FF', '#8B5CF6', '#6938D9']} />
    <Ball id="blue" colors={['#93B8FF', '#2563EB', '#1B46B8']} />
    <Ball id="leaf" colors={['#B7E77B', '#5CC45A', '#2E9E5B']} />
    <Ball id="snow" colors={['#FFFFFF', '#F1F5FF', '#BECBEE']} />
    <Ball id="moon" colors={['#F4F6FF', '#B9C3EA', '#7F8BC6']} />
    <Ball id="ink" colors={['#4B5EA8', '#26346F', '#141C44']} />
    <linearGradient id="zp-pilot-space" gradientUnits="userSpaceOnUse" x1="0" y1="-20" x2="0" y2="100">
      <stop offset="0" stopColor="#1A1F57" />
      <stop offset="1" stopColor="#4F49A4" />
    </linearGradient>
    <linearGradient id="zp-pilot-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#7BDFF0" />
      <stop offset="0.5" stopColor="#2A9FD6" />
      <stop offset="1" stopColor="#1C4FA8" />
    </linearGradient>
  </defs>
);

const STARS = [[8, 12], [22, 30], [36, 9], [52, 20], [70, 8], [96, 40], [110, 14], [14, 48], [104, 58], [44, 46], [84, 26], [62, 40]];
const Space = () => (
  <>
    <rect x="-40" y="-40" width="200" height="160" fill="url(#zp-pilot-space)" />
    {STARS.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={0.5 + (i % 3) * 0.25} fill={i % 4 ? '#fff' : '#FFE08A'} opacity="0.85" />
    ))}
  </>
);
const Smile = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`} fill="none" stroke="#7DE8DA" strokeWidth="1.6" strokeLinecap="round">
    <path d="M-5 -1.2 a1.8 1.8 0 0 1 3.4 0 M1.6 -1.2 a1.8 1.8 0 0 1 3.4 0" />
    <path d="M-3.4 2.4 Q0 6.4 3.4 2.4 Z" fill="#7DE8DA" />
  </g>
);
const Shine = ({ x, y, rx }: { x: number; y: number; rx: number }) => <ellipse cx={x} cy={y} rx={rx} ry={rx * 0.42} fill="#fff" opacity="0.75" transform={`rotate(-30 ${x} ${y})`} />;

const Landing = () => (
  <Scene>
    <Paints />
    <Space />
    <circle cx="97" cy="18" r="9" fill={fill('blue')} />
    <path d="M91 14 q2 -4 6 -4 q2 3 -1 4 q-2 3 -5 0 Z M98 19 q4 -3 6 0 q-1 5 -4 5 q-3 -2 -2 -5 Z" fill={fill('leaf')} />
    <path d="M-40 66 Q0 60 30 64 T90 64 T160 60 V100 H-40 Z" fill={fill('moon')} />
    <ellipse cx="22" cy="72" rx="8" ry="2.6" fill="#7F8BC6" opacity="0.5" />
    <ellipse cx="96" cy="74" rx="9" ry="2.8" fill="#7F8BC6" opacity="0.5" />
    <path d="M42 60 L38 12 H82 L78 60 Z" fill="#FFF0A8" opacity="0.18" />
    <rect x="38" y="60" width="44" height="6" rx="3" fill={fill('coral')} />
    <rect x="38" y="60" width="44" height="3" rx="1.5" fill="#fff" />
    <g transform="translate(60 27) scale(2.05)">
      <path d="M-3 7.6 C-4 11.4 -1.2 12.6 0 15.4 C1.2 12.6 4 11.4 3 7.6 Z" fill={fill('orange')} />
      <path d="M-3.8 5.6 L-5.8 9 M3.8 5.6 L5.8 9" stroke="#8593C4" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="-5.9" cy="9.6" r="2.1" fill={fill('yellow')} />
      <circle cx="5.9" cy="9.6" r="2.1" fill={fill('yellow')} />
      <circle cy="-6.4" r="1.1" fill={fill('yellow')} />
      <ellipse cy="1" rx="7" ry="6.4" fill={fill('coral')} />
      <ellipse cy="0.8" rx="5.2" ry="4.4" fill="#fff" opacity="0.94" />
      <ellipse cy="0.8" rx="4.4" ry="3.7" fill={fill('ink')} />
      <Smile x={0} y={0.4} size={0.56} />
      <Shine x={-4} y={-3.4} rx={1.5} />
    </g>
  </Scene>
);

const Planets = () => (
  <Look y={41} width={106}>
    <Scene>
      <Paints />
      <Space />
      <g fill="none" stroke="#E4EDFF" strokeWidth="1">
        <circle cx="62" cy="54" r="21" opacity="0.65" />
        <circle cx="62" cy="54" r="28" opacity="0.42" />
        <circle cx="62" cy="54" r="35" opacity="0.24" />
      </g>
      <circle cx="62" cy="54" r="15" fill={fill('orange')} />
      <g fill="none" strokeLinecap="round" opacity="0.75">
        <path d="M49 49 Q62 53 75 49" stroke="#FFF1DC" strokeWidth="3" />
        <path d="M50 60 Q62 64 74 60" stroke="#E66A1F" strokeWidth="2.4" />
      </g>
      <Shine x={55} y={45} rx={3.6} />
      <path d="M34 26 Q58 8 88 22" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="0.1 5.4" />
      <g transform="translate(25 32) rotate(-28) scale(1.75)">
        <path d="M-6 -1.8 C-8.6 -2.4 -9.6 -0.8 -11 0 C-9.6 0.8 -8.6 2.4 -6 1.8 Z" fill={fill('orange')} />
        <path d="M-5.4 -2 C-7.6 -5.4 -4.6 -5.6 -1.4 -3.6 Z M-5.4 2 C-7.6 5.4 -4.6 5.6 -1.4 3.6 Z" fill={fill('yellow')} />
        <ellipse cx="1" rx="7.4" ry="4.4" fill={fill('coral')} />
        <ellipse cx="3" cy="-0.4" rx="3.8" ry="3" fill="#fff" opacity="0.94" />
        <ellipse cx="3.1" cy="-0.4" rx="3.1" ry="2.4" fill={fill('ink')} />
        <Smile x={3.1} y={-0.7} size={0.4} />
        <Shine x={-2} y={-2.6} rx={1.4} />
      </g>
      <g transform="translate(98 29)">
        {[45, 135, 225, 315].map((turn) => (
          <rect key={turn} x="13" y="-3.4" width="7.6" height="6.8" rx="1.8" fill={fill('blue')} transform={`rotate(${turn})`} />
        ))}
        <circle r="9" fill="#FFEFB8" />
        <circle r="10.6" fill="none" stroke={fill('snow')} strokeWidth="4.6" />
        <circle r="8.4" fill="none" stroke="#14B8A6" strokeWidth="1.2" />
      </g>
    </Scene>
  </Look>
);

const Submarine = () => (
  <Scene>
    <Paints />
    <rect x="-40" y="-20" width="200" height="120" fill="url(#zp-pilot-sea)" />
    <path d="M10 -10 H24 L2 60 H-20 Z M52 -10 H60 L44 60 H28 Z M96 -10 H108 L86 60 H70 Z" fill="#fff" opacity="0.13" />
    <path d="M-40 70 Q-4 58 24 67 T78 68 T160 62 V100 H-40 Z" fill="#F2C078" />
    <path d="M-40 70 Q-4 58 24 67 T78 68 T160 62" fill="none" stroke="#FFE9C2" strokeWidth="2.4" />
    <g strokeLinecap="round" strokeWidth="3" fill="none" stroke="#2E9E5B">
      <path d="M12 67 q-4 -6 0 -12 t0 -10" />
      <path d="M19 68 q4 -5 0 -10 t0 -7" stroke="#5CC45A" />
    </g>
    <g transform="translate(97 57) scale(1.9)">
      <path d="M0 4 C-5.4 3.4 -5.8 -1.4 -4.4 -2.6 C-4 -4.4 -2.4 -4.8 -1.7 -4.2 C-0.9 -5.4 0.9 -5.4 1.7 -4.2 C2.4 -4.8 4 -4.4 4.4 -2.6 C5.8 -1.4 5.4 3.4 0 4 Z" fill="#FF8FBC" />
      <path d="M0 3.4 V-4 M0 3.4 L-2.6 -3.2 M0 3.4 L2.6 -3.2" stroke="#E45C99" strokeWidth="0.6" strokeLinecap="round" />
      <Shine x={-2.4} y={-2.4} rx={1} />
    </g>
    <g transform="translate(58 36) scale(2.7)">
      <path d="M-8 -1 C-12.4 -5 -13.4 -4.6 -13 -0.6 V1.2 C-13.4 5 -12.4 5.2 -8 1.4 Z" fill={fill('coral')} />
      <path d="M1 -8 V-9.6 Q1 -10.6 2 -10.6 H3.4" fill="none" stroke="#B7C4E6" strokeWidth="1.1" strokeLinecap="round" />
      <rect x="-3.8" y="-8.2" width="6.6" height="5.6" rx="2.4" fill={fill('coral')} />
      <ellipse rx="10" ry="5" fill={fill('yellow')} />
      <circle cx="9.6" cy="0.4" r="1.1" fill="#FFF9E0" />
      <rect x="-7.4" y="-1.8" width="7.4" height="4.2" rx="2.1" fill="#fff" />
      <path d="M-6.9 0.5 H-0.5 A1.6 1.6 0 0 1 -2.1 1.9 H-5.3 A1.6 1.6 0 0 1 -6.9 0.5 Z" fill="#2563EB" />
      <ellipse cx="4.2" cy="-0.7" rx="4" ry="3.3" fill="#fff" />
      <ellipse cx="4.3" cy="-0.7" rx="3.3" ry="2.6" fill={fill('ink')} />
      <Smile x={4.3} y={-1} size={0.42} />
      <Shine x={-4.6} y={-3.3} rx={1.8} />
    </g>
    <g fill="#fff" opacity="0.8">
      <circle cx="33" cy="16" r="2.4" />
      <circle cx="28" cy="9" r="1.7" />
      <circle cx="37" cy="6" r="1.2" />
    </g>
  </Scene>
);

const SCENES = { land: Landing, planets: Planets, submarine: Submarine };

function Cover({ config }: CoverProps) {
  const Drawing = SCENES[config.mode as keyof typeof SCENES] ?? Landing;
  return <Drawing />;
}

export const cover: EngineCover = { icon: 'pilot', Cover };
