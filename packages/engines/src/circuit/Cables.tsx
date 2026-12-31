import { endsOf, type Part, type Side } from './parts.ts';

/** From light to shade. */
const TONES = {
  blue: ['#93B8FF', '#4C7DF2', '#1B46B8'],
  orange: ['#FFD0A1', '#FF9640', '#D95A17'],
} as const;
export type Tone = keyof typeof TONES;

const TIPS: Record<Side, [number, number]> = { 0: [100, 50], 1: [50, 100], 2: [0, 50], 3: [50, 0] };

/** Thick cables that go from the middle to the sides. Where two of them meet, their metal ends make one sleeve. */
export function Cables({ part, tone }: { part: Pick<Part, 'kind' | 'rot'>; tone: Tone }) {
  const ends = endsOf(part);
  const [light, base, deep] = TONES[tone];
  const [first, ...rest] = ends;
  const way = (reach: number) => {
    const tip = (side: Side) => TIPS[side].map((value) => 50 + (value - 50) * reach);
    return [`M${tip(first)}L50 50`, ...rest.map((side, i) => (i === 0 ? `L${tip(side)}` : `M50 50L${tip(side)}`))].join('');
  };
  return (
    <g fill="none" strokeLinejoin="round">
      <path d={way(1)} stroke={deep} strokeWidth="18" transform="translate(0.8 1.4)" />
      <path d={way(1)} stroke={base} strokeWidth="15.5" />
      <path d={way(0.84)} stroke={light} strokeWidth="4.5" transform="translate(-2.6 -3)" strokeLinecap="round" opacity="0.85" />
      {ends.map((side) => {
        const isLying = side % 2 === 0;
        const [x, y] = TIPS[side];
        const box = isLying ? { x: side === 0 ? x - 8 : x, y: y - 11, width: 8, height: 22 } : { x: x - 11, y: side === 1 ? y - 8 : y, width: 22, height: 8 };
        return (
          <g key={side} stroke="none">
            <rect {...box} fill="#7E8CC2" />
            <rect {...box} {...(isLying ? { height: 14, y: box.y + 1 } : { width: 14, x: box.x + 1 })} fill="#B7C4E6" />
            <rect {...box} {...(isLying ? { height: 5, y: box.y + 4 } : { width: 5, x: box.x + 4 })} fill="#FFFFFF" />
          </g>
        );
      })}
    </g>
  );
}
