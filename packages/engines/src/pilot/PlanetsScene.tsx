// Stars, planets with the rings of their pull, and the station. Everything is round.
import { createRng } from '@zero1/core';
import { Paints, paint, Shine, VINYL } from './paint.tsx';
import type { Planet } from './planets.ts';

export function Stars({ seed, width, height }: { seed: number; width: number; height: number }) {
  const rng = createRng(seed + 1);
  const unit = Math.min(width, height) / 100;
  return (
    <svg className="pi-layer" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <linearGradient id="pi-space" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#1A1F57" />
        <stop offset="0.55" stopColor="#2B2A78" />
        <stop offset="1" stopColor="#4A3796" />
      </linearGradient>
      <radialGradient id="pi-haze">
        <stop offset="0" stopColor="#CDB8FF" stopOpacity="0.34" />
        <stop offset="1" stopColor="#CDB8FF" stopOpacity="0" />
      </radialGradient>
      <rect x="-20" y="-20" width={width + 40} height={height + 40} fill="url(#pi-space)" />
      <ellipse cx={width * 0.24} cy={height * 0.86} rx={width * 0.42} ry={height * 0.3} fill="url(#pi-haze)" />
      <ellipse cx={width * 0.82} cy={height * 0.12} rx={width * 0.34} ry={height * 0.26} fill="url(#pi-haze)" />
      {Array.from({ length: 70 }, (_, i) => {
        const [x, y, size] = [rng.next() * width, rng.next() * height, rng.next()];
        return <circle key={i} cx={x} cy={y} r={unit * (0.16 + size * 0.36)} fill={size > 0.82 ? '#FFE08A' : '#fff'} opacity={0.4 + size * 0.5} />;
      })}
    </svg>
  );
}

const COLORS = ['orange', 'yellow', 'turquoise', 'coral', 'pink'] as const;

/** What a planet looks like, on a ball with the radius 10. */
function Skin({ look }: { look: number }) {
  const P = 'pi-planet';
  const deep = VINYL[COLORS[look]][2];
  if (look === 0)
    return (
      <g fill="none" strokeLinecap="round">
        <path d="M-9 -4 Q0 -1.4 9 -4" stroke="#FFF1DC" strokeWidth="2" opacity="0.75" />
        <path d="M-9.8 0.6 Q0 3.4 9.8 0.6" stroke={deep} strokeWidth="1.7" opacity="0.6" />
        <path d="M-8.4 5 Q0 7.6 8.4 5" stroke="#FFF1DC" strokeWidth="1.5" opacity="0.65" />
        <ellipse cx="3.6" cy="4" rx="2.3" ry="1.4" fill="#E0455A" opacity="0.75" />
      </g>
    );
  if (look === 1) return <path d="M-9.4 -2 Q0 0.8 9.4 -2 M-8.6 4 Q0 6.6 8.6 4" fill="none" stroke={deep} strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />;
  if (look === 2)
    return (
      <g fill="#fff" opacity="0.62">
        <path d="M-5.6 -8 Q0 -5.4 5.6 -8 Q0 -11.4 -5.6 -8 Z" />
        <ellipse cx="-3.4" cy="2.4" rx="3.6" ry="1.5" />
        <ellipse cx="4.6" cy="-1.4" rx="2.8" ry="1.2" />
        <ellipse cx="2.6" cy="6" rx="3.2" ry="1.2" />
      </g>
    );
  if (look === 3)
    return (
      <g fill={deep} opacity="0.55">
        <circle cx="-3.6" cy="1.8" r="2.4" />
        <circle cx="3.8" cy="-3.6" r="1.8" />
        <circle cx="3.2" cy="4.8" r="1.5" />
        <circle cx="-1.2" cy="-6" r="1.1" />
      </g>
    );
  return (
    <g>
      <path d="M-8.8 -4.4 Q-2 -7 3 -3.4 T9.4 -3 M-9.8 1.6 Q-4 -1.2 1 2.2 T9.6 2.6 M-7 7 Q-1 4.4 4 7.4" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" opacity="0.6" />
      <circle cx="-3" cy="-1.6" r="1.3" fill={paint(P, 'purple')} opacity="0.7" />
    </g>
  );
}

/** How far the rings reach, as a share of the radius. */
const RINGS = [1.5, 2.05, 2.7];
export const PLANET_REACH = 2.8;

export function PlanetDrawing({ planet: { look }, isFlowing }: { planet: Planet; isFlowing: boolean }) {
  const P = 'pi-planet';
  const reach = 10 * PLANET_REACH;
  return (
    <svg viewBox={`${-reach} ${-reach} ${2 * reach} ${2 * reach}`} aria-hidden="true">
      <Paints prefix={P} colors={[...COLORS, 'purple', 'wood']} />
      <radialGradient id="pi-pull-well">
        <stop offset="0.3" stopColor="#CFE0FF" stopOpacity="0.3" />
        <stop offset="1" stopColor="#CFE0FF" stopOpacity="0" />
      </radialGradient>
      <circle r={reach} fill="url(#pi-pull-well)" />
      {/* The rings run inwards, the way everything is pulled. In calm mode they keep still. */}
      {RINGS.map((share, i) => (
        <circle key={share} className={isFlowing ? 'pi-pull-ring' : undefined} style={{ animationDelay: `${-i * 1.2}s` }} r={isFlowing ? reach : share * 10} fill="none" stroke="#E4EDFF" strokeWidth={isFlowing ? 0.9 : 0.8} opacity={isFlowing ? undefined : 0.62 - i * 0.16} />
      ))}
      <circle cx="0.8" cy="1.2" r="10" fill="#141C44" opacity="0.35" />
      {look === 1 && <path d="M-15.4 4.4 A16.4 4.2 -14 0 1 15.4 -4.4" fill="none" stroke={VINYL.wood[2]} strokeWidth="2.5" strokeLinecap="round" />}
      <circle r="10" fill={paint(P, COLORS[look])} />
      <clipPath id="pi-planet-ball">
        <circle r="10" />
      </clipPath>
      <g clipPath="url(#pi-planet-ball)">
        <Skin look={look} />
      </g>
      <path d="M-9.1 4.2 A10 10 0 0 0 9.8 -2 A10.6 10.6 0 0 1 -9.1 4.2 Z" fill={VINYL[COLORS[look]][2]} opacity="0.35" />
      {look === 1 && <path d="M-15.4 4.4 A16.4 4.2 -14 0 0 15.4 -4.4" fill="none" stroke={VINYL.wood[0]} strokeWidth="2.5" strokeLinecap="round" />}
      <Shine x={-4.4} y={-5.4} rx={2.4} />
    </svg>
  );
}

/** A Zero with four wings that catch the sun. Its opening has the radius 10. */
export const STATION_REACH = 24;
export function StationDrawing({ beam }: { beam: string }) {
  const P = 'pi-station';
  return (
    <svg viewBox={`${-STATION_REACH} ${-STATION_REACH} ${2 * STATION_REACH} ${2 * STATION_REACH}`} aria-hidden="true">
      <Paints prefix={P} colors={['snow', 'blue', 'turquoise', 'yellow', 'slate', 'coral']} />
      <radialGradient id="pi-dock">
        <stop offset="0" stopColor="#FFFBE6" />
        <stop offset="0.65" stopColor="#FFE9A8" />
        <stop offset="1" stopColor="#FFC94D" />
      </radialGradient>
      <linearGradient id="pi-pulling" x1="-50" x2="-6" y1="0" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#FFE08A" stopOpacity="0" />
        <stop offset="1" stopColor="#FFE08A" stopOpacity="0.55" />
      </linearGradient>
      {/* It is switched on after the first bump. */}
      <g className="pi-tractor" fill="url(#pi-pulling)">
        <path d="M-50 -24 L-6 -9 V9 L-50 24 Z M-50 -13 L-6 -5 V5 L-50 13 Z" transform={beam} />
      </g>
      {[45, 135, 225, 315].map((turn) => (
        <g key={turn} transform={`rotate(${turn})`}>
          <rect x="12" y="-0.8" width="5" height="1.6" fill={paint(P, 'slate')} />
          <rect x="15.4" y="-3.4" width="8" height="6.8" rx="1.8" fill={paint(P, 'blue')} />
          <path d="M18.1 -3 V3 M20.8 -3 V3 M16 0 H22.8" stroke="#93B8FF" strokeWidth="0.45" />
        </g>
      ))}
      <circle r="11" fill="url(#pi-dock)" />
      <circle r="12" fill="none" stroke="#141C44" strokeWidth="4.4" opacity="0.3" transform="translate(0.5 0.9)" />
      <circle r="12" fill="none" stroke={paint(P, 'snow')} strokeWidth="4.4" />
      <circle r="10.2" fill="none" stroke={VINYL.turquoise[1]} strokeWidth="1" />
      {[0, 60, 120, 180, 240, 300].map((turn, i) => (
        <circle key={turn} className="pi-lamp" style={{ animationDelay: `${i * 180}ms` }} cx="12.4" r="1.15" fill={paint(P, i % 2 ? 'coral' : 'yellow')} transform={`rotate(${turn})`} />
      ))}
      <path d="M-9.4 -8.6 A12.8 12.8 0 0 1 -3 -12.6" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.95" />
    </svg>
  );
}
