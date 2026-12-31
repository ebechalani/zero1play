// The world that the rocket flies through: a meadow, clouds, the moon, planets, and the place where it lands.
import { memo, type CSSProperties, type ReactNode } from 'react';

/** The world is so many floors high, however many sums there are. */
export const FLOORS = 10;

const Cloud = ({ tint = '#cfdcff' }: { tint?: string }) => (
  <svg viewBox="0 0 180 104" aria-hidden>
    <g fill={tint}>
      <rect x="6" y="52" width="168" height="50" rx="25" />
      <circle cx="58" cy="56" r="34" />
      <circle cx="108" cy="46" r="42" />
    </g>
    <g fill="#fff">
      <rect x="6" y="45" width="168" height="48" rx="24" />
      <circle cx="58" cy="50" r="34" />
      <circle cx="108" cy="42" r="42" />
    </g>
    <ellipse cx="88" cy="18" rx="16" ry="6" transform="rotate(-24 88 18)" fill="#eef3ff" />
  </svg>
);

const Globe = ({ id, light, base, deep, children }: { id: string; light: string; base: string; deep: string; children?: ReactNode }) => (
  <>
    <defs>
      <radialGradient id={`sm-globe-${id}`} cx="0.34" cy="0.28" r="0.82">
        <stop offset="0" stopColor={light} />
        <stop offset="0.48" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
      <clipPath id={`sm-clip-${id}`}><circle cx="60" cy="60" r="44" /></clipPath>
    </defs>
    <circle cx="60" cy="60" r="44" fill={`url(#sm-globe-${id})`} />
    <g clipPath={`url(#sm-clip-${id})`}>{children}</g>
    <ellipse cx="42" cy="34" rx="11" ry="5.5" transform="rotate(-34 42 34)" fill="#fff" opacity="0.7" />
  </>
);
const Crater = ({ x, y, r, color }: { x: number; y: number; r: number; color: string }) => (
  <>
    <ellipse cx={x} cy={y} rx={r} ry={r * 0.8} fill={color} opacity="0.55" />
    <path d={`M${x - r * 0.8} ${y + r * 0.42}a${r} ${r * 0.8} 0 0 0 ${r * 1.6} 0`} stroke="#fff" strokeOpacity="0.5" strokeWidth={r * 0.18} fill="none" strokeLinecap="round" />
  </>
);

const Moon = () => (
  <svg viewBox="0 0 120 120" aria-hidden>
    <circle cx="60" cy="60" r="56" fill="#fff6d6" opacity="0.16" />
    <Globe id="moon" light="#ffffff" base="#fdeec4" deep="#dcb877">
      <Crater x={78} y={46} r={10} color="#dcb877" />
      <Crater x={48} y={72} r={13} color="#dcb877" />
      <Crater x={82} y={82} r={7} color="#cda565" />
      <Crater x={62} y={40} r={5} color="#dcb877" />
    </Globe>
  </svg>
);
const Ringed = () => (
  <svg viewBox="0 0 160 120" aria-hidden>
    <g transform="translate(20 0)">
      <path d="M-8 78C-14 62 24 40 60 34" stroke="#0e8f86" strokeWidth="9" fill="none" strokeLinecap="round" />
      <Globe id="ringed" light="#b9f5ea" base="#2cc7b6" deep="#0b6f78">
        <path d="M10 44c30 12 70 10 104-6v12c-34 16-74 18-104 6ZM10 74c30 14 70 12 104-4v8c-34 16-74 18-104 4Z" fill="#0e8f86" opacity="0.35" />
      </Globe>
      <path d="M-8 78c4 14 58 10 98-10s46-40 36-46-28-2-40 2" stroke="#ffe08a" strokeWidth="9" fill="none" strokeLinecap="round" />
    </g>
  </svg>
);
const Candy = () => (
  <svg viewBox="0 0 120 120" aria-hidden>
    <Globe id="candy" light="#ffd9ea" base="#ff8fbc" deep="#b93c84">
      <path d="M8 40c36 16 74 6 108-14v14C82 60 44 70 8 54ZM8 78c36 14 74 6 108-14v10C82 92 44 102 8 90Z" fill="#fff" opacity="0.4" />
    </Globe>
  </svg>
);
const Satellite = () => (
  <svg viewBox="0 0 140 90" aria-hidden>
    <g transform="rotate(-14 70 45)">
      <rect x="4" y="30" width="42" height="28" rx="6" fill="#2563eb" />
      <rect x="94" y="30" width="42" height="28" rx="6" fill="#1b46b8" />
      <path d="M18 30v28M32 30v28M108 30v28M122 30v28M4 44h42M94 44h42" stroke="#93b8ff" strokeWidth="2.5" />
      <path d="M46 44h48" stroke="#8593c4" strokeWidth="6" />
      <rect x="52" y="20" width="36" height="46" rx="14" fill="#c98a1b" />
      <rect x="52" y="18" width="36" height="44" rx="14" fill="#fbbf24" />
      <circle cx="70" cy="40" r="9" fill="#1e2a5a" />
      <circle cx="67" cy="37" r="3" fill="#7de8da" />
      <ellipse cx="60" cy="25" rx="5" ry="2.4" transform="rotate(-24 60 25)" fill="#fff" opacity="0.8" />
      <path d="M70 18V6" stroke="#b7c4e6" strokeWidth="4" strokeLinecap="round" />
      <circle cx="70" cy="6" r="5" fill="#ff6b6b" />
    </g>
  </svg>
);
const Comet = () => (
  <svg viewBox="0 0 150 80" aria-hidden>
    <defs>
      <linearGradient id="sm-tail" x1="0" y1="0" x2="1" y2="0.4">
        <stop offset="0" stopColor="#fff6d6" stopOpacity="0" />
        <stop offset="1" stopColor="#ffe08a" stopOpacity="0.85" />
      </linearGradient>
    </defs>
    <path d="M4 6c44 4 86 16 122 36l-14 28C82 42 46 20 4 6Z" fill="url(#sm-tail)" />
    <path d="m122 40 7 11 13-1-8 11 5 12-13-4-10 8 0-13-11-7 12-5Z" fill="#fbbf24" stroke="#fbbf24" strokeWidth="5" strokeLinejoin="round" />
    <ellipse cx="118" cy="51" rx="4" ry="2" transform="rotate(-30 118 51)" fill="#fff" opacity="0.8" />
  </svg>
);
const HotAir = () => (
  <svg viewBox="0 0 80 110" aria-hidden>
    <path d="M28 74l5 18M52 74l-5 18" stroke="#8e5a34" strokeWidth="2.5" />
    <path d="M40 4C16 4 4 20 4 38c0 18 16 30 24 38h24c8-8 24-20 24-38C76 20 64 4 40 4Z" fill="#8b5cf6" />
    <path d="M40 4c-12 0-18 16-18 34 0 16 4 28 8 38h20c4-10 8-22 8-38C58 20 52 4 40 4Z" fill="#cdb8ff" />
    <path d="M58 9c12 6 18 17 18 29 0 18-16 30-24 38h-6c8-12 14-26 14-40 0-10 0-19-2-27Z" fill="#5b2cc4" opacity="0.45" />
    <ellipse cx="20" cy="24" rx="5" ry="9" transform="rotate(28 20 24)" fill="#fff" opacity="0.65" />
    <rect x="29" y="90" width="22" height="16" rx="5" fill="#f2c078" />
    <rect x="29" y="99" width="22" height="7" rx="3.5" fill="#c98a4b" />
  </svg>
);

const Meadow = () => (
  <svg viewBox="0 0 800 220" preserveAspectRatio="xMidYMin slice" aria-hidden>
    <defs>
      <linearGradient id="sm-grass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.1" stopColor="#a9e487" />
        <stop offset="0.36" stopColor="#5cc45a" />
        <stop offset="1" stopColor="#2e9e5b" />
      </linearGradient>
    </defs>
    <path d="M0 66C120 6 230 24 330 60S600 0 800 58v162H0Z" fill="#8fdba8" />
    <path d="M0 92c140-26 260-30 400-22s280-14 400 10v140H0Z" fill="url(#sm-grass)" />
    {[[62, 108, '#ff8fbc'], [120, 142, '#fbbf24'], [560, 112, '#ff8fbc'], [640, 140, '#fff'], [742, 112, '#fbbf24'], [470, 150, '#fff']].map(([x, y, color]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <path d="M0 0v18" stroke="#2e9e5b" strokeWidth="5" strokeLinecap="round" />
        {[0, 72, 144, 216, 288].map((turn) => <circle key={turn} cx="0" cy="-7" r="6" transform={`rotate(${turn})`} fill={color as string} />)}
        <circle r="4.5" fill="#f08c1a" />
      </g>
    ))}
  </svg>
);

/** Colours of the four places to land on. */
const GOALS = [
  { light: '#ffd0a1', base: '#ff9640', deep: '#c9541a', spot: '#c9541a' },
  { light: '#b9f5ea', base: '#2cc7b6', deep: '#0b6f78', spot: '#0e8f86' },
  { light: '#ffd9ea', base: '#ff8fbc', deep: '#b93c84', spot: '#c94f90' },
  { light: '#fff3c9', base: '#fbd45c', deep: '#d98a1c', spot: '#dc9a2c' },
] as const;

/** A small round planet. In the end the rocket stands on top of it. */
function Goal({ which }: { which: number }) {
  const { light, base, deep, spot } = GOALS[which % GOALS.length];
  return (
    <svg viewBox="0 0 400 400" aria-hidden>
      <defs>
        <radialGradient id="sm-goal" cx="0.36" cy="0.24" r="0.84">
          <stop offset="0" stopColor={light} />
          <stop offset="0.45" stopColor={base} />
          <stop offset="1" stopColor={deep} />
        </radialGradient>
        <clipPath id="sm-goal-clip"><circle cx="200" cy="200" r="180" /></clipPath>
      </defs>
      <circle cx="200" cy="200" r="198" fill={light} opacity="0.14" />
      <circle cx="200" cy="200" r="180" fill="url(#sm-goal)" />
      <g clipPath="url(#sm-goal-clip)">
        <Crater x={92} y={118} r={24} color={spot} />
        <Crater x={290} y={84} r={17} color={spot} />
        <Crater x={214} y={170} r={34} color={spot} />
        <Crater x={320} y={214} r={26} color={spot} />
        <Crater x={112} y={250} r={30} color={spot} />
        <Crater x={236} y={300} r={24} color={spot} />
      </g>
      <ellipse cx="128" cy="70" rx="26" ry="11" transform="rotate(-34 128 70)" fill="#fff" opacity="0.6" />
    </svg>
  );
}

/** Zeros and small sparks. They stand still, so the picture is drawn once. */
const Stars = () => (
  <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
    {Array.from({ length: 46 }, (_, i) => {
      // Spread like the seeds of a sunflower: nowhere a heap, nowhere a hole.
      const x = (i * 247.2 + 31) % 400;
      const y = (i * 89.3 + 17) % 300;
      return i % 9 === 0 ? <path key={i} d={`M${x} ${y - 5}q1 4 5 5q-4 1-5 5q-1-4-5-5q4-1 5-5Z`} fill="#fff3c9" /> : <circle key={i} cx={x} cy={y} r={0.7 + (i % 4) * 0.35} fill="#fff" opacity={0.5 + (i % 3) * 0.2} />;
    })}
  </svg>
);

/** What hangs in the sky: how high, how far from the left in percent, and how large. */
const THINGS: { floor: number; left: number; size: number; is: ReactNode }[] = [
  { floor: 1.25, left: 2, size: 26, is: <Cloud /> },
  { floor: 1.95, left: 66, size: 34, is: <Cloud /> },
  { floor: 2.95, left: 78, size: 20, is: <HotAir /> },
  { floor: 2.78, left: 20, size: 38, is: <Cloud /> },
  { floor: 3.55, left: 56, size: 30, is: <Cloud tint="#e3d5fb" /> },
  { floor: 3.95, left: -4, size: 36, is: <Cloud tint="#e3d5fb" /> },
  { floor: 5.3, left: 70, size: 34, is: <Moon /> },
  { floor: 5.9, left: 6, size: 24, is: <Comet /> },
  { floor: 6.8, left: 40, size: 22, is: <Satellite /> },
  { floor: 7.35, left: 74, size: 42, is: <Ringed /> },
  { floor: 8, left: 3, size: 24, is: <Candy /> },
  { floor: 9.3, left: 62, size: 22, is: <Comet /> },
];

const World = memo(function World({ goal }: { goal: number }) {
  return (
    <>
      <span className="sm-meadow"><Meadow /></span>
      {THINGS.map(({ floor, left, size, is }) => (
        <span key={floor} className="sm-thing" style={{ '--floor': floor, '--thing': size, left: `${left}%` } as CSSProperties}>
          {is}
        </span>
      ))}
      <span className="sm-goal"><Goal which={goal} /></span>
    </>
  );
});
const StarField = memo(Stars);

const between = (value: number) => Math.min(1, Math.max(0, value));

/** `height`: 0 on the ground, `FLOORS` at the goal. */
export function Sky({ height, goal }: { height: number; goal: number }) {
  return (
    <>
      <span className="sm-dusk" style={{ opacity: between((height - 2) / 2.5) }} />
      <span className="sm-space" style={{ opacity: between((height - 3.6) / 2.6) }}><StarField /></span>
      <span className="sm-world" style={{ '--height': height } as CSSProperties}><World goal={goal} /></span>
    </>
  );
}
