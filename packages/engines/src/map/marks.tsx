// Signs that stand on a map: round windows for small lands, and waves for oceans.
import type { ReactNode } from 'react';
import type { TargetView } from '@zero1/engine-sdk';
import { portraitOf } from './maps.ts';
import type { Paint } from './paints.ts';
import { roomAround } from './VinylLand.tsx';

/** The empty shape of a land that is too small to be seen on the map. */
export function Hole({ map, id, paint }: { map: string; id: string; paint?: Paint }) {
  const { box, shape } = portraitOf(map, id);
  const thick = Math.max(box.width, box.height) * 0.1;
  const { x, y, width, height } = roomAround(box, thick);
  return (
    <svg viewBox={`${x} ${y} ${width} ${height}`} aria-hidden="true">
      <path d={shape} fill={paint?.light ?? '#fffdf4'} stroke={paint?.deep ?? '#c39a5e'} strokeWidth={thick * 0.6} strokeDasharray={`${thick * 0.02} ${thick * 1.1}`} strokeLinecap="round" />
    </svg>
  );
}

export const Window = ({ children, size, view, isHinted, isFull }: { children: ReactNode; size: number; view?: TargetView; isHinted?: boolean; isFull?: boolean }) => (
  <span className="mp-window" data-view={view} data-hint={isHinted || undefined} data-full={isFull || undefined} style={{ width: size, height: size }}>
    {children}
  </span>
);

/** An ocean as a piece: a drop of sea with a wave and a fish. */
export const OceanPiece = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id="mp-ocean" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stopColor="#A9E6FF" />
        <stop offset="0.5" stopColor="#4FB4EC" />
        <stop offset="1" stopColor="#1F74BE" />
      </linearGradient>
      <clipPath id="mp-ocean-round">
        <circle cx="50" cy="48" r="42" />
      </clipPath>
    </defs>
    <circle cx="50" cy="53" r="42" fill="#17568F" />
    <circle cx="50" cy="48" r="42" fill="url(#mp-ocean)" />
    <g clipPath="url(#mp-ocean-round)">
      <path d="M-4 58q13-16 27 0t27 0 27 0 27 0V100H-4Z" fill="#2F93D6" />
      <path d="M-14 74q13-15 27 0t27 0 27 0 27 0 27 0V100H-14Z" fill="#1B69AE" />
      <path d="M-4 58q13-16 27 0t27 0 27 0 27 0" fill="none" stroke="#fff" strokeWidth="3.6" opacity="0.85" />
      <path d="M40 38q10-11 22 0q6-6 10-6-2 6 0 12-4 0-10-5-12 10-22-1Z" fill="#FFC93C" />
      <circle cx="47" cy="37" r="1.9" fill="#1E2A5A" />
    </g>
    <ellipse cx="30" cy="22" rx="11" ry="5" fill="#fff" opacity="0.7" transform="rotate(-36 30 22)" />
  </svg>
);
