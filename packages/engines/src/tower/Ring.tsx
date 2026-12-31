import { memo, useId } from 'react';
import { SLOPE, type RingShape } from './layout.ts';
import { arcOn, marksOf, openingOf, outlineOf, RING_TOYS, tubeOf } from './shapes.ts';

/** `awake`: nothing lies on it, so it can be taken. */
export type Mood = 'asleep' | 'awake' | 'happy';

export interface RingArtProps {
  ring: number;
  shape: RingShape;
  /** `back` is all of it, `front` only what stands before the stick. Both together let the stick go through the hole. */
  part: 'back' | 'front';
  mood?: Mood;
}

/** A soft vinyl ring. Its middle is at 0, 0 of the element around it. */
export const RingArt = memo(function RingArt({ ring, shape, part, mood }: RingArtProps) {
  const id = useId();
  const { light, base, deep, shade, pattern } = RING_TOYS[ring];
  const { radius, half, high } = tubeOf(shape);
  const outline = outlineOf(shape);
  const { cy, rx, ry } = openingOf(shape);
  const marks = marksOf(shape, pattern);
  const [right, bottom] = [shape.width / 2 + 2, radius * SLOPE + Math.hypot(half * SLOPE, high) + 2];
  return (
    <svg className="tw-art" viewBox={`${-right} ${-bottom} ${2 * right} ${2 * bottom}`} style={{ left: -right, top: -bottom, width: 2 * right, height: 2 * bottom }} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.06" stopColor={light} />
          <stop offset="0.5" stopColor={base} />
          <stop offset="0.98" stopColor={deep} />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0.2" x2="1" y2="0.45">
          <stop offset="0" stopColor={shade} stopOpacity="0.16" />
          <stop offset="0.12" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.26" />
          <stop offset="0.52" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.74" stopColor={shade} stopOpacity="0" />
          <stop offset="1" stopColor={shade} stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={shade} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
        <clipPath id={`${id}d`}>
          <path d={outline} />
        </clipPath>
        {part === 'front' && (
          <clipPath id={`${id}e`}>
            {/* Everything below the middle of the hole, without the hole. */}
            <path clipRule="evenodd" d={`M${-right} ${cy}H${-rx}A${rx} ${ry} 0 0 0 ${rx} ${cy}H${right}V${bottom}H${-right}Z`} />
          </clipPath>
        )}
      </defs>
      <g clipPath={part === 'front' ? `url(#${id}e)` : undefined}>
        <path d={outline} fill={`url(#${id}a)`} />
        <g clipPath={`url(#${id}d)`}>
          <ellipse cy={cy - high * 0.1} rx={radius + half * 0.5} ry={(radius + half * 0.5) * SLOPE} fill={light} opacity="0.5" />
          <path d={marks.path} {...(marks.line === null ? { fill: '#fff' } : { fill: 'none', stroke: '#fff', strokeWidth: marks.line, strokeLinecap: 'round', strokeLinejoin: 'round' })} opacity="0.86" />
          <path d={outline} fill={`url(#${id}b)`} />
          {/* Light from the table comes back from below. */}
          <path d={arcOn(shape, -50, 34, -0.93)} fill="none" stroke={light} strokeWidth={high * 0.1} strokeLinecap="round" opacity="0.55" />
        </g>
        <path d={arcOn(shape, -62, -38, 0.66)} fill="none" stroke="#fff" strokeWidth={high * 0.2} strokeLinecap="round" opacity="0.9" />
        <path d={arcOn(shape, -31, -29, 0.7)} fill="none" stroke="#fff" strokeWidth={high * 0.18} strokeLinecap="round" opacity="0.8" />
      </g>
      {part === 'back' && (
        <>
          <ellipse cy={cy} rx={rx} ry={ry} fill={`url(#${id}c)`} />
          <path d={`M${-rx} ${cy}A${rx} ${ry} 0 0 0 ${rx} ${cy}`} fill="none" stroke={light} strokeWidth={Math.max(1, high * 0.07)} opacity="0.7" />
        </>
      )}
      {part === 'front' && mood && <Face mood={mood} shape={shape} />}
    </svg>
  );
});

function Face({ mood, shape }: { mood: Mood; shape: RingShape }) {
  const { radius, half, high } = tubeOf(shape);
  const size = Math.min(high * 0.95, shape.width * 0.15);
  return (
    <g className="tw-face" data-mood={mood} transform={`translate(0 ${(radius + half) * SLOPE + high * 0.02}) scale(${size})`}>
      {[-0.44, 0.44].map((x) => (
        <g key={x} transform={`translate(${x} -0.08)`}>
          <g className="tw-open">
            <ellipse rx="0.17" ry="0.235" fill="#1E2A5A" />
            <circle cx="-0.055" cy="-0.085" r="0.07" fill="#fff" />
          </g>
          <path className="tw-shut" d="M-0.17 0Q0 0.15 0.17 0" />
          <path className="tw-joy" d="M-0.18 0.07Q0 -0.19 0.18 0.07" />
        </g>
      ))}
      <path className="tw-smile" d="M-0.15 0.2Q0 0.36 0.15 0.2" />
      <path className="tw-laugh" d="M-0.19 0.17Q0 0.12 0.19 0.17Q0.15 0.45 0 0.45Q-0.15 0.45 -0.19 0.17Z" />
    </g>
  );
}

/** The shadow of a ring that could lie here. */
export const RingGhost = memo(function RingGhost({ shape }: { shape: RingShape }) {
  const { width } = shape;
  const { radius, half, high } = tubeOf(shape);
  const [right, bottom] = [width / 2 + 6, radius * SLOPE + Math.hypot(half * SLOPE, high) + 6];
  return (
    <svg className="tw-art" viewBox={`${-right} ${-bottom} ${2 * right} ${2 * bottom}`} style={{ left: -right, top: -bottom, width: 2 * right, height: 2 * bottom }} aria-hidden="true">
      <path d={outlineOf(shape)} />
    </svg>
  );
});
