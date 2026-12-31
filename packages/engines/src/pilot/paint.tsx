// Vinyl for the drawings of this game: light from the upper left, a deep edge at the lower right.
import type { ReactNode, SVGProps } from 'react';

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
  snow: ['#FFFFFF', '#F1F5FF', '#BECBEE'],
  slate: ['#E3EAFB', '#B7C4E6', '#8593C4'],
  ink: ['#4B5EA8', '#26346F', '#141C44'],
} as const;
export type Vinyl = keyof typeof VINYL;

/** The gradients of one drawing. `paint(prefix, colour)` fills with them. */
export const Paints = ({ prefix, colors }: { prefix: string; colors: readonly Vinyl[] }) => (
  <defs>
    {colors.map((color) => (
      <radialGradient key={color} id={`${prefix}-${color}`} cx="0.32" cy="0.24" r="0.85">
        <stop offset="0" stopColor={VINYL[color][0]} />
        <stop offset="0.5" stopColor={VINYL[color][1]} />
        <stop offset="1" stopColor={VINYL[color][2]} />
      </radialGradient>
    ))}
  </defs>
);
export const paint = (prefix: string, color: Vinyl) => `url(#${prefix}-${color})`;

/** One crisp highlight, turned to the light. */
export const Shine = ({ x, y, rx, ry = rx * 0.45, turn = -32, opacity = 0.75 }: { x: number; y: number; rx: number; ry?: number; turn?: number; opacity?: number }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" opacity={opacity} transform={`rotate(${turn} ${x} ${y})`} />
);

/** A face of light on dark glass. Which one is seen follows `data-mood` on something around it. */
export const Face = ({ x = 0, y = 0, size = 1 }: { x?: number; y?: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`} fill="none" stroke="#7DE8DA" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <g className="pi-face" data-face="smile">
      <path d="M-5 -1.2 a1.8 1.8 0 0 1 3.4 0 M1.6 -1.2 a1.8 1.8 0 0 1 3.4 0" />
      <path d="M-3.4 2.4 Q0 6.4 3.4 2.4 Z" fill="#7DE8DA" />
    </g>
    <g className="pi-face" data-face="doubt" stroke="#FFE08A">
      <ellipse cx="-3.3" cy="-1.4" rx="1" ry="1.5" fill="#FFE08A" stroke="none" />
      <ellipse cx="3.3" cy="-1.4" rx="1" ry="1.5" fill="#FFE08A" stroke="none" />
      <path d="M-3 3.4 q1.5 -1.6 3 0 t3 0" />
    </g>
    <g className="pi-face" data-face="worry" stroke="#FFC1B8">
      <circle cx="-3.4" cy="-1.4" r="1.7" />
      <circle cx="3.4" cy="-1.4" r="1.7" />
      <ellipse cx="0" cy="3.8" rx="1.7" ry="1.9" fill="#FFC1B8" stroke="none" />
    </g>
  </g>
);

/** A round friend that sits in the landscape, looks at the ship and laughs with it. */
export const Watcher = ({ prefix, color, x, y, size = 1, delay = 0 }: { prefix: string; color: Vinyl; x: number; y: number; size?: number; delay?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <ellipse cx="0.8" cy="0" rx="5" ry="1" fill="#1E2A5A" opacity="0.22" />
    <g className="pi-watcher" style={{ animationDelay: `${delay}ms` }}>
      <path d="M-2.6 -7.6 L-3.6 -11 M2.6 -7.6 L3.6 -11" stroke={VINYL[color][2]} strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="-3.7" cy="-11.6" r="1.3" fill={paint(prefix, 'yellow')} />
      <circle cx="3.7" cy="-11.6" r="1.3" fill={paint(prefix, 'yellow')} />
      <ellipse cx="0" cy="-4.6" rx="4.9" ry="4.7" fill={paint(prefix, color)} />
      <Shine x={-2} y={-7.6} rx={1.3} />
      <g className="pi-eyes" fill="#1E2A5A">
        <ellipse cx="-1.7" cy="-5" rx="0.85" ry="1.1" />
        <ellipse cx="1.9" cy="-5" rx="0.85" ry="1.1" />
        <circle cx="-1.95" cy="-5.4" r="0.32" fill="#fff" />
        <circle cx="1.65" cy="-5.4" r="0.32" fill="#fff" />
      </g>
      <path className="pi-grin" d="M-1.1 -3 Q0.1 -1.7 1.3 -3" fill="none" stroke="#1E2A5A" strokeWidth="0.55" strokeLinecap="round" />
      <path className="pi-laugh" d="M-1.7 -3.2 Q0.1 -0.2 1.9 -3.2 Z" fill="#A92B55" />
      <circle cx="-3.3" cy="-3.4" r="0.8" fill="#FF6B6B" opacity="0.4" />
      <circle cx="3.4" cy="-3.4" r="0.8" fill="#FF6B6B" opacity="0.4" />
    </g>
  </g>
);

/** A drawing that lies over the whole window, or moves in it as one piece. */
export const Layer = ({ box, children, ...rest }: { box: string; children: ReactNode } & SVGProps<SVGSVGElement>) => (
  <svg viewBox={box} className="pi-layer" aria-hidden="true" {...rest}>
    {children}
  </svg>
);
