// The big gauge: three faces on three signs of their own shape, and a needle that points at one of them.
import type { Ref } from 'react';
import { DOUBTFUL } from './land.ts';
import { Paints, paint, Shine, VINYL } from './paint.tsx';

const P = 'pi-gauge';
/** Where the needle stands, in degrees from upright. */
export function needleAt(danger: number): number {
  const [soft, doubtful, most] = [1, DOUBTFUL, 2.6];
  if (danger <= soft) return -78 + 48 * danger;
  if (danger <= doubtful) return -30 + (60 * (danger - soft)) / (doubtful - soft);
  return Math.min(78, 30 + (48 * (danger - doubtful)) / (most - doubtful));
}

const RADIUS = 38;
const on = (degrees: number, radius = RADIUS) => {
  const angle = (degrees * Math.PI) / 180;
  return [Math.sin(angle) * radius, -Math.cos(angle) * radius];
};
const arc = (from: number, to: number) => `M${on(from).join(' ')} A${RADIUS} ${RADIUS} 0 0 1 ${on(to).join(' ')}`;

const Eyes = ({ children }: { children: React.ReactNode }) => (
  <g fill="none" stroke="#1E2A5A" strokeWidth="1.7" strokeLinecap="round">
    {children}
  </g>
);
const SIGNS = [
  {
    mood: 'smile', at: -58, color: 'leaf',
    shape: <circle r="12" fill={paint(P, 'leaf')} />,
    face: (
      <Eyes>
        <path d="M-5.6 -2 a2 2 0 0 1 3.8 0 M1.8 -2 a2 2 0 0 1 3.8 0" />
        <path d="M-4.8 2.4 Q0 8.4 4.8 2.4 Z" fill="#fff" />
      </Eyes>
    ),
  },
  {
    mood: 'doubt', at: 0, color: 'yellow',
    shape: <rect x="-10" y="-10" width="20" height="20" rx="5.5" transform="rotate(45)" fill={paint(P, 'yellow')} />,
    face: (
      <Eyes>
        <circle cx="-3.6" cy="-1.8" r="0.9" fill="#1E2A5A" />
        <circle cx="3.6" cy="-1.8" r="0.9" fill="#1E2A5A" />
        <path d="M-4.4 4.6 q2.2 -2.4 4.4 0 t4.4 0" />
      </Eyes>
    ),
  },
  {
    mood: 'worry', at: 58, color: 'coral',
    shape: (
      <g fill={paint(P, 'coral')}>
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={on(i * 40, 9.4)[0]} cy={on(i * 40, 9.4)[1]} r="4" fill={VINYL.coral[1]} />
        ))}
        <circle r="10.6" />
      </g>
    ),
    face: (
      <Eyes>
        <circle cx="-3.9" cy="-1.8" r="2.1" fill="#fff" />
        <circle cx="3.9" cy="-1.8" r="2.1" fill="#fff" />
        <ellipse cx="0" cy="5" rx="2.3" ry="2.6" fill="#1E2A5A" stroke="none" />
      </Eyes>
    ),
  },
] as const;

export function Gauge({ needle }: { needle: Ref<SVGGElement> }) {
  return (
    <svg className="pi-gauge" viewBox="-56 -56 112 74" aria-hidden="true">
      <Paints prefix={P} colors={['leaf', 'yellow', 'coral', 'slate', 'snow', 'ink']} />
      <path d="M-54 6 A54 54 0 0 1 54 6 Q54 17 43 17 H-43 Q-54 17 -54 6 Z" fill="#1E2F86" opacity="0.3" transform="translate(0 1.4)" />
      <path d="M-54 5 A54 54 0 0 1 54 5 Q54 15.6 43 15.6 H-43 Q-54 15.6 -54 5 Z" fill={paint(P, 'snow')} />
      <path d="M-49.6 5 A49.6 49.6 0 0 1 49.6 5 Q49.6 11.6 43 11.6 H-43 Q-49.6 11.6 -49.6 5 Z" fill="#26346F" />
      <g fill="none" strokeWidth="6" strokeLinecap="round" opacity="0.95">
        <path d={arc(-84, -34)} stroke={VINYL.leaf[1]} />
        <path d={arc(-26, 26)} stroke={VINYL.yellow[1]} />
        <path d={arc(34, 84)} stroke={VINYL.coral[1]} />
      </g>
      {SIGNS.map(({ mood, at, shape, face }) => (
        <g key={mood} transform={`translate(${on(at, 35).join(' ')})`}>
          <g className="pi-sign" data-face={mood}>
            {shape}
            <Shine x={-4.6} y={-7} rx={2.4} />
            {face}
          </g>
        </g>
      ))}
      <g ref={needle} className="pi-needle">
        <path d="M-2.6 4 L-0.9 -20 Q0 -22 0.9 -20 L2.6 4 Z" fill="#fff" />
      </g>
      <circle cy="4" r="6" fill={paint(P, 'slate')} />
      <Shine x={-1.8} y={2} rx={1.8} />
    </svg>
  );
}
