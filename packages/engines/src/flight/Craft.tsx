// The plane and the balloon. The friend sits between two drawings: what is behind and what is in front.
import type { Expression } from '@zero1/core';
import { CharacterView } from '@zero1/engine-sdk';
import type { Craft as CraftName } from './logic.ts';

const Gradients = () => (
  <defs>
    <linearGradient id="fl-coral" x1="0" y1="0" x2="0.25" y2="1">
      <stop offset="0" stopColor="#ffb3a9" />
      <stop offset="0.42" stopColor="#ff6b6b" />
      <stop offset="1" stopColor="#d93d58" />
    </linearGradient>
    <linearGradient id="fl-yellow" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#ffe89d" />
      <stop offset="0.5" stopColor="#fbbf24" />
      <stop offset="1" stopColor="#ee8f1c" />
    </linearGradient>
    <linearGradient id="fl-cream" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0" stopColor="#ffffff" />
      <stop offset="1" stopColor="#ffe3bd" />
    </linearGradient>
    <linearGradient id="fl-wood" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0" stopColor="#ffdda6" />
      <stop offset="0.5" stopColor="#eeb469" />
      <stop offset="1" stopColor="#b97a41" />
    </linearGradient>
    <radialGradient id="fl-round" cx="0.32" cy="0.26" r="0.85">
      <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
      <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
      <stop offset="0.7" stopColor="#a92b55" stopOpacity="0" />
      <stop offset="1" stopColor="#a92b55" stopOpacity="0.42" />
    </radialGradient>
  </defs>
);

const FUSELAGE = 'M16 102c0-13 15-17 40-15l28 3h118c38 0 62 9 62 27 0 23-29 43-76 43h-66C62 160 16 134 16 102Z';

const PlaneBehind = () => (
  <>
    <Gradients />
    {/* Tail */}
    <path d="M18 104C10 72 8 46 20 36c13-10 30 0 38 18l22 42Z" fill="#b8325a" />
    <path d="M18 100C10 68 9 42 21 33c12-9 28 0 36 18l22 42Z" fill="url(#fl-coral)" />
    <circle cx="34" cy="60" r="11" fill="url(#fl-cream)" />
    <ellipse cx="25" cy="42" rx="4" ry="7" transform="rotate(24 25 42)" fill="#fff" opacity="0.6" />
    {/* The far wing */}
    <path d="M150 128h58c9 0 12 5 9 11l-6 10h-60Z" fill="#d97b18" />
    {/* Inside of the cockpit */}
    <ellipse cx="138" cy="96" rx="54" ry="17" fill="#7c1f49" />
  </>
);

const PlaneInFront = () => (
  <>
    {/* Wheel */}
    <path d="M206 150l8 24" stroke="#8593c4" strokeWidth="8" strokeLinecap="round" />
    <circle cx="216" cy="180" r="15" fill="#1e2a5a" />
    <circle cx="214" cy="178" r="12" fill="#3d4d92" />
    <circle cx="215" cy="179" r="6" fill="#e3eafb" />
    <clipPath id="fl-hull"><path d={FUSELAGE} /></clipPath>
    <path d={FUSELAGE} fill="url(#fl-coral)" />
    <g clipPath="url(#fl-hull)">
      <path d="M10 130c60 26 170 30 262-6v50H10Z" fill="url(#fl-cream)" />
      <path d="M10 160c70 12 190 14 262-26v40H10Z" fill="#a92b55" opacity="0.2" />
      <path d="M232 80h40v90h-40c10-28 10-62 0-90Z" fill="url(#fl-yellow)" />
    </g>
    <path d="M28 98c12-5 32-4 50-1" stroke="#fff" strokeOpacity="0.65" strokeWidth="6" strokeLinecap="round" fill="none" />
    {/* A Zero as a window */}
    <circle cx="68" cy="113" r="11" fill="#fff3dc" />
    <circle cx="68" cy="113" r="6.5" fill="#2563eb" />
    <circle cx="66" cy="110.5" r="2" fill="#fff" />
    {/* The rim of the cockpit, and glass against the wind */}
    <path d="M82 92c0-5 3-7 8-7h98c6 0 9 3 9 8s-4 9-10 9H92c-6 0-10-4-10-10Z" fill="url(#fl-cream)" />
    <path d="M184 88c4-18 9-29 18-37 5-4 9-1 8 5-1 12-4 22-9 32Z" fill="#dff4ff" opacity="0.72" />
    <path d="M192 80c3-10 6-16 10-21" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    {/* The near wing, which points at us */}
    <path d="M106 122h70c12 0 16 9 11 18l-15 28c-5 9-12 13-22 13h-28c-10 0-16-5-19-14l-9-27c-3-10 2-18 12-18Z" fill="#c9620f" />
    <path d="M106 117h70c12 0 16 9 11 18l-15 28c-5 9-12 13-22 13h-28c-10 0-16-5-19-14l-9-27c-3-10 2-18 12-18Z" fill="url(#fl-yellow)" />
    <path d="M110 126h34" stroke="#fff" strokeOpacity="0.75" strokeWidth="7" strokeLinecap="round" />
    <path d="M120 164h36" stroke="#ff6b6b" strokeWidth="9" strokeLinecap="round" />
    {/* Propeller */}
    <ellipse className="fl-disc" cx="268" cy="117" rx="8" ry="48" fill="#ffffff" />
    <g className="fl-propeller">
      <rect x="262" y="70" width="12" height="94" rx="6" fill="url(#fl-wood)" />
      <rect x="264.5" y="75" width="3.5" height="30" rx="1.7" fill="#fff" opacity="0.55" />
    </g>
    <circle cx="267" cy="117" r="13" fill="#c98a4b" />
    <circle cx="266" cy="116" r="12.5" fill="url(#fl-yellow)" />
    <ellipse cx="262" cy="111" rx="4" ry="3" transform="rotate(-30 262 111)" fill="#fff" opacity="0.8" />
  </>
);

const ENVELOPE = 'M86 3c42 0 73 31 73 71 0 39-32 57-49 80H62C45 131 13 113 13 74 13 34 44 3 86 3Z';

const BalloonBehind = () => (
  <>
    <Gradients />
    <path d="M60 156l-8 44M112 156l8 44M76 156l-4 44M96 156l4 44" stroke="#8e5a34" strokeWidth="4" strokeLinecap="round" />
    <clipPath id="fl-envelope"><path d={ENVELOPE} /></clipPath>
    <g clipPath="url(#fl-envelope)">
      <path d={ENVELOPE} fill="#ff6b6b" />
      <ellipse cx="86" cy="78" rx="54" ry="92" fill="#fff3dc" />
      <ellipse cx="86" cy="78" rx="33" ry="92" fill="#ffc53d" />
      <ellipse cx="86" cy="78" rx="12" ry="92" fill="#fff3dc" />
      <path d={ENVELOPE} fill="url(#fl-round)" />
    </g>
    <ellipse cx="46" cy="40" rx="11" ry="18" transform="rotate(38 46 40)" fill="#fff" opacity="0.72" />
    <rect x="58" y="148" width="56" height="12" rx="6" fill="#d93d58" />
    <rect x="60" y="148" width="50" height="6" rx="3" fill="#ff8f86" />
    <ellipse cx="86" cy="196" rx="38" ry="8" fill="#6d4130" />
  </>
);

const BalloonInFront = () => (
  <>
    <path d="M48 196h76l-6 32c-1 6-6 10-12 10H66c-6 0-11-4-12-10Z" fill="url(#fl-wood)" />
    <path d="M52 212h68M55 225h62" stroke="#a8693f" strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" />
    <path d="M70 200l2 34M86 200v36M102 200l-2 34" stroke="#a8693f" strokeOpacity="0.4" strokeWidth="4" strokeLinecap="round" />
    <rect x="43" y="191" width="86" height="12" rx="6" fill="#a8693f" />
    <rect x="43" y="189" width="86" height="11" rx="5.5" fill="url(#fl-wood)" />
    <rect x="50" y="191.5" width="26" height="3.5" rx="1.7" fill="#fff" opacity="0.65" />
  </>
);

const PARTS = {
  plane: { box: '0 0 284 200', Behind: PlaneBehind, InFront: PlaneInFront },
  balloon: { box: '0 0 172 240', Behind: BalloonBehind, InFront: BalloonInFront },
};

export function Craft({ craft, friend, expression, still }: { craft: CraftName; friend: string; expression: Expression; still: boolean }) {
  const { box, Behind, InFront } = PARTS[craft];
  return (
    <>
      <svg viewBox={box} aria-hidden="true" className="fl-drawing"><Behind /></svg>
      <CharacterView id={friend} expression={expression} look={[1, 0]} still={still} className="fl-friend" />
      <svg viewBox={box} aria-hidden="true" className="fl-drawing"><InFront /></svg>
    </>
  );
}
