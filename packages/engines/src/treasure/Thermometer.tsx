import type { CSSProperties } from 'react';
import { colourOf } from './warmth.ts';

export interface ThermometerProps {
  /** What the last stone said, or null before the first one. */
  steps: number | null;
  coldest: number;
  isUpright: boolean;
  /** Without colours it is filled with purple. */
  hasColours: boolean;
  label: string;
}

/** The warmer, the fuller: it rises until it reaches the treasure at its end. */
export function Thermometer({ steps, coldest, isUpright, hasColours, label }: ThermometerProps) {
  const colour = (n: number) => (hasColours ? colourOf(n, coldest) : '#8B5CF6');
  const now = steps === null ? null : Math.min(steps, coldest);
  // The coldest part lies next to the bulb.
  const parts = Array.from({ length: coldest }, (_, i) => coldest - i);
  return (
    <span className="trs-thermo" data-upright={isUpright || undefined} role="img" aria-label={label}>
      <span className="trs-bulb" style={{ '--part': colour(now ?? coldest) } as CSSProperties} />
      <span className="trs-tube">
        {parts.map((n) => <i key={n} data-on={(now !== null && n >= now) || undefined} data-now={n === now || undefined} style={{ '--part': colour(n) } as CSSProperties} />)}
      </span>
    </span>
  );
}
