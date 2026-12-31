// Vinyl for the drawings of this game: light from the upper left, a deep edge at the lower right.
import type { ReactNode } from 'react';

/** Light, base and deep of the colour families in docs/ART_DIRECTION.md. */
export const VINYL = {
  blue: ['#93B8FF', '#2563EB', '#1B46B8'],
  turquoise: ['#7DE8DA', '#14B8A6', '#0E8F86'],
  yellow: ['#FFE08A', '#FBBF24', '#F08C1A'],
  coral: ['#FFB3A9', '#FF6B6B', '#E0455A'],
  purple: ['#CDB8FF', '#8B5CF6', '#6938D9'],
  leaf: ['#B7E77B', '#5CC45A', '#2E9E5B'],
  orange: ['#FFD0A1', '#FF9640', '#E66A1F'],
  pink: ['#FFC9DF', '#FF8FBC', '#E45C99'],
  wood: ['#FFE9C2', '#F2C078', '#C98A4B'],
  snow: ['#FFFFFF', '#F1F5FF', '#C3D0F0'],
  slate: ['#E3EAFB', '#B7C4E6', '#8593C4'],
  ink: ['#4B5EA8', '#26346F', '#141C44'],
  water: ['#A6EBFF', '#3DB4EE', '#1F7FD6'],
  rock: ['#C9C3F2', '#8F8AD0', '#5E59A6'],
  soil: ['#D79A62', '#A9693F', '#7D4732'],
  stone: ['#EFE6DA', '#CDBFB4', '#94859B'],
} as const;
export type Vinyl = keyof typeof VINYL;

/** The gradients of all drawings. They stand once in every scene and on every sheet of paper. */
export const Paints = () => (
  <svg width="0" height="0" className="lab-paints" aria-hidden="true">
    <defs>
      {(Object.keys(VINYL) as Vinyl[]).map((color) => (
        <radialGradient key={color} id={`lab-${color}`} cx="0.32" cy="0.24" r="0.85">
          <stop offset="0" stopColor={VINYL[color][0]} />
          <stop offset="0.5" stopColor={VINYL[color][1]} />
          <stop offset="1" stopColor={VINYL[color][2]} />
        </radialGradient>
      ))}
      {/* For what is long: walls, water and land, lit from above. */}
      {(Object.keys(VINYL) as Vinyl[]).map((color) => (
        <linearGradient key={color} id={`lab-${color}-down`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={VINYL[color][0]} />
          <stop offset="0.28" stopColor={VINYL[color][1]} />
          <stop offset="1" stopColor={VINYL[color][2]} />
        </linearGradient>
      ))}
      {/* For pillars, lit from the left. */}
      {(['coral', 'snow', 'slate', 'stone', 'yellow', 'turquoise', 'wood'] as const).map((color) => (
        <linearGradient key={color} id={`lab-${color}-side`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={VINYL[color][1]} />
          <stop offset="0.25" stopColor={VINYL[color][0]} />
          <stop offset="0.6" stopColor={VINYL[color][1]} />
          <stop offset="1" stopColor={VINYL[color][2]} />
        </linearGradient>
      ))}
      <linearGradient id="lab-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6CC3FB" />
        <stop offset="0.7" stopColor="#C9ECFF" />
        <stop offset="1" stopColor="#EAF8FF" />
      </linearGradient>
      <linearGradient id="lab-glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#E9FBFF" />
        <stop offset="1" stopColor="#A9DDF3" />
      </linearGradient>
    </defs>
  </svg>
);
export const paint = (color: Vinyl) => `url(#lab-${color})`;
export const wash = (color: Vinyl) => `url(#lab-${color}-down)`;
export const pillar = (color: 'coral' | 'snow' | 'slate' | 'stone' | 'yellow' | 'turquoise' | 'wood') => `url(#lab-${color}-side)`;

/** One crisp highlight, turned to the light. */
export const Shine = ({ x, y, rx, ry = rx * 0.45, turn = -32, opacity = 0.75 }: { x: number; y: number; rx: number; ry?: number; turn?: number; opacity?: number }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" opacity={opacity} transform={`rotate(${turn} ${x} ${y})`} />
);

export type Mood = 'awake' | 'asleep' | 'waiting';

/** Eyes, cheeks and a mouth, the same for everybody who has a face here. About 9 wide. */
export const Face = ({ x = 0, y = 0, size = 1, mood = 'awake' }: { x?: number; y?: number; size?: number; mood?: Mood }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`} className="lab-face">
    <circle cx="-4" cy="1.5" r="1.25" fill="#FF6B6B" opacity="0.38" />
    <circle cx="4" cy="1.5" r="1.25" fill="#FF6B6B" opacity="0.38" />
    {mood === 'asleep' ? (
      <path d="M-3.9 -0.2 q1.4 1.5 2.8 0 M1.1 -0.2 q1.4 1.5 2.8 0" fill="none" stroke="#1E2A5A" strokeWidth="0.75" strokeLinecap="round" />
    ) : (
      <g fill="#1E2A5A">
        <ellipse cx="-2.4" cy="-0.4" rx="1" ry="1.3" />
        <ellipse cx="2.4" cy="-0.4" rx="1" ry="1.3" />
        <circle cx="-2.75" cy="-0.9" r="0.38" fill="#fff" />
        <circle cx="2.05" cy="-0.9" r="0.38" fill="#fff" />
      </g>
    )}
    {mood === 'awake' && <path d="M-1.6 1.5 Q0 3.9 1.6 1.5 Z" fill="#A92B55" />}
    {mood === 'asleep' && <ellipse cx="0" cy="2.4" rx="0.7" ry="0.8" fill="#A92B55" />}
    {mood === 'waiting' && <path d="M-1.2 2.6 Q0 1.7 1.2 2.6" fill="none" stroke="#1E2A5A" strokeWidth="0.7" strokeLinecap="round" />}
  </g>
);

/** Five Zeros on a One. Its middle is at 0, 0, and it is about 26 wide. */
export const Puffs = ({ fill, children }: { fill: string; children?: ReactNode }) => (
  <g>
    <g fill={fill}>
      <circle cx="-7.6" cy="1.2" r="4.8" />
      <circle cx="8" cy="1.4" r="4.4" />
      <circle cx="-2.2" cy="-2.2" r="6" />
      <circle cx="4.2" cy="-1.4" r="5" />
      <rect x="-12" y="0.2" width="24" height="6.2" rx="3.1" />
    </g>
    <Shine x={-4.4} y={-5.2} rx={2.2} />
    {children}
  </g>
);

/** A round tree: a Zero on a One. The foot of the trunk is at 0, 0. */
export const Tree = ({ x, y, size = 1, color = 'leaf' }: { x: number; y: number; size?: number; color?: Vinyl }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <ellipse cx="1" cy="0" rx="4.6" ry="1" fill="#1B7256" opacity="0.28" />
    <rect x="-0.9" y="-5" width="1.8" height="5.2" rx="0.9" fill={paint('soil')} />
    <circle cx="0" cy="-8" r="4.6" fill={paint(color)} />
    <Shine x={-1.7} y={-10} rx={1.3} opacity={0.55} />
  </g>
);
