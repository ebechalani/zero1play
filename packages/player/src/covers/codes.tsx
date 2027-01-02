import type { ReactNode } from 'react';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const Paints = () => (
  <defs>
    <linearGradient id="codes-cover-card" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#fffdf7" />
      <stop offset="1" stopColor="#ffe3b0" />
    </linearGradient>
    <radialGradient id="codes-cover-dot" cx=".34" cy=".28" r=".8">
      <stop offset="0" stopColor="#fff0c8" />
      <stop offset=".3" stopColor="#ffb95e" />
      <stop offset=".7" stopColor="#ff8a34" />
      <stop offset="1" stopColor="#d4521a" />
    </radialGradient>
    <radialGradient id="codes-cover-on" cx=".36" cy=".3" r=".8">
      <stop offset="0" stopColor="#fffbe0" />
      <stop offset=".45" stopColor="#ffdf6b" />
      <stop offset="1" stopColor="#f59a1c" />
    </radialGradient>
    <radialGradient id="codes-cover-off" cx=".34" cy=".28" r=".85">
      <stop offset="0" stopColor="#f3f7ff" />
      <stop offset=".45" stopColor="#c3d0f0" />
      <stop offset="1" stopColor="#7f8dc0" />
    </radialGradient>
    <radialGradient id="codes-cover-glow">
      <stop offset=".5" stopColor="#ffd84d" stopOpacity=".75" />
      <stop offset="1" stopColor="#ffd84d" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="codes-cover-wood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffdfa8" />
      <stop offset="1" stopColor="#c98a4b" />
    </linearGradient>
    <linearGradient id="codes-cover-brass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffe9a8" />
      <stop offset="1" stopColor="#e08a1c" />
    </linearGradient>
    <radialGradient id="codes-cover-knob" cx=".34" cy=".25" r=".9">
      <stop offset="0" stopColor="#ffb3a9" />
      <stop offset=".5" stopColor="#ff6b6b" />
      <stop offset="1" stopColor="#c93656" />
    </radialGradient>
    <linearGradient id="codes-cover-ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#cdb8ff" />
      <stop offset=".5" stopColor="#8b5cf6" />
      <stop offset="1" stopColor="#5b2cc4" />
    </linearGradient>
  </defs>
);

/** Three letters in braille: the dots of Z, E and R. */
function Dots() {
  const letters = [[1, 0, 0, 1, 1, 1], [1, 0, 0, 1, 0, 0], [1, 0, 1, 1, 1, 0]];
  return letters.map((dots, i) => (
    <g key={i} transform={`translate(${19 + i * 28} ${i === 1 ? 14 : 18}) rotate(${(i - 1) * 5} 13 22)`}>
      <rect x="0" y="3" width="26" height="45" rx="7" fill="#b9763c" />
      <rect width="26" height="45" rx="7" fill="url(#codes-cover-card)" />
      {dots.map((isRaised, dot) => {
        const [x, y] = [dot % 2 ? 18.5 : 7.5, 8.5 + Math.floor(dot / 2) * 14];
        return isRaised ? (
          <g key={dot}>
            <circle cx={x + 0.4} cy={y + 1.2} r="5" fill="#a8501c" opacity=".4" />
            <circle cx={x} cy={y} r="5" fill="url(#codes-cover-dot)" />
          </g>
        ) : (
          <circle key={dot} cx={x} cy={y} r="2.6" fill="#ecc78c" />
        );
      })}
    </g>
  ));
}

const Telegraph = () => (
  <>
    <ellipse cx="60" cy="71" rx="40" ry="4" fill="#1e2a5a" opacity=".25" />
    <rect x="20" y="58" width="80" height="13" rx="6.5" fill="#8e5a34" />
    <rect x="20" y="55" width="80" height="13" rx="6.5" fill="url(#codes-cover-wood)" />
    <rect x="66" y="38" width="8" height="19" rx="4" fill="#8593c4" />
    <circle cx="88" cy="37" r="17" fill="url(#codes-cover-glow)" />
    <rect x="83" y="46" width="10" height="11" rx="2.5" fill="#8593c4" />
    <circle cx="88" cy="37" r="11.5" fill="url(#codes-cover-on)" />
    <ellipse cx="84" cy="32" rx="3.4" ry="2" fill="#fff" opacity=".8" transform="rotate(-35 84 32)" />
    <g transform="rotate(-4 70 42)">
      <rect x="37" y="40" width="6" height="12" rx="2.6" fill="#b7c4e6" />
      <rect x="30" y="38.5" width="48" height="6.6" rx="3.3" fill="url(#codes-cover-brass)" />
      <rect x="36" y="29" width="8" height="11" rx="3" fill="#a92b55" />
      <ellipse cx="40" cy="28.5" rx="16.5" ry="6.4" fill="#a92b55" />
      <ellipse cx="40" cy="25.5" rx="16.5" ry="7" fill="url(#codes-cover-knob)" />
      <ellipse cx="34" cy="22.8" rx="5.5" ry="1.8" fill="#fff" opacity=".6" transform="rotate(-10 34 22.8)" />
    </g>
    {/* Three short, one long: a Zero is short, a One is long. */}
    {[36, 45, 54].map((x) => <circle key={x} cx={x} cy="11" r="3.2" fill="#fff" />)}
    <rect x="60.5" y="7.8" width="17" height="6.4" rx="3.2" fill="#ffd84d" />
  </>
);

const Stone = ({ x, y, tilt, children }: { x: number; y: number; tilt: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt} 13 14)`}>
    <rect y="3" width="26" height="28" rx="7.5" fill="#a8683a" />
    <rect width="26" height="28" rx="7.5" fill="url(#codes-cover-card)" />
    <rect x="3.5" y="2.6" width="9" height="2.4" rx="1.2" fill="#fff" />
    <g fill="none" stroke="#6b3a18" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.6">
      {children}
    </g>
  </g>
);

const Clock = () => (
  <>
    <circle cx="60" cy="39" r="29" fill="#47249e" />
    <circle cx="60" cy="37" r="29" fill="url(#codes-cover-ring)" />
    <circle cx="60" cy="37.5" r="23.5" fill="url(#codes-cover-card)" />
    <path d="M39 27A24 24 0 0 1 50 15.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".7" />
    {Array.from({ length: 12 }, (_, i) => (
      <rect key={i} x="59" y="16.5" width="2" height={i % 3 === 0 ? 5 : 3} rx="1" fill="#a87a4a" transform={`rotate(${i * 30} 60 37.5)`} />
    ))}
    <rect x="58" y="21.5" width="4" height="18" rx="2" fill="#1e2a5a" />
    <rect x="58" y="26" width="4" height="13.5" rx="2" fill="#ff5f5f" transform="rotate(120 60 37.5)" />
    <circle cx="60" cy="37.5" r="3.4" fill="#1e2a5a" />
    <Stone x={20} y={44} tilt={-8}><path d="M13 7V21M9.5 6.600H16.500M9.5 21.400H16.5" /></Stone>
    <Stone x={47} y={49} tilt={0}><path d="M7.5 7 13 21 18.5 7" /></Stone>
    <Stone x={74} y={44} tilt={8}><path d="M7.5 7 18.5 21M18.5 7 7.5 21" /></Stone>
  </>
);

/** Five is a lamp, no lamp and a lamp. */
const Lamps = () =>
  [4, 2, 1].map((worth, i) => {
    const isOn = worth !== 2;
    return (
      <g key={worth} transform={`translate(${32 + i * 28} 0)`}>
        {isOn && <circle cy="30" r="20" fill="url(#codes-cover-glow)" />}
        <rect x="-9.5" y="49" width="19" height="22" rx="7" fill={isOn ? '#c9620f' : '#6d7bb0'} />
        <rect x="-9.5" y="46.5" width="19" height="22" rx="7" fill={isOn ? 'url(#codes-cover-brass)' : '#dbe4fb'} />
        <rect x="-5" y="38" width="10" height="11" rx="2.6" fill="#8593c4" />
        <circle cy="30" r="13" fill={isOn ? 'url(#codes-cover-on)' : 'url(#codes-cover-off)'} />
        {isOn ? <rect x="-2" y="24" width="4" height="13" rx="2" fill="#fff" /> : <ellipse cy="30.5" rx="3.8" ry="5.6" fill="none" stroke="#6d7bb0" strokeWidth="2.2" />}
        <ellipse cx="-5" cy="23.5" rx="3.8" ry="2.2" fill="#fff" opacity=".8" transform="rotate(-38 -5 23.5)" />
        {dice(worth).map(([x, y], dot) => (
          <circle key={dot} cx={x} cy={57.5 + y} r="2.1" fill={isOn ? '#7a3d08' : '#2563eb'} />
        ))}
      </g>
    );
  });
const dice = (count: number) => [[[0, 0]], [[-3.4, 0], [3.4, 0]], [], [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]][count - 1];

const PICTURES: Record<string, () => ReactNode> = { braille: Dots, morse: Telegraph, roman: Clock, binary: Lamps };
/** What the round window of an island shows of each. */
const LOOKS: Record<string, { x?: number; y?: number; width: number }> = { braille: { width: 92 }, morse: { x: 63, y: 41, width: 94 }, roman: { y: 42, width: 76 }, binary: { y: 42, width: 92 } };

function Cover({ config }: CoverProps) {
  const Picture = PICTURES[config.mode as string] ?? Dots;
  return (
    <Look {...(LOOKS[config.mode as string] ?? LOOKS.braille)}>
      <Scene>
        <Paints />
        <Picture />
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'codes', Cover };
