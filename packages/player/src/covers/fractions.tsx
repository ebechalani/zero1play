import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const Paints = () => (
  <defs>
    {(
      [
        ['cream', '#fffaf0', '#ffedc6', '#f0c37c'],
        ['icing', '#ffd3e4', '#ff86b4', '#e0508f'],
        ['plate', '#ffffff', '#eef3ff', '#b3c2ec'],
        ['orange', '#ffd9a3', '#ff9a3d', '#e36a1c'],
        ['pink', '#ffd3e4', '#ff78ab', '#d94383'],
        ['purple', '#c9adff', '#8453ee', '#5b2bc4'],
        ['petal', '#ffc2ba', '#ff6f6f', '#d83f5a'],
        ['pale', '#ffffff', '#f3f5ff', '#c3cff2'],
        ['heart', '#fff0b8', '#fdc534', '#ec8b18'],
        ['blue', '#c4ecff', '#7fc0f4', '#4a94dc'],
      ] as const
    ).map(([id, light, base, deep]) => (
      <radialGradient key={id} id={`frc-${id}`} cx="0.3" cy="0.2" r="1">
        <stop offset="0" stopColor={light} />
        <stop offset="0.48" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
    ))}
  </defs>
);

const at = (r: number, degrees: number) => {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return `${(r * Math.cos(angle)).toFixed(2)} ${(r * Math.sin(angle)).toFixed(2)}`;
};
/** The tip stays away from the middle, so that there is a cut between two slices, also between two halves. */
const slice = (r: number, from: number, to: number) => `M${at(1.1 / Math.sin(((to - from) * Math.PI) / 360), (from + to) / 2)}L${at(r, from + 2.5)}A${r} ${r} 0 0 1 ${at(r, to - 2.5)}Z`;

const Berry = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="4.2" cy="0.8" fill="#fff" />
    <circle r="3" fill="#e2334f" />
    <ellipse cx="-1" cy="-1.200" rx="0.900" ry="0.500" transform="rotate(-32 -1 -1.200)" fill="#fff" opacity="0.9" />
  </g>
);

/** A cake in equal slices. Some have icing and a berry. */
function Cake({ x, y, r, parts, on, away }: { x: number; y: number; r: number; parts: number; on: number; away?: number }) {
  const turn = 360 / parts;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="4" rx={r + 5} ry={r + 3} fill="#7f90cc" />
      <ellipse cy="2" rx={r + 5} ry={r + 3} fill="url(#frc-plate)" />
      {Array.from({ length: parts }, (_, i) => {
        const [dx, dy] = i === away ? at(5, (i + 0.5) * turn).split(' ') : ['0', '0'];
        const [bx, by] = at(r * 0.62, (i + 0.5) * turn).split(' ').map(Number);
        const d = slice(r, i * turn, (i + 1) * turn);
        return (
          <g key={i} transform={`translate(${dx} ${dy})`}>
            <path d={d} transform="translate(0 4)" fill="#c17a3a" />
            <path d={d} transform="translate(0 2)" fill={i < on ? '#c93a7c' : '#f0c98a'} />
            <path d={d} fill={i < on ? 'url(#frc-icing)' : 'url(#frc-cream)'} />
            {i < on && <Berry x={bx} y={by} />}
          </g>
        );
      })}
    </g>
  );
}

const Fraction = ({ x, y, size, above, below, fill = '#1e2a5a' }: { x: number; y: number; size: number; above: string; below: string; fill?: string }) => (
  <g transform={`translate(${x} ${y})`} fill={fill} fontFamily="var(--font-display)" fontWeight="600" fontSize={size} textAnchor="middle">
    <text y={-size * 0.18}>{above}</text>
    <rect x={-size * 0.46} y={-size * 0.05} width={size * 0.92} height={size * 0.13} rx={size * 0.065} fill="#8b5cf6" />
    <text y={size * 0.9}>{below}</text>
  </g>
);

const Card = ({ x, y, width, height, tilt = 0 }: { x: number; y: number; width: number; height: number; tilt?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <rect x={-width / 2} y={-height / 2 + 2.5} width={width} height={height} rx="7" fill="#a9b9ea" />
    <rect x={-width / 2} y={-height / 2} width={width} height={height} rx="7" fill="url(#frc-plate)" />
  </g>
);

const MakeScene = () => {
  const { n } = useLocale();
  return (
    <>
      <Cake x={48} y={41} r={27} parts={4} on={3} away={1} />
      <Card x={92} y={40} width={21} height={33} tilt={5} />
      <g transform="rotate(5 92 40)"><Fraction x={92} y={39.500} size={14} above={n(3)} below={n(4)} /></g>
    </>
  );
};

/** A flower with two wheels beside it. */
const NameScene = () => {
  const { n } = useLocale();
  return (
    <>
      <path d="M42 40C44 58 40 66 42 78" fill="none" stroke="#2e9e5b" strokeWidth="4.500" strokeLinecap="round" />
      <path d="M42 74C34 75 27 72 23 66 32 64 40 67 42 74Z" fill="#5cc45a" />
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i} transform={`translate(42 38) rotate(${i * 72})`}>
          <path d="M-2-6C-9-14-11-19-10-24-9-31 9-31 10-24 11-19 9-14 2-6Z" transform="translate(0 0.800)" fill={i < 3 ? '#a92b55' : '#97a7dc'} />
          <path d="M-2-6C-9-14-11-19-10-24-9-31 9-31 10-24 11-19 9-14 2-6Z" fill={i < 3 ? 'url(#frc-petal)' : 'url(#frc-pale)'} />
        </g>
      ))}
      <circle cx="42" cy="39" r="9" fill="#c9620f" />
      <circle cx="42" cy="38" r="9" fill="url(#frc-heart)" />
      <ellipse cx="39" cy="37.500" rx="1.100" ry="1.500" fill="#1e2a5a" />
      <ellipse cx="45" cy="37.500" rx="1.100" ry="1.500" fill="#1e2a5a" />
      <path d="M40 41Q42 43 44 41" fill="none" stroke="#1e2a5a" strokeWidth="1" strokeLinecap="round" />
      {[3, 5].map((value, i) => (
        <g key={value} transform={`translate(89 ${i === 0 ? 27 : 53})`}>
          <rect x="-15" y="-8.500" width="30" height="20" rx="10" fill="#5224b4" />
          <rect x="-15" y="-10" width="30" height="20" rx="10" fill="url(#frc-purple)" />
          <rect x="-8" y="-8" width="16" height="16" rx="5" fill="#fff" />
          <text y="5" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize="14" fill="#1e2a5a">{n(value)}</text>
        </g>
      ))}
      <rect x="75" y="38.600" width="28" height="2.800" rx="1.400" fill="#fff" />
    </>
  );
};

const SameScene = () => (
  <>
    <Card x={35} y={40} width={41} height={48} tilt={-4} />
    <Card x={85} y={40} width={41} height={48} tilt={4} />
    <Cake x={35} y={39} r={14.500} parts={2} on={1} />
    <Cake x={85} y={39} r={14.500} parts={4} on={2} />
    <circle cx="60" cy="41.500" r="9" fill="#b0441a" opacity="0.5" />
    <circle cx="60" cy="40" r="9" fill="url(#frc-heart)" />
    <path d="M55.500 37.500h9M55.500 42.500h9" stroke="#1e2a5a" strokeWidth="2.400" strokeLinecap="round" />
  </>
);

function Bar({ x, y, pink = 0 }: { x: number; y: number; pink?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect y="2" width="70" height="12" rx="3" fill="#a8450f" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={i * 7} width="6.800" height="12.500" rx="2" fill={i >= 10 - pink ? 'url(#frc-pink)' : 'url(#frc-orange)'} />
      ))}
      <rect x="1" y="4.500" width="68" height="3.600" rx="1.600" fill="url(#frc-purple)" />
      <circle cx="35" cy="6.300" r="5" fill="#5224b4" />
      <circle cx="35" cy="6.300" r="4.200" fill="url(#frc-heart)" />
    </g>
  );
}

/** A whole bar, and a tray that is being filled. With a sum, two colours come together. */
function TenthsScene({ sign }: { sign: '+' | '−' | null }) {
  return (
    <>
      <rect x="19" y="13" width="82" height="50" rx="9" fill="#3f83c9" />
      <rect x="19" y="10" width="82" height="50" rx="9" fill="url(#frc-blue)" />
      <Bar x={25} y={16} pink={sign ? 4 : 0} />
      <rect x="24" y="36" width="72" height="17" rx="4.500" fill="#2f74bd" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={25.300 + i * 7} y="38" width="6.200" height="13" rx="2" fill={i < 4 ? (sign ? 'url(#frc-pink)' : 'url(#frc-orange)') : '#255f9f'} />
      ))}
      <rect x="66" y="55" width="8.500" height="17" rx="2.800" fill={sign ? 'url(#frc-pink)' : 'url(#frc-orange)'} transform="rotate(14 70 64)" />
      {sign && (
        <g transform="translate(45 62)">
          <circle cy="1.500" r="10" fill="#5224b4" />
          <circle r="10" fill="url(#frc-purple)" />
          <path d={sign === '+' ? 'M-5 0H5M0-5V5' : 'M-5 0H5'} stroke="#fff" strokeWidth="3.200" strokeLinecap="round" />
        </g>
      )}
    </>
  );
}

const LOOKS: Record<string, { x: number; width: number }> = { name: { x: 57, width: 94 }, same: { x: 60, width: 92 }, make: { x: 59, width: 86 } };

const Cover = ({ config: { mode } }: CoverProps) => (
  <Look {...(LOOKS[mode] ?? { width: 86 })}>
    <Scene>
      <Paints />
      {mode === 'name' ? <NameScene /> : mode === 'same' ? <SameScene /> : mode === 'tenths' ? <TenthsScene sign={null} /> : String(mode).startsWith('tenths') ? <TenthsScene sign={mode === 'tenths-minus' ? '−' : '+'} /> : <MakeScene />}
    </Scene>
  </Look>
);

export const cover: EngineCover = { icon: 'fractions', Cover };
