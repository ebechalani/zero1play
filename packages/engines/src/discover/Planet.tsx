// The Sun, its planets and two companions as vinyl balls. Their surface is twice as long as the ball
// is wide, so that it can glide past and the ball seems to turn.
import { memo, useId, type ReactNode } from 'react';
import type { SkyId } from './pools.ts';

/** Length of a surface before it repeats itself. */
const TURN = 80;
/** Light, body and shade of each ball. */
const TONES: Record<SkyId, [string, string, string]> = {
  sun: ['#FFF3B0', '#FFC72E', '#F2801C'],
  mercury: ['#E9E0D8', '#B8A89C', '#6F5A6B'],
  venus: ['#FFF0C2', '#F3C163', '#C06A2C'],
  earth: ['#9AD0FF', '#2E7FEA', '#1B2F8E'],
  mars: ['#FFB38A', '#E4633C', '#96283F'],
  jupiter: ['#FFF1DA', '#EFC79A', '#A8583A'],
  saturn: ['#FFF4CC', '#F0CF7E', '#B9763A'],
  uranus: ['#E2FFFC', '#93E3E4', '#2E8FA8'],
  neptune: ['#9DBBFF', '#3B66EA', '#2A258E'],
  moon: ['#FFFFFF', '#D5DBEC', '#7E89B8'],
  pluto: ['#FFF3E2', '#DDBB98', '#8C5A5C'],
};

const wave = (y: number, height: number, bend = 3) => `M0 ${y}q20 ${-bend} 40 0t40 0t40 0t40 0v${height}q-20 ${bend} -40 0t-40 0t-40 0t-40 0Z`;
const Spots = ({ at, fill }: { at: [x: number, y: number, rx: number, ry?: number][]; fill: string }) => (
  <g fill={fill}>
    {at.map(([x, y, rx, ry = rx * 0.85]) => (
      <ellipse key={`${x} ${y}`} cx={x} cy={y} rx={rx} ry={ry} />
    ))}
  </g>
);

/** One turn of each surface, 80 wide and from 10 to 90 high. */
const SURFACES: Record<SkyId, ReactNode> = {
  sun: (
    <g opacity="0.55">
      <path d={wave(30, 5, 6)} fill="#FF9F1C" />
      <path d={wave(58, 7, -6)} fill="#FF9F1C" />
      <Spots fill="#FFF3B0" at={[[22, 46, 8, 3], [62, 24, 6, 2.5], [48, 76, 9, 3]]} />
    </g>
  ),
  mercury: (
    <>
      <Spots fill="#927F7C" at={[[18, 34, 8], [46, 60, 11], [68, 30, 6], [22, 72, 6], [60, 80, 5], [40, 22, 4]]} />
      <Spots fill="#CFC2B7" at={[[16.5, 32.5, 6], [44, 58, 8.5], [67, 29, 4.2], [21, 71, 4.2], [59.2, 79.2, 3.3], [39.3, 21.3, 2.6]]} />
    </>
  ),
  venus: (
    <>
      <path d={wave(24, 8, 7)} fill="#FFE3A0" />
      <path d={wave(46, 6, -8)} fill="#E09A48" opacity="0.7" />
      <path d={wave(56, 9, 6)} fill="#FFE3A0" opacity="0.8" />
      <path d={wave(76, 5, -5)} fill="#E09A48" opacity="0.7" />
    </>
  ),
  earth: (
    <>
      <path d="M8 26c6-8 18-8 24-3 5 4 0 8-4 11s-2 8-7 9-7-5-10-7-6-6-3-10ZM24 48c6-3 13 1 13 7s-6 12-9 18-7-1-7-8-3-14 3-17Z" fill="#54C466" />
      <path d="M48 24c8-6 22-5 26 1s-2 11-7 12 0 8-5 15-10 8-11 1-7-8-8-15 0-10 5-14ZM62 66c5-3 11 0 11 4s-7 6-11 4-4-6 0-8Z" fill="#54C466" />
      <path d="M12 24c5-5 13-5 17-2M50 24c6-4 14-4 18-1" fill="none" stroke="#A8E57E" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 8h80v7q-20 5-40 1T0 15ZM0 92h80v-9q-20-5-40-1T0 83Z" fill="#fff" />
      <path d="M4 44h16M30 38h12M56 58h18M34 70h14M66 40h8" stroke="#fff" strokeOpacity="0.85" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  mars: (
    <>
      <path d="M6 40c8-8 20-6 26 0s14 2 18 8-8 12-18 10-14 2-22-4-10-8-4-14ZM54 28c6-5 16-2 16 3s-8 8-14 6-6-6-2-9ZM52 68c6-4 18-2 18 4s-12 8-18 4-4-6 0-8Z" fill="#BC4334" />
      <path d={'M0 8h80v7q-20 6-40 1T0 15Z'} fill="#FFF4EA" />
      <Spots fill="#F58B5E" at={[[20, 72, 6], [66, 50, 4], [40, 30, 4]]} />
    </>
  ),
  jupiter: (
    <>
      <path d={wave(20, 7, 2)} fill="#C98357" />
      <path d={wave(33, 4, -2)} fill="#FFF7E8" />
      <path d={wave(41, 11, 3)} fill="#BE6E49" />
      <path d={wave(58, 5, -2)} fill="#FFF7E8" />
      <path d={wave(68, 6, 2)} fill="#D39A6B" />
      <path d={wave(81, 5, 2)} fill="#B7714F" />
      <ellipse cx="54" cy="60" rx="12" ry="7.5" fill="#FBE3C4" />
      <ellipse cx="54" cy="60" rx="9" ry="5.3" fill="#E2503F" />
      <ellipse cx="52.5" cy="58.7" rx="5" ry="2.4" fill="#F58B6B" />
    </>
  ),
  saturn: (
    <>
      <path d={wave(26, 6, 2)} fill="#DDAE59" />
      <path d={wave(42, 5, -2)} fill="#FFF6D8" />
      <path d={wave(54, 7, 2)} fill="#D9A251" />
      <path d={wave(70, 5, 2)} fill="#E8C274" />
    </>
  ),
  uranus: (
    <>
      <path d={wave(30, 7, 2)} fill="#B8F3F0" />
      <path d={wave(56, 6, -2)} fill="#79D3DA" />
      <path d={wave(74, 6, 2)} fill="#B8F3F0" opacity="0.8" />
    </>
  ),
  neptune: (
    <>
      <path d={wave(26, 6, 3)} fill="#5C86FA" />
      <path d={wave(64, 7, -3)} fill="#2A48C4" />
      <ellipse cx="30" cy="50" rx="11" ry="6" fill="#2A38A8" />
      <path d="M20 41h18M50 34h14M56 58h16M12 74h14" stroke="#E4ECFF" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  moon: (
    <>
      <path d="M10 30c8-8 20-6 24 1s0 14-9 14-22-7-15-15ZM44 50c8-6 20-3 21 5s-9 12-17 10-10-11-4-15Z" fill="#AEB8D8" />
      <Spots fill="#99A4CB" at={[[62, 28, 6], [24, 66, 7], [44, 80, 4], [70, 74, 4]]} />
      <Spots fill="#E6EAF5" at={[[61, 27, 4.3], [23, 65, 5], [43.5, 79.5, 2.7], [69.5, 73.5, 2.7]]} />
    </>
  ),
  pluto: (
    <>
      <path d={wave(20, 9, 5)} fill="#B98468" opacity="0.7" />
      <path d="M40 80C22 66 18 56 24 50s14-3 16 4c2-7 10-10 16-4s2 16-16 30Z" fill="#FFF6E9" />
      <Spots fill="#A4705D" at={[[12, 66, 6, 4], [70, 40, 7, 4], [70, 74, 5, 4]]} />
    </>
  ),
};

/** How big a ball is in its picture: rings and rays need room around it. */
const SIZES: Partial<Record<SkyId, number>> = { sun: 0.8, saturn: 0.66, uranus: 0.86 };
const sizeOf = (id: SkyId) => SIZES[id] ?? 1.12;
/** The width of the ball as a share of its picture. */
export const ballOf = (id: SkyId) => sizeOf(id) * 0.8;

const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);

export interface PlanetProps {
  id: SkyId;
  /** The surface glides past. */
  turns?: boolean;
  /** Without the rays of the Sun, where only its size counts. */
  isBare?: boolean;
  className?: string;
}

export const Planet = memo(function Planet({ id, turns = false, isBare = false, className }: PlanetProps) {
  const own = useId();
  const [light, base, shade] = TONES[id];
  const isSun = id === 'sun';
  const hasRings = id === 'saturn';
  const size = sizeOf(id);
  const ring = (half: 'back' | 'front') => {
    // The upper half of the ring runs behind the ball, the lower one in front of it.
    const sweep = half === 'back' ? 1 : 0;
    const arc = (rx: number, ry: number) => `M${50 - rx} 50A${rx} ${ry} 0 0 ${sweep} ${50 + rx} 50`;
    return hasRings ? (
      <g fill="none" strokeLinecap="butt">
        <path d={arc(43, 12.5)} stroke={half === 'back' ? '#B9763A' : '#E9BE73'} strokeWidth="9" />
        <path d={arc(41, 11.5)} stroke={half === 'back' ? '#D9A251' : '#FFE9B0'} strokeWidth="3.5" />
        <path d={arc(35, 9)} stroke={half === 'back' ? '#93593A' : '#C98A4B'} strokeWidth="3" />
      </g>
    ) : (
      <path d={arc(47, 8)} fill="none" stroke={half === 'back' ? '#5FB9C4' : '#E2FFFC'} strokeWidth="2" />
    );
  };
  const tilt = hasRings ? -14 : id === 'uranus' ? -78 : id === 'earth' || id === 'mars' ? 20 : 0;
  return (
    <svg viewBox="0 0 100 100" className={className} data-turns={turns || undefined} aria-hidden="true">
      <defs>
        <radialGradient id={`${own}b`} cx="0.32" cy="0.26" r="0.9">
          <stop offset="0" stopColor={light} />
          <stop offset="0.45" stopColor={base} />
        </radialGradient>
        <radialGradient id={`${own}s`} cx="0.34" cy="0.3" r="0.78">
          <stop offset="0" stopColor={light} stopOpacity={isSun ? 0.5 : 0.42} />
          <stop offset="0.4" stopColor={base} stopOpacity="0" />
          <stop offset="0.72" stopColor={shade} stopOpacity={isSun ? 0.1 : 0.22} />
          <stop offset="1" stopColor={shade} stopOpacity={isSun ? 0.7 : 0.95} />
        </radialGradient>
        {isSun && (
          <radialGradient id={`${own}h`}>
            <stop offset="0.6" stopColor="#FFD968" stopOpacity="0.9" />
            <stop offset="1" stopColor="#FF9F3C" stopOpacity="0" />
          </radialGradient>
        )}
        <clipPath id={`${own}c`}>
          <circle cx="50" cy="50" r="40" />
        </clipPath>
      </defs>
      {isSun && !isBare && (
        <g>
          <circle cx="50" cy="50" r="50" fill={`url(#${own}h)`} />
          {RAYS.map((angle) => (
            <path key={angle} d={angle % 60 ? 'M50 9.5V6.5' : 'M50 9.5V3.5'} transform={`rotate(${angle} 50 50)`} stroke={angle % 60 ? '#FFE08A' : '#FFB52E'} strokeWidth="6" strokeLinecap="round" />
          ))}
        </g>
      )}
      {(hasRings || id === 'uranus') && <g transform={`rotate(${tilt} 50 50)`}>{ring('back')}</g>}
      <g transform={`translate(50 50) scale(${size}) translate(-50 -50)`}>
        <circle cx="50" cy="50" r="40" fill={`url(#${own}b)`} />
        <g clipPath={`url(#${own}c)`}>
          <g transform={`rotate(${tilt} 50 50)`}>
            <g className="di-surface">
              {[-1, 0, 1].map((turn) => (
                <g key={turn} transform={`translate(${10 + turn * TURN} 0)`}>
                  {SURFACES[id]}
                </g>
              ))}
            </g>
          </g>
        </g>
        <circle cx="50" cy="50" r="40" fill={`url(#${own}s)`} />
        <ellipse cx="33" cy="27" rx="9" ry="4.8" transform="rotate(-34 33 27)" fill="#fff" opacity="0.72" />
      </g>
      {(hasRings || id === 'uranus') && <g transform={`rotate(${tilt} 50 50)`}>{ring('front')}</g>}
    </svg>
  );
});
