// The submarine, with a window in its belly that shows the water in its tanks, and the instruments for it.
import type { Ref } from 'react';
import { Face, Paints, paint, Shine } from './paint.tsx';

const P = 'pi-sub';
/** In units of the sea. Its nose points to the right. */
export const SUB_BOX = { x: -15, y: -12, width: 30, height: 22 };
/** Height of the window of the tanks. */
const TANK = 3.4;

export function SubmarineDrawing({ water }: { water: Ref<SVGRectElement> }) {
  const { x, y, width, height } = SUB_BOX;
  return (
    <svg viewBox={`${x} ${y} ${width} ${height}`} aria-hidden="true">
      <Paints prefix={P} colors={['yellow', 'coral', 'slate', 'ink', 'snow', 'turquoise']} />
      <linearGradient id="pi-sub-lamp" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#FFF3C4" stopOpacity="0.75" />
        <stop offset="1" stopColor="#FFF3C4" stopOpacity="0" />
      </linearGradient>
      <path className="pi-lamplight" d="M9.6 -0.6 L40 -10 V13 L9.6 1.4 Z" fill="url(#pi-sub-lamp)" />
      <g className="pi-bubbles" data-side="up" fill="#fff" opacity="0.85">
        <circle cx="-3" cy="6.4" r="0.9" />
        <circle cx="0.6" cy="7.4" r="1.2" />
        <circle cx="3.6" cy="6.2" r="0.7" />
      </g>
      <g className="pi-bubbles" data-side="down" fill="#fff" opacity="0.85">
        <circle cx="-6" cy="-5.4" r="0.8" />
        <circle cx="-7.6" cy="-7.4" r="1.1" />
        <circle cx="-5.6" cy="-9.4" r="0.7" />
      </g>
      {/* The rudder turns, and behind it the propeller. */}
      <g className="pi-fin">
        <path d="M-8 -1 C-12.4 -5 -13.4 -4.6 -13 -0.6 V1.2 C-13.4 5 -12.4 5.2 -8 1.4 Z" fill={paint(P, 'coral')} />
      </g>
      <rect x="-12.4" y="-0.8" width="3.4" height="2" rx="0.9" fill={paint(P, 'slate')} />
      <g className="pi-propeller">
        <ellipse cx="-13" cy="-2" rx="0.9" ry="2.4" fill={paint(P, 'snow')} />
        <ellipse cx="-13" cy="2.4" rx="0.9" ry="2.4" fill={paint(P, 'snow')} />
      </g>
      <circle cx="-13" cy="0.2" r="0.95" fill={paint(P, 'slate')} />
      <path d="M1.6 -8 V-10.2 Q1.6 -11.2 2.6 -11.2 H4" fill="none" stroke="#B7C4E6" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="4.2" cy="-11.2" r="0.85" fill={paint(P, 'ink')} />
      <rect x="-3.8" y="-8.4" width="6.6" height="5.6" rx="2.4" fill={paint(P, 'coral')} />
      <Shine x={-1.8} y={-7.2} rx={1} />
      <ellipse cx="0" cy="0.2" rx="10" ry="5" fill={paint(P, 'yellow')} />
      <path d="M-9.4 1.8 A10 5 0 0 0 9.4 1.8 A12 5.6 0 0 1 -9.4 1.8 Z" fill="#C9620F" opacity="0.4" />
      <circle cx="9.6" cy="0.4" r="1.1" fill="#FFF9E0" />
      <ellipse cx="4.2" cy="-0.7" rx="4" ry="3.3" fill="#fff" opacity="0.94" />
      <ellipse cx="4.3" cy="-0.7" rx="3.3" ry="2.6" fill={paint(P, 'ink')} />
      <Face x={4.3} y={-1} size={0.4} />
      {/* Its belly: how much water it carries. */}
      <clipPath id="pi-sub-belly">
        <rect x="-7" y="-1.2" width="6.6" height={TANK} rx={TANK / 2} />
      </clipPath>
      <rect x="-7.5" y="-1.7" width="7.6" height={TANK + 1} rx={TANK / 2 + 0.5} fill="#fff" opacity="0.92" />
      <rect x="-7" y="-1.2" width="6.6" height={TANK} rx={TANK / 2} fill="#D8F7FF" />
      <g clipPath="url(#pi-sub-belly)">
        <rect ref={water} className="pi-water" x="-7.4" y="-1.2" width="7.4" height={TANK} fill="#2563EB" />
      </g>
      <Shine x={-4.6} y={-3.3} rx={1.9} ry={0.6} turn={-12} />
    </svg>
  );
}

const G = 'pi-tank';
/** The big round glass. Its middle line is where the submarine neither sinks nor rises. */
export function TankGauge({ water }: { water: Ref<SVGRectElement> }) {
  return (
    <svg className="pi-tank" viewBox="-30 -30 60 62" aria-hidden="true">
      <Paints prefix={G} colors={['snow', 'yellow', 'coral', 'blue']} />
      <circle cy="1.6" r="28.6" fill="#0B6470" opacity="0.45" />
      <circle r="28.4" fill={paint(G, 'snow')} />
      <circle r="23.4" fill="#E9FBFF" />
      <clipPath id="pi-tank-glass">
        <circle r="23.4" />
      </clipPath>
      <g clipPath="url(#pi-tank-glass)">
        <g fill="#9FD8EE" opacity="0.7">
          <circle cx="-9" cy="-13" r="2.6" />
          <circle cx="7" cy="-15" r="1.8" />
          <circle cx="12" cy="-8" r="2.4" />
        </g>
        <rect ref={water} className="pi-water" x="-24" y="-23.4" width="48" height="46.8" fill="#3F8CF4" />
      </g>
      <g strokeLinecap="round" stroke="#fff" strokeWidth="1.6" opacity="0.95">
        <path d="M-15 0 H-11 M-8 0 H-4 M4 0 H8 M11 0 H15" />
      </g>
      {/* A tiny submarine marks the middle. */}
      <ellipse cx="0" cy="0.4" rx="3.2" ry="1.8" fill={paint(G, 'yellow')} />
      <rect x="-1.2" y="-2.6" width="2.2" height="2.2" rx="0.8" fill={paint(G, 'coral')} />
      <path d="M-26.8 0 L-21.6 -3 V3 Z M26.8 0 L21.6 -3 V3 Z" fill={paint(G, 'coral')} />
      <Shine x={-10.5} y={-15.5} rx={6} ry={2.4} opacity={0.8} />
    </svg>
  );
}

/** Back, stop, and three speeds ahead, each one a bigger lamp than the last. */
export const SpeedLamps = () => (
  <svg className="pi-speed" viewBox="0 0 100 24" aria-hidden="true">
    <rect width="100" height="24" rx="12" fill="#0B6470" opacity="0.6" />
    <path data-speed="-1" d="M7 12 L16.4 6 Q18 5.4 18 7 V17 Q18 18.6 16.4 18 Z" />
    <circle data-speed="0" cx="31" cy="12" r="4.2" />
    <rect data-speed="1" x="44" y="9" width="10" height="6" rx="3" />
    <rect data-speed="2" x="59" y="7.4" width="12" height="9.2" rx="4.4" />
    <rect data-speed="3" x="76" y="5.4" width="15" height="13.2" rx="6" />
  </svg>
);
