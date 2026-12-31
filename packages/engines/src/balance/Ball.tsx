// The ball is a little person: its dots really roll, and its face always looks where it goes.
import type { Ref } from 'react';
import type { Point } from './board.ts';

/** The corners of a cube and the middles of its sides: dots that are spread evenly over a ball. */
const CORNERS = [1, -1].flatMap((x) => [1, -1].flatMap((y) => [1, -1].map((z) => [x, y, z].map((n) => n / Math.sqrt(3)))));
const DOTS = CORNERS.concat([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]);
const RADIUS = 46;
const DOT = 11;

/** How the ball lies: three rows of a rotation. */
export type Pose = number[][];
export const UPRIGHT: Pose = [[0.88, 0.1, 0.46], [-0.26, 0.92, 0.3], [-0.39, -0.38, 0.84]];

/** Rolls on without slipping: `moved` is measured in radii of the ball. */
export function rollBy(pose: Pose, { x, y }: Point): Pose {
  const angle = Math.hypot(x, y);
  if (angle < 1e-5) return pose;
  // Around the line across the way.
  const [u, v] = [-y / angle, x / angle];
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const turn = [
    [c + u * u * (1 - c), u * v * (1 - c), v * s],
    [u * v * (1 - c), c + v * v * (1 - c), -u * s],
    [-v * s, u * s, c],
  ];
  return turn.map((row) => [0, 1, 2].map((i) => row.reduce((sum, value, k) => sum + value * pose[k]![i]!, 0)));
}

/** Puts every dot where the turned ball shows it: narrow near the edge, and gone on the far side. */
export function drawDots(group: SVGGElement, pose: Pose) {
  DOTS.forEach((dot, i) => {
    const [x, y, z] = pose.map((row) => row.reduce((sum, value, k) => sum + value * dot[k]!, 0)) as [number, number, number];
    const circle = group.children[i]!;
    circle.setAttribute('transform', `translate(${(x * RADIUS).toFixed(2)} ${(y * RADIUS).toFixed(2)}) rotate(${((Math.atan2(y, x) * 180) / Math.PI).toFixed(1)}) scale(${Math.max(0, z).toFixed(3)} 1)`);
    circle.setAttribute('opacity', z > 0 ? '1' : '0');
  });
}

export type Mood = 'happy' | 'laughing' | 'surprised';

export function Ball({ mood, dots, face }: { mood: Mood; dots: Ref<SVGGElement>; face: Ref<SVGGElement> }) {
  return (
    <svg viewBox="-50 -50 100 100" className="bl-ball-drawing" data-mood={mood} aria-hidden="true">
      <defs>
        <radialGradient id="bl-ball" cx="36%" cy="28%" r="78%">
          <stop offset="0" stopColor="#FFC2B8" />
          <stop offset="0.42" stopColor="#FF6B6B" />
          <stop offset="0.8" stopColor="#E0455A" />
          <stop offset="1" stopColor="#A92B55" />
        </radialGradient>
        <radialGradient id="bl-ball-shade" cx="38%" cy="32%" r="70%">
          <stop offset="0.62" stopColor="#A92B55" stopOpacity="0" />
          <stop offset="1" stopColor="#7D1C4B" stopOpacity="0.62" />
        </radialGradient>
        <clipPath id="bl-ball-round">
          <circle r="48" />
        </clipPath>
      </defs>
      <circle r="48" fill="url(#bl-ball)" />
      <g clipPath="url(#bl-ball-round)">
        <g ref={dots} fill="#FFD978">
          {DOTS.map((_, i) => (
            <circle key={i} r={DOT} />
          ))}
        </g>
        <circle r="48" fill="url(#bl-ball-shade)" />
        <path d="M-30 33A45 45 0 0 0 33 30A52 52 0 0 1 -30 33Z" fill="#FFC2B8" opacity="0.45" />
      </g>
      <g ref={face}>
        <ellipse cx="-24" cy="13" rx="7" ry="4.6" fill="#A92B55" opacity="0.35" />
        <ellipse cx="24" cy="13" rx="7" ry="4.6" fill="#A92B55" opacity="0.35" />
        <g className="bl-eyes">
          <ellipse cx="-14" cy="-2" rx="7" ry="9" fill="#1E2A5A" />
          <ellipse cx="14" cy="-2" rx="7" ry="9" fill="#1E2A5A" />
          <circle cx="-16.4" cy="-5.6" r="2.8" fill="#fff" />
          <circle cx="11.6" cy="-5.6" r="2.8" fill="#fff" />
        </g>
        <path className="bl-eyes-shut" d="M-21 1Q-14 -9 -7 1M7 1Q14 -9 21 1" fill="none" stroke="#1E2A5A" strokeWidth="4.4" strokeLinecap="round" />
        <path className="bl-smile" d="M-8 13Q0 21 8 13" fill="none" stroke="#1E2A5A" strokeWidth="4.2" strokeLinecap="round" />
        <path className="bl-laugh" d="M-12 11H12Q11 27 0 27T-12 11Z" fill="#1E2A5A" stroke="#1E2A5A" strokeWidth="3" strokeLinejoin="round" />
        <path className="bl-laugh" d="M-6 24Q0 19 6 24Q3 26.6 0 26.6T-6 24Z" fill="#FF8FBC" />
        <ellipse className="bl-oh" cx="0" cy="18" rx="5" ry="6.4" fill="#1E2A5A" />
      </g>
      <ellipse cx="-20" cy="-31" rx="12" ry="6" fill="#fff" opacity="0.85" transform="rotate(-32 -20 -31)" />
    </svg>
  );
}
