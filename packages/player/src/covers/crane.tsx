import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { CAB, CLIP, MAGNET } from '@zero1/engines/crane/drawings.ts';
import { Scene, type EngineCover } from './parts.tsx';

/** Something in the drawing of 120 x 80, around a middle. It keeps its place when the edges are cut off. */
const At = ({ x, y, size, height = size, tilt = 0, children }: { x: number; y: number; size: number; height?: number; tilt?: number; children: ReactNode }) => {
  const units = (value: number) => `${(value / 1.2).toFixed(2)}cqw`;
  const style: CSSProperties = {
    position: 'absolute',
    left: `calc(50% + ${units(x - 60 - size / 2)})`,
    top: `calc(50% + ${units(y - 40 - height / 2)})`,
    width: units(size),
    height: units(height),
    transform: tilt ? `rotate(${tilt}deg)` : undefined,
  };
  return <span style={style}>{children}</span>;
};

const HOLES = Array.from({ length: 13 }, (_, i) => i * 11 - 6);

/** The crane brings a thing to where the plan wants it. */
export const cover: EngineCover = {
  icon: 'crane',
  Cover: ({ pictures, show }) => (
    <>
      <Scene>
        <defs>
          <linearGradient id="crane-cover-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFC48F" />
            <stop offset="0.35" stopColor="var(--color-orange)" />
            <stop offset="1" stopColor="var(--color-orange-deep)" />
          </linearGradient>
          <linearGradient id="crane-cover-sheet" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6D9BF7" />
            <stop offset="1" stopColor="#3568DE" />
          </linearGradient>
        </defs>
        <rect x="-60" y="25.5" width="240" height="8" fill="#1E2A5A" opacity="0.16" />
        <rect x="-60" y="21" width="240" height="9" fill="url(#crane-cover-beam)" />
        {HOLES.map((x) => (
          <circle key={x} cx={x} cy="25.5" r="2" fill="var(--color-orange-shade)" stroke="#FFD9B8" strokeWidth="0.8" />
        ))}
        <path d="M37 30V37" stroke="var(--color-ink)" strokeWidth="1.8" />
        <ellipse cx="37" cy="76" rx="14" ry="2.4" fill="#1E2A5A" opacity="0.22" />
        <g transform="rotate(4 87 54)">
          <rect x="64.5" y="38" width="47" height="35" rx="4" fill="#1E2A5A" opacity="0.2" />
          <rect x="64" y="36" width="46" height="34.5" rx="4" fill="url(#crane-cover-sheet)" />
          <rect x="67" y="41" width="40" height="26.6" rx="2" fill="#F1F6FF" />
          <path d="M80.3 41V67.6M93.7 41V67.6M67 54.3H107" stroke="#9DB9F9" strokeWidth="0.9" />
        </g>
      </Scene>
      <At x={37} y={13} size={27} height={21.6}>
        <Drawing svg={CAB} />
      </At>
      <At x={37} y={13.4} size={12}>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <ellipse cx="3.1" cy="6" rx="1.3" ry="2.3" fill="#9FF5EA" />
          <ellipse cx="8.9" cy="6" rx="1.3" ry="2.3" fill="#9FF5EA" />
        </svg>
      </At>
      <At x={37} y={61.5} size={27}>
        {show(pictures[0])}
      </At>
      <At x={37} y={42} size={17} height={13.4}>
        <Drawing svg={MAGNET} />
      </At>
      <At x={88} y={36} size={13} height={7} tilt={4}>
        <Drawing svg={CLIP} />
      </At>
      <At x={86.4} y={61} size={11.4} tilt={4}>
        {show(pictures[0])}
      </At>
      <At x={100.6} y={48.6} size={11.4} tilt={4}>
        {show(pictures[1])}
      </At>
    </>
  ),
};
