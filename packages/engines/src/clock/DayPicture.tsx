import { useId, type ReactNode } from 'react';
import { lampAt, lightAt, type Light, type Moment } from './day.ts';

const SKIES: Record<Light, { top: string; low: string; hill: string; hillDeep: string }> = {
  night: { top: '#1F2A6E', low: '#5C63CE', hill: '#3E63B5', hillDeep: '#2B3F93' },
  dawn: { top: '#8FC4FF', low: '#FFE0B5', hill: '#A8DB7A', hillDeep: '#63B565' },
  day: { top: '#55B4FF', low: '#CFF0FF', hill: '#8FD96B', hillDeep: '#3FAA5C' },
  dusk: { top: '#6A54CC', low: '#FFAA7E', hill: '#5FA978', hillDeep: '#2F7A72' },
};

const Cloud = ({ x, y, size = 1, tone = '#FFF' }: { x: number; y: number; size?: number; tone?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`} fill={tone}>
    <circle cx="-7" r="5" /><circle r="7.500" cy="-2.500" /><circle cx="8" r="5.500" /><rect x="-12" y="-.5" width="25.500" height="6" rx="3" />
  </g>
);
const Star = ({ x, y, r = 1.5 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} fill="#FFF3B8" />;

/** A little house, so that a sky alone is a picture as well. In the evening somebody is at home. */
const House = ({ isLit }: { isLit: boolean }) => (
  <g transform="translate(66 63)">
    <rect x="-13" width="26" height="22" rx="3" fill="#FFF1DA" />
    <path d="M5 0h8v19a3 3 0 0 1-3 3H5Z" fill="#E9B985" opacity=".7" />
    <path d="M0-14 15 0H-15Z" fill="#F4525C" stroke="#F4525C" strokeWidth="4.500" strokeLinejoin="round" />
    <path d="M1-14 15 0H4Z" fill="#B52A55" opacity=".5" />
    <rect x="-8" y="6" width="8" height="8" rx="2" fill={isLit ? '#FFD84F' : '#7CC4F5'} />
    <path d="M3 22v-9a3 3 0 0 1 6 0v9Z" fill="#8E5A34" />
  </g>
);

const Bed = ({ isNight }: { isNight: boolean }) => (
  <g>
    <rect x="17" y="50" width="6" height="32" rx="3" fill="#C98A4B" /><rect x="77" y="60" width="6" height="22" rx="3" fill="#C98A4B" />
    <rect x="18" y="68" width="64" height="9" rx="4" fill="#A86B35" />
    <ellipse cx="32" cy="63" rx="10" ry="6" fill="#FFF" /><ellipse cx="34" cy="65" rx="8" ry="4" fill="#D5DEF7" />
    {isNight ? <g><circle cx="37" cy="57" r="8.500" fill="#FFD9B8" /><path d="M29 54a8.500 8.500 0 0 1 16-2c-5-1-11-1-16 2Z" fill="#7A4A2B" /><path d="M36 58q1.500 1.500 3 0M41 58q1.300 1.500 2.600 0" stroke="#1E2A5A" strokeWidth="1.200" fill="none" strokeLinecap="round" /></g> : null}
    <path d={isNight ? 'M40 66c4-9 24-11 41-3v11H40Z' : 'M47 68c9-6 24-9 34-6v12H47Z'} fill="#8453EE" />
    <path d={isNight ? 'M62 59c8 0 14 2 19 4v11H66Z' : 'M66 62c6-1 11-1 15 0v12H68Z'} fill="#5224B4" opacity=".45" />
  </g>
);

const Table = ({ children }: { children: ReactNode }) => (
  <g>
    <rect x="12" y="70" width="76" height="8" rx="4" fill="#E5AE6A" /><path d="M14 75h72a4 4 0 0 1-2 3H16a4 4 0 0 1-2-3Z" fill="#A86B35" />
    <rect x="20" y="77" width="6" height="16" rx="2" fill="#A86B35" /><rect x="74" y="77" width="6" height="16" rx="2" fill="#A86B35" />
    {children}
  </g>
);

const THINGS: Record<Moment, () => ReactNode> = {
  wake: () => <Bed isNight={false} />,
  sleep: () => <Bed isNight />,
  breakfast: () => (
    <Table>
      <path d="M23 53h30c0 11-6 17-15 17s-15-6-15-17Z" fill="#3F78F2" /><path d="M41 69c7-2 12-7 12-16h-6c0 8-2 13-6 16Z" fill="#1B46B8" opacity=".6" />
      <ellipse cx="38" cy="53" rx="15" ry="4" fill="#FFF" /><circle cx="33" cy="52" r="2.500" fill="#F4525C" /><circle cx="41" cy="53" r="2.500" fill="#F4525C" /><circle cx="38" cy="51" r="2" fill="#FFB52E" />
      <path d="M61 49h15l-2 21H63Z" fill="#FFF6E5" /><path d="M62 55h13.500l-1.500 15H63Z" fill="#FFA63D" /><path d="M71 55h4.500L74 70h-4Z" fill="#E06A12" opacity=".5" />
    </Table>
  ),
  school: () => (
    <g>
      <rect x="20" y="50" width="60" height="34" rx="3" fill="#FFE3B3" /><path d="M66 50h14v31a3 3 0 0 1-3 3H66Z" fill="#E3A35C" opacity=".5" />
      <path d="M17 51 24 39H76L83 51Z" fill="#F4525C" stroke="#F4525C" strokeWidth="3" strokeLinejoin="round" />
      <path d="M36 50V36L50 25 64 36V50Z" fill="#FFF1DA" /><path d="M34 37 50 23 66 37" fill="none" stroke="#B52A55" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="41" r="6" fill="#FFF" stroke="#3F78F2" strokeWidth="2" /><path d="M50 38v3l2 1.500" stroke="#1E2A5A" strokeWidth="1.500" fill="none" strokeLinecap="round" />
      <path d="M43 84V67a7 7 0 0 1 14 0v17Z" fill="#8E5A34" />
      {[25, 34, 60, 69].map((x) => <rect key={x} x={x} y="58" width="7" height="9" rx="2" fill="#6FBDF7" />)}
    </g>
  ),
  lunch: () => (
    <Table>
      <ellipse cx="50" cy="67" rx="25" ry="5" fill="#D5DEF7" /><ellipse cx="50" cy="65" rx="25" ry="5" fill="#FFF" />
      <path d="M33 64c0-9 7-15 16-15s17 6 17 15Z" fill="#FFD355" /><path d="M36 61q4-8 8-1t8 0 11 1" stroke="#F2A41F" strokeWidth="2.500" fill="none" strokeLinecap="round" />
      <circle cx="44" cy="52" r="5" fill="#F4525C" /><circle cx="53" cy="50" r="5.500" fill="#F4525C" /><circle cx="51.500" cy="48.500" r="1.500" fill="#FFF" opacity=".8" /><path d="M48 47c2-4 5-5 9-4-1 4-4 6-9 4Z" fill="#3FAA5C" />
      <path d="M81 48v20M78 48v6a3 3 0 0 0 6 0v-6" stroke="#8593C4" strokeWidth="2.500" fill="none" strokeLinecap="round" />
    </Table>
  ),
  play: () => (
    <g>
      <path d="M36 34V82M50 34V82" stroke="#F08C1A" strokeWidth="4.500" strokeLinecap="round" /><path d="M36 46H50M36 57H50M36 68H50" stroke="#FFC23A" strokeWidth="4" strokeLinecap="round" />
      <path d="M50 42C62 44 62 76 84 78" stroke="#B52A55" strokeWidth="10" fill="none" strokeLinecap="round" transform="translate(0 2)" /><path d="M50 42C62 44 62 76 84 78" stroke="#FF6B6B" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M33 33 43 22 54 33Z" fill="#8453EE" stroke="#8453EE" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="21" cy="77" r="8" fill="#3F78F2" /><path d="M14 73q7 5 14 0" stroke="#FFF" strokeWidth="3" fill="none" /><circle cx="18" cy="73" r="1.800" fill="#FFF" opacity=".9" />
    </g>
  ),
  read: () => (
    <g>
      <path d="M50 58c-9-7-22-8-33-4v26c11-4 24-3 33 4 9-7 22-8 33-4V54c-11-4-24-3-33 4Z" fill="#14B8A6" stroke="#0E8F86" strokeWidth="3" strokeLinejoin="round" />
      <path d="M50 56c-8-6-19-7-29-4v24c10-3 21-2 29 4Z" fill="#FFF" /><path d="M50 56c8-6 19-7 29-4v24c-10-3-21-2-29 4Z" fill="#EAF0FF" />
      <path d="M27 59q8-1 17 3M27 66q8-1 17 3" stroke="#B7C4E6" strokeWidth="2.500" fill="none" strokeLinecap="round" /><circle cx="64" cy="64" r="6" fill="#FFB52E" /><path d="M57 72q7-3 14-2" stroke="#3FAA5C" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  ),
  dinner: () => (
    <Table>
      <path d="M31 48h38v14a8 8 0 0 1-8 8H39a8 8 0 0 1-8-8Z" fill="#F4525C" /><path d="M60 48h9v14a8 8 0 0 1-8 8h-5c4-4 4-14 4-22Z" fill="#B52A55" opacity=".7" />
      <path d="M31 53h-6M69 53h6" stroke="#B52A55" strokeWidth="5" strokeLinecap="round" /><rect x="28" y="43" width="44" height="7" rx="3.500" fill="#FF8D8D" /><circle cx="50" cy="40" r="4" fill="#B52A55" />
      <path d="M41 34q-4-5 0-9t0-9M58 34q-4-5 0-9t0-9" stroke="#FFF" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".85" />
    </Table>
  ),
};

/** A round picture of 100 x 100: the sky at this time, and what children do then. Never mirrored, because the sun goes its way from left to right. */
export function DayPicture({ time, moment, rim = '#FFF' }: { time: number; moment?: Moment; rim?: string }) {
  const id = useId();
  const light = lightAt(time);
  const sky = SKIES[light];
  const lamp = lampAt(time);
  const isDark = light === 'night';
  const Thing = moment && THINGS[moment];
  return (
    <>
      <defs>
        <linearGradient id={`${id}sky`} x2="0" y2="1"><stop offset="0" stopColor={sky.top} /><stop offset=".75" stopColor={sky.low} /></linearGradient>
        <linearGradient id={`${id}hill`} x2=".6" y2="1"><stop offset="0" stopColor={sky.hill} /><stop offset="1" stopColor={sky.hillDeep} /></linearGradient>
        <clipPath id={`${id}clip`}><circle cx="50" cy="50" r="46" /></clipPath>
      </defs>
      <circle cx="50" cy="52.500" r="49" fill="#1E2A5A" opacity=".22" />
      <circle cx="50" cy="50" r="49.500" fill={rim} />
      <g clipPath={`url(#${id}clip)`}>
        <rect width="100" height="100" fill={`url(#${id}sky)`} />
        {isDark && <><Star x={24} y={24} /><Star x={44} y={14} r={1.200} /><Star x={72} y={22} r={1.800} /><Star x={84} y={42} /><Star x={14} y={44} r={1.200} /><Star x={58} y={32} r={1.200} /></>}
        {light === 'dusk' && <><Star x={24} y={20} r={1.200} /><Star x={40} y={12} r={1} /></>}
        {isDark ? (
          <g transform={`translate(${lamp.x} ${lamp.y})`}><circle r="13" fill="#FFF3B8" opacity=".18" /><path d="M4-9A9.500 9.500 0 1 0 9 4 8 8 0 0 1 4-9Z" fill="#FFE27A" /></g>
        ) : (
          <g transform={`translate(${lamp.x} ${lamp.y})`}><circle r="15" fill="#FFF3B8" opacity=".45" /><circle r="10.500" fill={light === 'dusk' ? '#FF8A3D' : '#FFC83A'} /><ellipse cx="-3.500" cy="-4" rx="3" ry="2" fill="#FFF" opacity=".75" transform="rotate(-30 -3.500 -4)" /></g>
        )}
        {!isDark && <><Cloud x={light === 'day' ? 24 : 76} y={34} size={0.85} tone={light === 'dusk' ? '#FFC7B8' : '#FFF'} /></>}
        <path d="M-4 78c18-12 34-12 52-4s36 6 60-4v36H-4Z" fill={`url(#${id}hill)`} />
        {Thing ? <Thing /> : <House isLit={light === 'dusk' || isDark} />}
      </g>
      <path d="M12 34A41 41 0 0 1 32 13" fill="none" stroke="#FFF" strokeWidth="4" strokeLinecap="round" opacity=".6" />
    </>
  );
}
