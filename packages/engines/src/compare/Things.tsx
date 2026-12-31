import type { CSSProperties } from 'react';
import { Picture, type StageEnv } from '@zero1/engine-sdk';
import type { Spot } from './layout.ts';

const PAINTS = {
  coral: ['#FFC2BA', '#FF6B6B', '#C93A56'],
  blue: ['#C3D9FF', '#4B84F6', '#1B46B8'],
  yellow: ['#FFF0BC', '#FBBF24', '#DE7415'],
} as const;
export type BallPaint = keyof typeof PAINTS;

/** A vinyl ball, for everybody who has no pictures. */
export const Ball = ({ paint }: { paint: BallPaint }) => {
  const [light, base, deep] = PAINTS[paint];
  return (
    <svg viewBox="0 0 60 60" className="cmp-ball" aria-hidden>
      <radialGradient id={`cmp-ball-${paint}`} cx=".34" cy=".26" r=".85">
        <stop offset="0" stopColor={light} />
        <stop offset=".5" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
      <circle cx="30" cy="30" r="27" fill={`url(#cmp-ball-${paint})`} />
      <ellipse cx="20" cy="16.5" rx="7.5" ry="4" transform="rotate(-34 20 16.5)" fill="#fff" opacity=".85" />
    </svg>
  );
};

export interface ThingsProps {
  env: Pick<StageEnv, 'resource'>;
  spots: readonly Spot[];
  size: number;
  pictureId: string | null;
  paint: BallPaint;
  /** Those that have no partner. */
  alone?: ReadonlySet<number>;
}

/** As many things as there are places, all with the same picture. */
export const Things = ({ env, spots, size, pictureId, paint, alone }: ThingsProps) =>
  spots.map(({ x, y, tilt }, i) => (
    <span
      key={i}
      className="cmp-thing"
      data-alone={alone?.has(i) || undefined}
      style={{ '--x': `${x - size / 2}px`, '--y': `${y - size / 2}px`, '--tilt': `${tilt}deg`, '--at': i, width: size, height: size } as CSSProperties}
    >
      <span>{pictureId === null ? <Ball paint={paint} /> : <Picture resource={env.resource(pictureId)} still alt="" />}</span>
    </span>
  ));
