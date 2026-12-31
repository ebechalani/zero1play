import type { Relation } from './sides.ts';

/** `shut`: it has not been told yet where to open its mouth. */
export type Pose = Relation | 'shut';
export type Mood = 'waiting' | 'happy' | 'eating' | 'no';

/**
 * The hungry sign: two capsules that meet in a corner, with eyes that sit on the upper one. It is
 * the character < or > itself, and with both jaws level it is =. Nothing else moves, so one pose
 * turns smoothly into the other.
 */
export function Creature({ pose, mood = 'waiting', className = '' }: { pose: Pose; mood?: Mood; className?: string }) {
  const isHappy = mood === 'happy' || mood === 'eating';
  return (
    <svg viewBox="-60 -60 120 120" className={`cmp-creature ${className}`} data-pose={pose} data-mood={mood} aria-hidden>
      <defs>
        <linearGradient id="cmp-jaw" x1="0" y1="0" x2=".25" y2="1">
          <stop offset="0" stopColor="#FFA79C" />
          <stop offset=".45" stopColor="#FF6166" />
          <stop offset="1" stopColor="#D23A5C" />
        </linearGradient>
        <radialGradient id="cmp-bump" cx=".34" cy=".26" r=".9">
          <stop offset="0" stopColor="#FFB9AE" />
          <stop offset=".55" stopColor="#FF6A6B" />
          <stop offset="1" stopColor="#D23A5C" />
        </radialGradient>
      </defs>
      <g className="cmp-body">
        <g className="cmp-jaw" data-jaw="lower">
          <rect x="-46" y="-10" width="92" height="23" rx="11.5" fill="#A92B55" />
          <rect x="-46" y="-12" width="92" height="23" rx="11.5" fill="url(#cmp-jaw)" />
          <rect x="-34" y="4.5" width="62" height="3" rx="1.5" fill="#FF9AA0" opacity=".55" />
        </g>
        <g className="cmp-tongue"><ellipse cx="0" cy="0" rx="11" ry="6.5" fill="#FFC1D9" /><path d="M-7 0H7" stroke="#F07BAE" strokeWidth="1.8" strokeLinecap="round" /></g>
        <g className="cmp-jaw" data-jaw="upper">
          {[-13, 13].map((x) => <circle key={x} cx={x} cy="-14" r="12.5" fill="url(#cmp-bump)" />)}
          <rect x="-46" y="-10" width="92" height="23" rx="11.5" fill="#A92B55" />
          <rect x="-46" y="-12" width="92" height="23" rx="11.5" fill="url(#cmp-jaw)" />
          <rect x="-38" y="-8.6" width="17" height="4.6" rx="2.3" fill="#FFF" opacity=".75" />
          {[-13, 13].map((x) => (
            <g key={x} transform={`translate(${x} -14)`}>
              <circle r="8.8" fill="#FFF7F2" />
              {isHappy ? (
                <path d="M-4.6 1.8Q0-5.4 4.6 1.8" fill="none" stroke="#1E2A5A" strokeWidth="3.4" strokeLinecap="round" />
              ) : (
                <g className="cmp-pupil"><ellipse rx="4.7" ry="5.6" fill="#1E2A5A" /><circle cx="-1.7" cy="-2.2" r="1.7" fill="#FFF" /></g>
              )}
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}
