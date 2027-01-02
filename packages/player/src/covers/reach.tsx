import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const PAINTS = [
  ['teal', '#A6F0E5', '#2CC7B6', '#0B7F84'],
  ['coral', '#FFC2BA', '#FF7A76', '#C8375A'],
  ['yellow', '#FFEDB0', '#FBBF24', '#E07A16'],
  ['pink', '#FFD6E6', '#FF8FBC', '#D94F8F'],
  ['leaf', '#CDF2A6', '#68CC62', '#23874F'],
  ['purple', '#C4A6FF', '#8453EE', '#5224B4'],
  ['white', '#FFFFFF', '#F1F5FF', '#B9C7EE'],
  ['blue', '#93B8FF', '#3E74F0', '#1B46B8'],
  ['wood', '#FFE9C2', '#F2C078', '#B5763C'],
] as const;
const Paints = () => (
  <defs>
    {PAINTS.map(([id, light, base, deep]) => (
      <radialGradient key={id} id={`rcc-${id}`} cx="0.32" cy="0.2" r="0.92">
        <stop offset="0" stopColor={light} />
        <stop offset="0.5" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
    ))}
  </defs>
);
const paint = (id: string) => `url(#rcc-${id})`;

function Number({ x, y, size, value, fill = '#1E2A5A' }: { x: number; y: number; size: number; value: number; fill?: string }) {
  const { n } = useLocale();
  return <text x={x} y={y} dy="0.35em" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize={size} fill={fill}>{n(value)}</text>;
}

function Stone({ x, y, r, of, value, tilt = 0 }: { x: number; y: number; r: number; of: string; value: number; tilt?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <ellipse cy={r * 0.16} rx={r} ry={r * 0.94} fill="#1E2A5A" opacity="0.28" />
      <ellipse rx={r} ry={r * 0.94} fill={paint(of)} />
      <ellipse cx={r * -0.42} cy={r * -0.58} rx={r * 0.26} ry={r * 0.12} transform={`rotate(-32 ${r * -0.42} ${r * -0.58})`} fill="#fff" opacity="0.8" />
      <Number x={0} y={0} size={r * 1.12} value={value} />
    </g>
  );
}

const Mark = ({ x, y, d }: { x: number; y: number; d: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cy="1" r="6" fill="#5224B4" />
    <circle r="6" fill={paint('purple')} />
    <path d={d} fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
  </g>
);

/** The friend of stone with a hole in the belly. The king wears a crown. */
function Friend({ isKing, goal }: { isKing: boolean; goal: number }) {
  const [body, edge, hole] = isKing ? ['coral', '#A92B55', '#64163F'] : ['teal', '#0B6470', '#073F52'];
  return (
    <g transform="translate(60 42)">
      <ellipse cx="-11" cy="29" rx="9" ry="5" fill={edge} />
      <ellipse cx="11" cy="29" rx="9" ry="5" fill={edge} />
      <ellipse cy="13" rx="27" ry="20.5" fill={edge} />
      <ellipse cy="11.5" rx="27" ry="20" fill={paint(body)} />
      <ellipse cy="-15" rx="16" ry="12" fill={edge} />
      <ellipse cy="-16" rx="16" ry="11.7" fill={paint(body)} />
      {isKing ? (
        <path d="M-12-22-14-32.5c-.2-1 .8-1.5 1.5-1l6 4.5L-1-35c.6-.7 1.4-.7 2 0l5.5 6 6-4.5c.7-.5 1.7 0 1.5 1L12-22c-7 2.6-17 2.6-24 0Z" fill={paint('yellow')} />
      ) : (
        <>
          <path d="M-13-21c1-6 6-8.5 13-8.5S12-27 13-21c-2 2-4 .5-5.5 1.5S4-19 2-18.5-2-19.5-4-19s-3 .8-5-.5-3 .3-4-1.5Z" fill={paint('leaf')} />
          <path d="M0-28.5c-1-4 1-7 5-8 2 4 0 7.5-5 8Z" fill="#5CC45A" />
        </>
      )}
      <ellipse cx="-7" cy="-15" rx="2.3" ry="2.8" fill="#1E2A5A" />
      <ellipse cx="7" cy="-15" rx="2.3" ry="2.8" fill="#1E2A5A" />
      <circle cx="-7.7" cy="-16" r=".9" fill="#fff" />
      <circle cx="6.3" cy="-16" r=".9" fill="#fff" />
      <path d="M-3-10.5c1 2.6 5 2.6 6 0Z" fill="#7A1F4B" stroke="#7A1F4B" strokeWidth=".8" strokeLinejoin="round" />
      <ellipse cy="12" rx="15.5" ry="14" fill="#fff" opacity="0.4" />
      <ellipse cy="11.5" rx="15" ry="13.5" fill={hole} />
      <Number x={0} y={11.5} size={16} value={goal} fill="#FFE9B0" />
      <ellipse cx="-27" cy="10" rx="5.5" ry="6.5" fill={paint(body)} />
      <ellipse cx="27" cy="10" rx="5.5" ry="6.5" fill={paint(body)} />
    </g>
  );
}

const GoalScene = () => (
  <>
    <Friend isKing={false} goal={12} />
    <Stone x={23} y={59} r={11.5} of="yellow" value={5} tilt={-6} />
    <Stone x={97} y={59} r={11.5} of="pink" value={7} tilt={6} />
    <Mark x={97} y={33} d="M-2.8 0H2.8M0-2.8V2.8" />
    <Mark x={23} y={33} d="M-2.8 0H2.8M0-2.8V2.8" />
  </>
);
const KingScene = () => (
  <>
    <Friend isKing goal={24} />
    <Stone x={22} y={28} r={9.5} of="yellow" value={8} tilt={-6} />
    <Stone x={98} y={28} r={9.5} of="teal" value={2} tilt={6} />
    <Stone x={19} y={60} r={9.5} of="leaf" value={6} tilt={5} />
    <Stone x={101} y={60} r={9.5} of="pink" value={9} tilt={-5} />
  </>
);

const Arrow = ({ x, y, of, deep }: { x: number; y: number; of: string; deep: string }) => (
  <g transform={`translate(${x} ${y}) rotate(45)`}>
    <rect x="2" y="-1.1" width="20" height="2.2" rx="1.1" fill="#C98A4B" />
    <rect x="2" y="-1.1" width="20" height="1" rx=".5" fill="#FFE9C2" />
    <path d="M16-1 19-4.5H25L22-1Z" fill={paint(of)} />
    <path d="M16 1 19 4.5H25L22 1Z" fill={deep} />
    <path d="M0-3.8c2 .4 3 1.5 4 2.5v2.6C3 2.3 2 3.4 0 3.8-1.2 2.6-1.2-2.6 0-3.8Z" fill={paint(of)} />
  </g>
);
const TargetScene = () => (
  <>
    <path d="M44 62 38 78M76 62 82 78" stroke="#A86D38" strokeWidth="5" strokeLinecap="round" />
    <circle cx="60" cy="41.5" r="34" fill="#8E5A34" />
    <circle cx="60" cy="40" r="34" fill={paint('wood')} />
    {([[31, 'blue'], [23.5, 'white'], [16, 'coral'], [8.5, 'yellow']] as const).map(([r, of], i) => (
      <g key={of}>
        {i > 0 && <circle cx="60" cy="40.9" r={r + 0.2} fill="#1E2A5A" opacity="0.22" />}
        <circle cx="60" cy="40" r={r} fill={paint(of)} />
      </g>
    ))}
    <Number x={60} y={12.7} size={5.6} value={1} fill="#fff" />
    <Number x={60} y={20.2} size={5.6} value={2} />
    <Number x={60} y={27.7} size={5.6} value={5} />
    <Number x={59.5} y={40} size={9} value={10} />
    <Arrow x={66} y={42} of="pink" deep="#C9427F" />
    <Arrow x={41} y={45} of="yellow" deep="#DC7413" />
    <Arrow x={72} y={19} of="leaf" deep="#1F7F4C" />
  </>
);

const Cover = ({ config }: CoverProps) => (
  <Look width={config.mode === 'target' ? 72 : 94}>
    <Scene>
      <Paints />
      {config.mode === 'target' ? <TargetScene /> : config.mode === 'twenty-four' ? <KingScene /> : <GoalScene />}
    </Scene>
  </Look>
);

export const cover: EngineCover = { icon: 'reach', Cover };
