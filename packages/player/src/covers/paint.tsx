import { useId, type ReactNode } from 'react';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** White paper with a crayon that has just drawn something on it. */
const Sheet = ({ children }: { children: ReactNode }) => (
  <g transform="rotate(-3 60 40)">
    <rect x="19" y="11" width="82" height="62" rx="6" fill="#1E2A5A" opacity="0.2" />
    <rect x="19" y="8.5" width="82" height="62" rx="6" fill="#CDBFEA" />
    <rect x="19" y="7" width="82" height="61" rx="6" fill="#FFFFFF" />
    {children}
  </g>
);
/** Its tip is at the point 0, 0. */
const Crayon = ({ x, y, turn = 38, color, light, deep }: { x: number; y: number; turn?: number; color: string; light: string; deep: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <path d="M-2.2 -1.4Q0 .8 2.2 -1.4L5 -9H-5Z" fill={color} stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M-6 -8.5H6V-33a3 3 0 0 0 -3 -3H-3a3 3 0 0 0 -3 3Z" fill={color} />
    <path d="M-6 -13H6V-31H-6Z" fill={deep} />
    <path d="M-6 -15.5H6M-6 -28.5H6" stroke={light} strokeWidth="1.3" />
    <path d="M-3 -17.5V-26.5" stroke={light} strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
    <path d="M3.4 -8.5H6V-33q0 -2 -1.4 -2.7Z" fill="#1E2A5A" opacity="0.16" />
  </g>
);
const RED = { color: '#EF4343', light: '#FF9C8F', deep: '#C9283C' };
const GREEN = { color: '#5FC458', light: '#B6EFA2', deep: '#2E9E5B' };
const BLUE = { color: '#2563EB', light: '#8DB2FF', deep: '#1B46B8' };

function Free({ hasStamps }: { hasStamps: boolean }) {
  const bands = ['#EF4343', '#FF9640', '#FFCB2E', '#5FC458', '#3E9BEA', '#8B5CF6'];
  return (
    <Sheet>
      {!hasStamps && (
        <>
          <circle cx="35" cy="22" r="6.5" fill="#FFCB2E" />
          <path d="M35 11.6v2M35 30.4v2M24.6 22h2M43.4 22h2M27.6 14.6l1.5 1.5M42.4 14.6l-1.5 1.5M27.6 29.4l1.5-1.5M42.4 29.4l-1.5-1.5" stroke="#FFCB2E" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M31 20q1.4-2.6 4-2.8" fill="none" stroke="#FFF3C4" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {bands.map((color, i) => (
        <path key={color} d={`M${33 + i * 2.9} 59A${27.5 - i * 2.9} ${27.5 - i * 2.9} 0 0 1 ${88 - i * 2.9} 59`} fill="none" stroke={color} strokeWidth="3.3" strokeLinecap="round" />
      ))}
      <Crayon x={88.5} y={58.5} {...RED} />
    </Sheet>
  );
}

function ColorIn() {
  const wing = 'M59 36C54 14 34 10 28 19C22 29 30 42 58 41Z';
  const low = 'M59 41C44 41 34 47 36 55C39 64 57 62 59 46Z';
  const line = { stroke: '#2C3A74', strokeWidth: 1.9, strokeLinejoin: 'round' as const };
  const other = 'translate(120 0) scale(-1 1)';
  return (
    <Sheet>
      <path d={low} fill="#FF9640" {...line} />
      <path d={wing} fill="#2563EB" {...line} />
      <circle cx="40" cy="25.5" r="5" fill="#FF7EB6" {...line} />
      <circle cx="47.5" cy="52" r="3.6" fill="#FFCB2E" {...line} />
      <path d="M31.5 22q2-4.5 6.5-5.2" fill="none" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" opacity="0.7" />
      <g transform={other}>
        <path d={low} fill="#FFFFFF" {...line} />
        <path d={wing} fill="#FFFFFF" {...line} />
        <circle cx="40" cy="25.5" r="5" fill="#FF7EB6" {...line} />
        <circle cx="47.5" cy="52" r="3.6" fill="#FFFFFF" {...line} />
      </g>
      <path d="M57.5 22q-1.5-6-5-8M62.5 22q1.5-6 5-8" fill="none" {...line} strokeLinecap="round" />
      <rect x="56.4" y="26" width="7.2" height="36" rx="3.6" fill="#8B5CF6" {...line} />
      <circle cx="60" cy="24.5" r="5" fill="#8B5CF6" {...line} />
      <circle cx="58.2" cy="24.2" r="0.9" fill="#2C3A74" />
      <circle cx="61.8" cy="24.2" r="0.9" fill="#2C3A74" />
      <Crayon x={78} y={52} {...GREEN} />
    </Sheet>
  );
}

function Mirror() {
  const strokes = [
    { d: 'M57 20C52 4 36 8 36 21C36 32 50 32 57 32', color: '#EF4343' },
    { d: 'M57 40C46 36 32 42 34 53C37 63 52 60 57 50', color: '#2CC3B2' },
    { d: 'M52 26a5 4 0 1 0 -.1 0', color: '#FFCB2E' },
  ];
  const half = strokes.map(({ d, color }) => (
    <g key={color} fill="none" strokeLinecap="round">
      <path d={d} stroke={color} strokeWidth="4.6" />
      <path d={d} stroke="#FFFFFF" strokeWidth="1.2" opacity="0.55" transform="translate(-0.7 -0.8)" />
    </g>
  ));
  return (
    <Sheet>
      <rect x="60" y="7" width="41" height="61" rx="6" fill="#DDF1FF" />
      {half}
      <g transform="translate(120 0) scale(-1 1)" opacity="0.8">{half}</g>
      <rect x="58.6" y="3" width="2.8" height="69" rx="1.4" fill="#8DB2FF" />
      <rect x="59.1" y="4" width="1" height="67" rx="0.5" fill="#FFFFFF" />
      <Crayon x={35} y={52} turn={-38} {...BLUE} />
    </Sheet>
  );
}

const TURN = 2 * Math.PI;
/** A pen in a wheel with 27 teeth that rolls around in a ring with 72. */
const flower = (size: number, hole: number) => {
  const [r, turns] = [27 / 72, 3];
  const points = Array.from({ length: 220 }, (_, i) => {
    const a = (i / 220) * turns * TURN;
    const b = ((1 - r) / r) * a;
    return `${((1 - r) * Math.cos(a) + r * hole * Math.cos(b)) * size} ${((1 - r) * Math.sin(a) - r * hole * Math.sin(b)) * size}`;
  });
  return `M${points.map((point) => point.split(' ').map((value) => Number(value).toFixed(1)).join(' ')).join('L')}Z`;
};
const teeth = (radius: number, count: number, height: number) =>
  `M${Array.from({ length: count * 4 }, (_, i) => {
    const [a, far] = [((i + 0.5) / (count * 4)) * TURN, radius + (i % 4 < 2 ? height : -height)];
    return `${(Math.cos(a) * far).toFixed(1)} ${(Math.sin(a) * far).toFixed(1)}`;
  }).join('L')}Z`;

function Wheels() {
  const id = useId();
  return (
    <g transform="translate(60 40)">
      <defs>
        <linearGradient id={`${id}ring`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8FD0FF" />
          <stop offset="0.5" stopColor="#3D7CF5" />
          <stop offset="1" stopColor="#2746B8" />
        </linearGradient>
        <radialGradient id={`${id}wheel`} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#FFC9DF" />
          <stop offset="0.6" stopColor="#FF7EB6" />
          <stop offset="1" stopColor="#D9488C" />
        </radialGradient>
      </defs>
      <circle cy="3" r="37" fill="#1E2A5A" opacity="0.2" />
      <circle r="37" fill={`url(#${id}ring)`} />
      <path d={teeth(31.5, 48, 0.8)} fill="#FFFFFF" />
      <path d="M-33 -9A34.2 34.2 0 0 1 -9 -33" fill="none" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" opacity="0.85" />
      <g fill="none" strokeWidth="1.3" strokeLinejoin="round">
        <path d={flower(29.5, 0.9)} stroke="#2563EB" />
        <path d={flower(29.5, 0.45)} stroke="#FF9640" />
      </g>
      <g transform="translate(13.5 13.5)">
        <path d={teeth(11.4, 18, 0.8)} fill={`url(#${id}wheel)`} fillOpacity="0.86" stroke="#D9488C" strokeWidth="0.7" />
        <circle r="8.6" fill="none" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.7" />
        <circle r="1.6" fill="#D9488C" stroke="#FFC9DF" strokeWidth="0.6" />
        <circle cx="-4.5" cy="4.5" r="1.2" fill="#A02865" />
      </g>
      <Crayon x={20} y={7.5} {...RED} />
    </g>
  );
}

const COVERS: Partial<Record<string, () => ReactNode>> = { 'color-in': ColorIn, mirror: Mirror, wheels: Wheels };

/** Something on top of the drawing, in hundredths of its width. */
const At = ({ x, y, size, turn, children }: { x: number; y: number; size: number; turn: number; children: ReactNode }) => (
  <span style={{ position: 'absolute', left: `${x}cqw`, top: `${y}cqw`, width: `${size}cqw`, transform: `rotate(${turn}deg)` }}>
    <span style={{ display: 'block', aspectRatio: 1 }}>{children}</span>
  </span>
);
/** Where the first two pictures were stamped, above both ends of the rainbow. */
const STAMPED = [{ x: 19, y: 9, turn: -8 }, { x: 72, y: 5, turn: 7 }];

function Cover({ config, pictures, show }: CoverProps) {
  const Look = COVERS[config.mode];
  const stamps = Look ? [] : pictures.filter(({ kind }) => kind !== 'background').slice(0, STAMPED.length);
  return (
    <>
      <Scene>{Look ? <Look /> : <Free hasStamps={stamps.length > 0} />}</Scene>
      {stamps.map((picture, i) => (
        <At key={picture.id} size={21} {...STAMPED[i]}>{show(picture)}</At>
      ))}
    </>
  );
}

export const cover: EngineCover = { icon: 'paint', Cover };
