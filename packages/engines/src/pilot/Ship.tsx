// The spaceship: a Zero with a face behind glass, three Ones as legs, and balloons for feet.
import { Face, Paints, paint, Shine } from './paint.tsx';

const P = 'pi-ship';

/** In units of the scene. `feet` is how far below its upper edge the ship stands on the ground. */
export const LANDER_BOX = { x: -11, y: -1, width: 22, height: 28, feet: 18 };

export function LanderDrawing() {
  const { x, y, width, height } = LANDER_BOX;
  return (
    <svg viewBox={`${x} ${y} ${width} ${height}`} aria-hidden="true">
      <Paints prefix={P} colors={['coral', 'yellow', 'snow', 'slate', 'ink', 'orange', 'turquoise', 'pink']} />
      <g className="pi-flame" style={{ transformOrigin: '0 13px' }}>
        <path d="M-3.4 12.6 C-4.6 18 -1.6 21 0 25.4 C1.6 21 4.6 18 3.4 12.6 Z" fill={paint(P, 'orange')} />
        <path d="M-1.9 12.6 C-2.6 16 -1 18 0 20.8 C1 18 2.6 16 1.9 12.6 Z" fill="#FFF0B8" />
      </g>
      {/* A push from the left side drives it to the right, and the other way round. */}
      <g className="pi-puff" data-side="right" style={{ transformOrigin: '-6px 7px' }} fill="#fff">
        <circle cx="-8.2" cy="7" r="1.5" opacity="0.95" />
        <circle cx="-9.8" cy="7.6" r="1.1" opacity="0.75" />
      </g>
      <g className="pi-puff" data-side="left" style={{ transformOrigin: '6px 7px' }} fill="#fff">
        <circle cx="8.2" cy="7" r="1.5" opacity="0.95" />
        <circle cx="9.8" cy="7.6" r="1.1" opacity="0.75" />
      </g>
      <g strokeLinecap="round" strokeWidth="1.5" stroke="#8593C4">
        <path d="M-3.8 11 L-5.6 14.6 M3.8 11 L5.6 14.6" />
      </g>
      <circle cx="-5.7" cy="14.9" r="2.1" fill={paint(P, 'yellow')} />
      <circle cx="5.7" cy="14.9" r="2.1" fill={paint(P, 'yellow')} />
      <Shine x={-6.4} y={14.1} rx={0.6} />
      <Shine x={5} y={14.1} rx={0.6} />
      <rect x="-2.7" y="11.4" width="5.4" height="2.6" rx="1.2" fill={paint(P, 'slate')} />
      <path d="M0 0.6 V2" stroke="#8593C4" strokeWidth="0.8" strokeLinecap="round" />
      <circle cx="0" cy="0.4" r="1" fill={paint(P, 'yellow')} />
      <ellipse cx="0" cy="7.2" rx="6.6" ry="6" fill={paint(P, 'coral')} />
      <path d="M-6 9.6 A6.6 6 0 0 0 6 9.6 Q0 12.4 -6 9.6 Z" fill="#fff" opacity="0.9" />
      <ellipse cx="0" cy="6.8" rx="4.9" ry="4.1" fill="#fff" opacity="0.92" />
      <ellipse cx="0" cy="6.8" rx="4.1" ry="3.4" fill={paint(P, 'ink')} />
      <Face y={6.3} size={0.52} />
      <Shine x={-3.7} y={2.9} rx={1.4} ry={0.6} />
    </svg>
  );
}

export const CRAFT_BOX = { x: -11, y: -7, width: 21, height: 14 };

/** The same ship lying on its side for a long journey. Its nose points to the right. */
export function CraftDrawing() {
  const { x, y, width, height } = CRAFT_BOX;
  return (
    <svg viewBox={`${x} ${y} ${width} ${height}`} aria-hidden="true">
      <Paints prefix="pi-craft" colors={['coral', 'yellow', 'ink', 'orange', 'turquoise', 'slate']} />
      <g className="pi-cruise" style={{ transformOrigin: '-6px 0' }}>
        <path d="M-6 -1.8 C-8.6 -2.4 -9.6 -0.8 -11 0 C-9.6 0.8 -8.6 2.4 -6 1.8 Z" fill="url(#pi-craft-orange)" />
        <path d="M-6 -0.9 C-7.4 -1.2 -8 -0.4 -8.8 0 C-8 0.4 -7.4 1.2 -6 0.9 Z" fill="#FFF0B8" />
      </g>
      <g className="pi-puff" data-side="down" style={{ transformOrigin: '2px -4px' }} fill="#fff">
        <circle cx="1.6" cy="-5.2" r="1.2" />
        <circle cx="0.4" cy="-6" r="0.8" opacity="0.8" />
      </g>
      <g className="pi-puff" data-side="up" style={{ transformOrigin: '2px 4px' }} fill="#fff">
        <circle cx="1.6" cy="5.2" r="1.2" />
        <circle cx="0.4" cy="6" r="0.8" opacity="0.8" />
      </g>
      <path d="M-5.4 -2 C-7.6 -5.4 -4.6 -5.6 -1.4 -3.6 Z" fill="url(#pi-craft-yellow)" />
      <path d="M-5.4 2 C-7.6 5.4 -4.6 5.6 -1.4 3.6 Z" fill="url(#pi-craft-yellow)" />
      <rect x="-7" y="-2" width="3" height="4" rx="1.4" fill="url(#pi-craft-slate)" />
      <ellipse cx="1" cy="0" rx="7.4" ry="4.4" fill="url(#pi-craft-coral)" />
      <path d="M-5.4 2.2 Q1.4 5 7.6 1.6 A7.4 4.4 0 0 1 -5.4 2.2 Z" fill="#fff" opacity="0.85" />
      <ellipse cx="3" cy="-0.4" rx="3.8" ry="3" fill="#fff" opacity="0.92" />
      <ellipse cx="3.1" cy="-0.4" rx="3.1" ry="2.4" fill="url(#pi-craft-ink)" />
      <Face x={3.1} y={-0.7} size={0.38} />
      <Shine x={-2} y={-2.6} rx={1.5} ry={0.5} turn={-14} />
    </svg>
  );
}
