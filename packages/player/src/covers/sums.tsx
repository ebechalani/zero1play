import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const Paints = () => (
  <defs>
    {(
      [
        ['white', '#FFFFFF', '#F1F5FF', '#A9B9EA'],
        ['coral', '#FFC2BA', '#FF6B6B', '#C93A56'],
        ['yellow', '#FFEDB0', '#FBBF24', '#E07A16'],
        ['purple', '#C4A6FF', '#8453EE', '#5224B4'],
        ['blue', '#8F9DF0', '#3D4AA6', '#1E2A5A'],
        ['sky', '#B6D0FF', '#4F86F7', '#1B46B8'],
      ] as const
    ).map(([id, light, base, deep]) => (
      <radialGradient key={id} id={`smc-${id}`} cx="0.32" cy="0.22" r="0.9">
        <stop offset="0" stopColor={light} />
        <stop offset="0.5" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
    ))}
  </defs>
);

/** A round button with the kind of sum. */
function Sign({ x, y, r, paths, dots = [] }: { x: number; y: number; r: number; paths: string; dots?: number[] }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
      <circle cy="1.6" r="10" fill="#5224B4" />
      <circle r="10" fill="url(#smc-purple)" />
      <path d={paths} fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      {dots.map((dot) => <circle key={dot} cy={dot} r="1.9" fill="#fff" />)}
      <ellipse cx="-4.6" cy="-6.4" rx="2.6" ry="1.2" transform="rotate(-34 -4.6 -6.4)" fill="#fff" opacity="0.7" />
    </g>
  );
}
const SIGNS: Record<string, { paths: string; dots?: number[] }> = {
  plus: { paths: 'M-5 0H5M0-5V5' },
  minus: { paths: 'M-5 0H5' },
  times: { paths: 'M-3.8-3.8 3.8 3.8M3.8-3.8-3.8 3.8' },
  divided: { paths: 'M-5 0H5', dots: [-5, 5] },
};

const NUMBERS: Record<string, [number, number]> = { plus: [3, 5], minus: [9, 4], times: [6, 8], divided: [8, 2] };

const Cloud = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-15 7a6 6 0 0 1 1-12A9 9 0 0 1 3-9 7 7 0 0 1 13-4a5.6 5.6 0 0 1 1 11Z" fill="#B9C7EE" transform="translate(0 1.6)" />
    <path d="M-15 7a6 6 0 0 1 1-12A9 9 0 0 1 3-9 7 7 0 0 1 13-4a5.6 5.6 0 0 1 1 11Z" fill="#fff" />
  </g>
);

const Balloon = ({ x, y, paint, value }: { x: number; y: number; paint: string; value: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-2 11.5 0 9 2 11.5Z" fill="#C93A56" />
    <ellipse rx="9" ry="10" fill={`url(#smc-${paint})`} />
    <ellipse cx="-3.6" cy="-5" rx="2.2" ry="1.2" transform="rotate(-34 -3.6 -5)" fill="#fff" opacity="0.8" />
    <text y="4.3" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize="12" fill="#1E2A5A">{value}</text>
  </g>
);

/** The rocket leans to the side and has just left the clouds. */
function RocketScene({ signs }: { signs: string[] }) {
  const { n } = useLocale();
  const isMixed = signs.length > 1;
  const [one, two] = NUMBERS[signs[0]];
  return (
    <>
      <Cloud x={33} y={66} size={1.05} />
      <Cloud x={92} y={71} size={0.9} />
      <Balloon x={96} y={48} paint="yellow" value={n(two)} />
      <Balloon x={25} y={45} paint="coral" value={n(one)} />
      <g transform="translate(59 38) rotate(9) scale(0.33) translate(-80 -106)">
        <path d="M80 268c-20-22-28-40-26-58h52c2 18-6 36-26 58Z" fill="#FF8A3D" />
        <path d="M80 246c-11-14-16-24-15-36h30c1 12-4 22-15 36Z" fill="#FFE08A" />
        <path d="M40 116C14 128 4 152 6 190c0 8 8 11 14 6l32-24Z" fill="url(#smc-coral)" />
        <path d="M120 116c26 12 36 36 34 74 0 8-8 11-14 6l-32-24Z" fill="#C93A56" />
        <path d="M58 184h44l8 26H50Z" fill="#7F8DC2" />
        <path d="M80 6c30 22 44 58 44 98 0 34-8 62-18 82H54c-10-20-18-48-18-82C36 64 50 28 80 6Z" fill="url(#smc-white)" />
        <path d="M80 6c18 13 30 31 37 51-22 7-52 7-74 0C50 37 62 19 80 6Z" fill="url(#smc-coral)" />
        <path d="M43 156c22 7 52 7 74 0l-6 18c-19 5-43 5-62 0Z" fill="url(#smc-yellow)" />
        <path d="M80 150c7 10 10 26 10 42 0 9-20 9-20 0 0-16 3-32 10-42Z" fill="url(#smc-coral)" />
        <path d="M56 58c3-10 7-18 12-25" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.8" />
      </g>
      {isMixed ? (
        signs.slice(0, 4).map((sign, i) => <Sign key={sign} x={i % 2 ? 66.5 : 54} y={i < 2 ? 29 : 41.5} r={6} {...SIGNS[sign]} />)
      ) : (
        <Sign x={60} y={36} r={11.5} {...SIGNS[signs[0]]} />
      )}
    </>
  );
}

/** A box with ten places: two more, and it is full. */
const TenScene = () => (
  <g transform="translate(60 42) rotate(-4)">
    <rect x="-43" y="-17" width="86" height="40" rx="9" fill="#5224B4" />
    <rect x="-43" y="-20" width="86" height="39" rx="9" fill="url(#smc-purple)" />
    {Array.from({ length: 10 }, (_, i) => (
      <g key={i} transform={`translate(${-32 + (i % 5) * 16} ${i < 5 ? -8.5 : 7.5})`}>
        <circle r="6.8" fill="#4B20A8" />
        {i < 8 && <circle r="6.6" fill={i < 6 ? 'url(#smc-coral)' : 'url(#smc-yellow)'} />}
        {i < 8 && <ellipse cx="-2.4" cy="-3.4" rx="1.7" ry="0.9" transform="rotate(-34 -2.4 -3.4)" fill="#fff" opacity="0.85" />}
      </g>
    ))}
    {[[20, -34], [36, -30]].map(([x, y]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <circle r="6.8" fill="url(#smc-yellow)" />
        <ellipse cx="-2.4" cy="-3.4" rx="1.7" ry="0.9" transform="rotate(-34 -2.4 -3.4)" fill="#fff" opacity="0.85" />
      </g>
    ))}
  </g>
);

const Star = ({ x, y, turn, paint }: { x: number; y: number; turn: number; paint: string }) => (
  <path
    d="M0-7 2.2-2.2 7-1.7 3.4 1.8 4.5 7 0 4.3-4.5 7-3.4 1.8-7-1.7-2.2-2.2Z"
    transform={`translate(${x} ${y}) rotate(${turn})`}
    fill={`url(#smc-${paint})`}
    stroke={`url(#smc-${paint})`}
    strokeWidth="3"
    strokeLinejoin="round"
  />
);

const HatScene = () => (
  <>
    <ellipse cx="60" cy="72" rx="27" ry="4" fill="#1E2A5A" opacity="0.2" />
    <ellipse cx="60" cy="38" rx="32" ry="9" fill="#4A58BA" />
    <ellipse cx="60" cy="38" rx="24" ry="5.8" fill="#170D45" />
    <Star x={46} y={14} turn={-14} paint="yellow" />
    <Star x={76} y={18} turn={18} paint="sky" />
    <Star x={61} y={34} turn={8} paint="yellow" />
    <path d="M37 39c2 13 3 22 3.5 31 .4 5 38.6 5 39 0 .5-9 1.5-18 3.5-31a24 5.8 0 0 1-46 0Z" fill="url(#smc-blue)" />
    <path d="M37.5 46c8 5.6 37 5.6 45 0l-1 10c-8 5.6-35 5.6-43 0Z" fill="url(#smc-coral)" />
    <circle cx="60" cy="55" r="4.2" fill="url(#smc-yellow)" />
    <path d="M28 38a32 9 0 0 0 64 0h-8a24 5.8 0 0 1-48 0Z" transform="translate(0 1.6)" fill="#1B2464" />
    <path d="M28 38a32 9 0 0 0 64 0h-8a24 5.8 0 0 1-48 0Z" fill="url(#smc-blue)" />
  </>
);

const Cover = ({ config }: CoverProps) => (
  <Look {...(config.mode === 'ten' ? { x: 61, width: 88 } : config.mode === 'hat' ? { width: 70 } : { width: 92 })}>
    <Scene>
      <Paints />
      {config.mode === 'ten' ? <TenScene /> : config.mode === 'hat' ? <HatScene /> : <RocketScene signs={config.signs ?? ['plus']} />}
    </Scene>
  </Look>
);

export const cover: EngineCover = { icon: 'sums', Cover };
