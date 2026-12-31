import type { CSSProperties } from 'react';
import { INKS } from './inks.ts';
import type { Parts } from './logic.ts';
import type { ColorId } from './palette.ts';
import { turnsFor } from './symmetry.ts';

/** Where the mirrors stand, in degrees. */
const MIRRORS: Record<Parts, number[]> = { 2: [0], 4: [0, 90], 8: [0, 45, 90, 135] };

export const MirrorLines = ({ parts }: { parts: Parts }) => (
  <span className="pt-mirrors" aria-hidden>
    {MIRRORS[parts].map((angle) => (
      <i key={angle} data-slant={angle % 90 ? '' : undefined} style={{ transform: `rotate(${angle}deg)` }} />
    ))}
  </span>
);

interface Way {
  /** Around the middle of a square of 200. */
  d: string;
  /** Places along it, for the finger that shows the way. */
  stops: [number, number][];
}
/** A wave, one wing of a butterfly, a leaf of a flower, and once around the ring. */
const WAYS: Record<1 | Parts | 'turn', Way> = {
  1: { d: 'M-72 18C-56 -44 -34 -44 -20 4S20 56 34 0S62 -34 72 -14', stops: [[-72, 18], [-45, -29], [-20, 4], [8, 32], [34, 0], [72, -14]] },
  2: { d: 'M-12 34C-24 -30 -78 -66 -84 -30C-88 -4 -50 0 -26 2C-62 6 -70 40 -48 50C-32 56 -18 46 -12 34', stops: [[-12, 34], [-46, -34], [-84, -30], [-26, 2], [-62, 28], [-12, 34]] },
  4: { d: 'M-10 -10C-14 -60 -44 -82 -62 -66C-84 -46 -58 -16 -10 -10', stops: [[-10, -10], [-22, -50], [-48, -73], [-70, -58], [-58, -26], [-10, -10]] },
  8: { d: 'M-5 -14C-14 -44 -20 -78 -36 -76C-50 -72 -34 -36 -5 -14', stops: [[-5, -14], [-13, -44], [-26, -72], [-41, -70], [-32, -42], [-5, -14]] },
  turn: { d: 'M22 -62A66 66 0 1 1 -22 -62', stops: [[22, -62], [62, -22], [51, 42], [0, 66], [-51, 42], [-60, -27]] },
};

/** The tip of the finger is at (16, 14). */
export const Finger = ({ color }: { color: ColorId }) => (
  <svg viewBox="0 0 64 64">
    <circle cx="16" cy="14" r="13" fill={INKS[color].base} opacity=".35" />
    <path d="M11 13a6 6 0 0 1 12 0v17l1-1a5 5 0 0 1 8 1a5 5 0 0 1 8 2a5 5 0 0 1 8 4v9c0 10-7 16-17 16c-9 0-13-4-17-11l-8-13c-3-5 3-9 7-5l-2 3z" fill="#fff" stroke="#1E2A5A" strokeWidth="3.5" strokeLinejoin="round" />
  </svg>
);

/** Shows without words what a finger can do here. It goes away with the first touch. */
export function Invitation({ way, color, isDark }: { way: 1 | Parts | 'turn'; color: ColorId; isDark: boolean }) {
  const { d, stops } = WAYS[way];
  const places = Object.fromEntries(stops.flatMap(([x, y], i) => [[`--x${i}`, `${(x + 100) / 2}%`], [`--y${i}`, `${(y + 100) / 2}%`]]));
  const { base, light } = INKS[color];
  return (
    <span className="pt-invite" style={places as CSSProperties} aria-hidden>
      <svg viewBox="-100 -100 200 200">
        {turnsFor(way === 'turn' ? 1 : way).map((turn, i) => (
          <path key={turn.join()} d={d} transform={`matrix(${turn.join(' ')} 0 0)`} stroke={isDark ? light : base} opacity={i === 0 ? 0.6 : 0.28} />
        ))}
      </svg>
      <span className="pt-finger">
        <Finger color={color} />
      </span>
    </span>
  );
}
