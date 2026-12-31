// What grows where a colour is painted. Every toy stands in a box of 100 around its middle.
import type { ReactNode } from 'react';
import { PAINT_NAMES, PAINTS, type PaintName } from './paints.ts';

const shine = { fill: 'none', stroke: '#fff', strokeLinecap: 'round' } as const;

/** Green: a tree, a One that carries a Zero. */
const Tree = () => (
  <>
    <ellipse cx="4" cy="42" rx="27" ry="6" fill="#1b7256" opacity="0.4" />
    <rect x="-7" y="4" width="14" height="38" rx="7" fill="url(#mc-wood)" />
    <circle cx="0" cy="-12" r="33" fill="#14663f" />
    <circle cx="-1.5" cy="-14" r="31" fill="url(#mc-crown)" />
    <path d="M-21-20Q-18-33-6-36" {...shine} strokeWidth="6" opacity="0.7" />
    {[[13, -22], [-9, -4], [14, 1]].map(([x, y]) => (
      <g key={x}>
        <circle cx={x} cy={y} r="6.4" fill="#e0455a" />
        <circle cx={x! - 2} cy={y! - 2.2} r="2" fill="#fff" opacity="0.8" />
      </g>
    ))}
  </>
);
/** Yellow: a flower. */
const Flower = () => (
  <>
    {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx="3" cy="-20" rx="14.5" ry="18" fill="#c9620f" opacity="0.35" transform={`translate(0 5) rotate(${i * 60})`} />)}
    {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx="0" cy="-23" rx="14.5" ry="18" fill={i > 1 && i < 4 ? '#f3ead9' : '#ffffff'} transform={`rotate(${i * 60})`} />)}
    <circle r="17" fill="#e66a1f" />
    <circle cx="-0.8" cy="-1" r="15.4" fill="url(#mc-heart)" />
    <path d="M-9-4Q-7-10-1-11" {...shine} strokeWidth="4" opacity="0.8" />
  </>
);
/** Red: a house. */
const House = () => (
  <>
    <ellipse cx="4" cy="36" rx="36" ry="7" fill="#a92b55" opacity="0.4" />
    <rect x="14" y="-38" width="12" height="24" rx="5" fill="#ffe9c2" />
    <rect x="-28" y="-16" width="56" height="52" rx="11" fill="url(#mc-wall)" />
    <path d="M-37-8Q-41-13-35-18L-6-41Q0-46 6-41L35-18Q41-13 37-8Q35-6 31-6H-31Q-35-6-37-8Z" fill="#8d2149" />
    <path d="M-37-11Q-41-16-35-21L-6-44Q0-49 6-44L35-21Q41-16 37-11Q35-9 31-9H-31Q-35-9-37-11Z" fill="url(#mc-roof)" />
    <path d="M-26-21L-7-36" {...shine} strokeWidth="5" opacity="0.6" />
    <rect x="-8" y="9" width="17" height="27" rx="8" fill="#c98a4b" />
    <circle cx="4.4" cy="23" r="2.2" fill="#ffe08a" />
    <circle cx="-17" cy="7" r="5.6" fill="#4a8df8" />
    <circle cx="19" cy="7" r="5.6" fill="#4a8df8" />
  </>
);
/** Blue: a boat. */
const Boat = () => (
  <>
    <path d="M-2-44Q22-26 27 4H-2Z" fill="#dfe8fb" stroke="#dfe8fb" strokeWidth="5" strokeLinejoin="round" />
    <path d="M-4-42Q-3-16-9 4H-29Q-22-26-4-42Z" fill="#fff" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
    <path d="M-2-44V16" stroke="#c98a4b" strokeWidth="5" strokeLinecap="round" />
    <path d="M-38 13H38Q36 36 18 37H-18Q-36 36-38 13Z" fill="#b3352f" stroke="#b3352f" strokeWidth="6" strokeLinejoin="round" />
    <path d="M-38 11H38Q36 33 18 34H-18Q-36 33-38 11Z" fill="url(#mc-hull)" stroke="url(#mc-hull)" strokeWidth="5" strokeLinejoin="round" />
    <path d="M-29 16H-8" {...shine} strokeWidth="5" opacity="0.65" />
    <path d="M-44 38Q-33 29-22 38T0 38T22 38T44 38" {...shine} strokeWidth="7" />
  </>
);
/** Purple: mountains with snow. */
const Mountains = () => (
  <>
    <ellipse cx="3" cy="35" rx="42" ry="7" fill="#33167d" opacity="0.4" />
    <path d="M4 35L22-8Q27-15 32-8L45 28Q46 35 40 35Z" fill="#4f2bb0" />
    <path d="M27-14Q31-12 32-8L36 3Q30-1 27 4Q23 0 18 2L22-8Q24-13 27-14Z" fill="#e2e9fb" />
    <path d="M-44 28L-13-36Q-7-45-1-36L29 28Q31 35 24 35H-38Q-46 35-44 28Z" fill="url(#mc-rock)" />
    <path d="M-7-42Q-3-41-1-36L11-10Q3-16-2-6Q-9-14-15-4Q-20-10-26-9L-13-36Q-11-41-7-42Z" fill="#fff" />
    <path d="M-7-42Q-3-41-1-36L11-10Q3-16-2-6Q-2-24-7-42Z" fill="#d5def7" />
  </>
);
const TOYS: Record<PaintName, () => ReactNode> = { leaf: Tree, yellow: Flower, coral: House, blue: Boat, purple: Mountains };

export function Toy({ paint }: { paint: PaintName }) {
  const Drawing = TOYS[paint];
  return <Drawing />;
}

/** The ground of a colour: leaves, dots, bricks, waves or peaks, in a square of 40. */
const PATTERNS: Record<PaintName, ReactNode> = {
  leaf: <path d="M8 16Q9 7 18 6Q17 15 8 16ZM28 36Q29 27 38 26Q37 35 28 36Z" fill="#fff" />,
  yellow: <path d="M10 6a4 4 0 1 0 .1 0M30 26a4 4 0 1 0 .1 0" fill="#fff" />,
  coral: <path d="M4 10H18M24 30H38" stroke="#fff" strokeWidth="5" strokeLinecap="round" />,
  blue: <path d="M0 10Q5 4 10 10T20 10T30 10T40 10M0 30Q5 24 10 30T20 30T30 30T40 30" fill="none" stroke="#fff" strokeWidth="3.6" />,
  purple: <path d="M4 15L11 6L18 15M24 35L31 26L38 35" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
};

const Fade = ({ id, from, over, to }: { id: string; from: string; over?: string; to: string }) => (
  <linearGradient id={`mc-${id}`} x1="0.12" y1="0" x2="0.88" y2="1">
    <stop offset="0" stopColor={from} />
    {over && <stop offset="0.45" stopColor={over} />}
    <stop offset="1" stopColor={to} />
  </linearGradient>
);

/** All colours for the drawings of this game. Stands once on the stage. */
export const PaintBox = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <defs>
      {PAINT_NAMES.map((name) => {
        const { light, base, deep, shade } = PAINTS[name];
        return [
          <Fade key="land" id={name} from={light} over={base} to={deep} />,
          <radialGradient key="glass" id={`mc-glass-${name}`} cx="0.36" cy="0.3" r="0.78">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.24" stopColor={light} />
            <stop offset="0.66" stopColor={base} />
            <stop offset="1" stopColor={deep} />
          </radialGradient>,
          <radialGradient key="halo" id={`mc-halo-${name}`}>
            <stop offset="0.42" stopColor={light} stopOpacity="0.75" />
            <stop offset="0.7" stopColor={base} stopOpacity="0.28" />
            <stop offset="1" stopColor={base} stopOpacity="0" />
          </radialGradient>,
          <Fade key="pot" id={`pot-${name}`} from={base} to={shade} />,
          <pattern key="ground" id={`mc-ground-${name}`} width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
            {PATTERNS[name]}
          </pattern>,
        ];
      })}
      <Fade id="blank" from="#ffffff" over="#fbf5ea" to="#e9dcc6" />
      <Fade id="wood" from="#e2a968" to="#8e5a34" />
      <Fade id="crown" from="#9fe07f" over="#3dae58" to="#1b7a4a" />
      <Fade id="heart" from="#ffd98a" to="#f08c1a" />
      <Fade id="wall" from="#ffffff" to="#ffdfae" />
      <Fade id="roof" from="#f0668a" to="#a92b55" />
      <Fade id="hull" from="#ff9c8f" to="#d8433f" />
      <Fade id="rock" from="#a98cf5" over="#7a4ee0" to="#4a23a8" />
      <Fade id="rim" from="#ffffff" to="#c9d6f2" />
      <Fade id="sea" from="#a5f0ee" over="#52c8e4" to="#1f86cf" />
      <Fade id="night" from="#3b4fb0" over="#2a3786" to="#1a2260" />
      <Fade id="hill" from="#3f6f8f" to="#1b3a63" />
      <Fade id="brass" from="#ffe08a" to="#c9780f" />
      <Fade id="foam" from="#f3f6ff" to="#b7c4e6" />
      <radialGradient id="mc-glass" cx="0.36" cy="0.3" r="0.78">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.45" stopColor="#c9d5f6" />
        <stop offset="1" stopColor="#7c8cc8" />
      </radialGradient>
    </defs>
  </svg>
);
