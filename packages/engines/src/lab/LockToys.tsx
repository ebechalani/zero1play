// Boats, gates and wheels of the canal lock.
import { Face, paint, pillar, Shine, wash, type Vinyl } from './paint.tsx';

/** 26 long. Its waterline is at 0, and it looks to the right. */
export const BoatToy = ({ color, isLeft, mood }: { color: Vinyl; isLeft: boolean; mood: 'awake' | 'waiting' }) => (
  <g transform={isLeft ? 'scale(-1 1)' : undefined}>
    {/* Funnel, cabin and captain. */}
    <rect x="-9.6" y="-12" width="4" height="8" rx="1.6" fill={paint('snow')} />
    <rect x="-9.6" y="-10.6" width="4" height="2.4" fill={paint(color)} />
    <rect x="-5" y="-9.4" width="9" height="7" rx="2.4" fill={paint('snow')} />
    <circle cx="-2.4" cy="-6" r="1.4" fill="url(#lab-glass)" />
    <circle cx="1.6" cy="-6" r="1.4" fill="url(#lab-glass)" />
    <path d="M10.4 -3 V-12" stroke="#8593C4" strokeWidth="0.8" strokeLinecap="round" />
    <path d="M10.4 -12 q-3 -0.8 -5.6 0.6 q2.8 1 5.6 3 Z" fill={paint('yellow')} />
    <g transform={`translate(-0.4 -12.4)${isLeft ? ' scale(-1 1)' : ''}`}>
      <circle r="4" fill={paint('orange')} />
      <Face y={0.6} size={0.68} mood={mood} />
      <path d="M-3.9 -1.8 Q-3.4 -5.4 0 -5.4 T3.9 -1.8 Q0 -3.2 -3.9 -1.8 Z" fill={paint('blue')} />
      <circle cy="-4" r="0.7" fill="#FFE08A" />
    </g>
    <path d="M-13 -3.4 Q-13 -4.4 -12 -4.4 H12.4 Q13.6 -4.2 13.2 -3 C12.4 1.2 10 4 6 4 H-7.6 C-11 4 -12.8 1 -13 -3.4 Z" fill={paint(color)} />
    <path d="M-12.9 -2.6 Q0 -1 13 -2.6" stroke="#fff" strokeWidth="1.3" fill="none" opacity="0.85" strokeLinecap="round" />
    <Shine x={-8.6} y={-0.2} rx={1.9} turn={-12} opacity={0.5} />
  </g>
);

/** The gate itself, from 0 down. */
export function GateSlab({ height }: { height: number }) {
  const bands = Math.max(1, Math.round(height / 9));
  return (
    <g>
      <rect x="-2.6" y="0" width="5.2" height={height} rx="1.6" fill={pillar('coral')} />
      {Array.from({ length: bands }, (_, i) => (
        <rect key={i} x="-3.3" y={((i + 0.5) * height) / bands - 1.1} width="6.6" height="2.2" rx="1.1" fill={wash('yellow')} />
      ))}
    </g>
  );
}

/** The knob on top of the post shows what the gate is doing now. */
export const GateKnob = ({ isOpen }: { isOpen: boolean }) => (
  <g>
    <circle cy="0.7" r="7.6" fill="#A92B55" />
    <circle r="7.4" fill={paint(isOpen ? 'leaf' : 'coral')} />
    <circle r="5.2" fill="#fff" />
    {/* A gate that stands in the water, or a free way in both directions. */}
    <path d="M-4.2 1.2 H4.2 A5.2 5.2 0 0 1 -4.2 1.2 Z" fill="#5CC0EE" transform="translate(0 0.5)" />
    {isOpen ? (
      <path d="M-3.2 -1 H3.2 M-2 -2.4 L-3.6 -1 L-2 0.4 M2 -2.4 L3.6 -1 L2 0.4" fill="none" stroke="#2E9E5B" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <g>
        <rect x="-1.5" y="-3.6" width="3" height="7.6" rx="0.9" fill={paint('coral')} />
        <path d="M-1.9 -1.6 h3.8 M-1.9 1.2 h3.8" stroke="#FBBF24" strokeWidth="0.95" strokeLinecap="round" />
      </g>
    )}
    <Shine x={-4} y={-4.6} rx={1.7} />
  </g>
);

export const WheelToy = ({ isTurning }: { isTurning: boolean }) => (
  <g>
    <circle cy="0.8" r="7.2" fill="#0B4F5C" opacity="0.55" />
    <circle r="7" fill={paint('snow')} />
    <g className={isTurning ? 'lab-spin lab-fast' : 'lab-spin'}>
      <circle r="4.9" fill="none" stroke={paint('turquoise')} strokeWidth="2.2" />
      {[0, 60, 120].map((turn) => (
        <rect key={turn} x="-4.6" y="-0.8" width="9.2" height="1.6" rx="0.8" fill="#0E8F86" transform={`rotate(${turn})`} />
      ))}
      <circle r="1.7" fill={paint('yellow')} />
      <circle cy="-4.9" r="1.3" fill={paint('yellow')} />
    </g>
    <Shine x={-3.6} y={-4.9} rx={1.4} />
  </g>
);
