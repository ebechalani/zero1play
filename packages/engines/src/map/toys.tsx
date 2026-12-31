// What all drawings of this game share: the colours of vinyl with light from the upper left, eyes and shine.
import { useId, type CSSProperties, type ReactNode } from 'react';

const VINYL = {
  stone: ['#FFEBC4', '#EBC98C', '#C08F50'], marble: ['#FFFFFF', '#F2F3FC', '#C5CDEA'], shade: ['#D9AE6C', '#C28F4E', '#9A6636'], iron: ['#D9A777', '#A9713F', '#74431F'],
  copper: ['#BFF0DA', '#6CC9AC', '#2F8E82'], gold: ['#FFF0A8', '#FFC93C', '#E8871A'], rose: ['#FFC3AE', '#E98B73', '#B0524C'], leaf: ['#C4EC8A', '#6FC45C', '#2E8F58'],
  glass: ['#E6F6FF', '#9CC9EE', '#4C80BF'], slate: ['#A9B8E4', '#6C7DB8', '#414F8A'], sea: ['#BFEBFF', '#58BDEB', '#2482C4'], white: ['#FFFFFF', '#F4F6FF', '#C9D3F0'],
  ink: ['#5A6496', '#333D6E', '#1E2A5A'], fur: ['#F0BC85', '#CC8748', '#8F5426'], dark: ['#A5714C', '#6E4329', '#432417'], cream: ['#FFFBEF', '#F6E6C8', '#D6B686'], orange: ['#FFD08E', '#FF9640', '#E2641E'], coral: ['#FFB3A9', '#FF6B6B', '#D6405A'],
} as const;
export type Vinyl = keyof typeof VINYL;
/** Gives the fill of a colour. */
export type Fill = (vinyl: Vinyl) => string;

export function Toy({ children, className, style, box = '0 0 100 100' }: { children(fill: Fill): ReactNode; className?: string; style?: CSSProperties; box?: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  return (
    <svg viewBox={box} className={className} style={style} aria-hidden="true">
      <defs>
        {Object.entries(VINYL).map(([name, [light, base, deep]]) => (
          <linearGradient key={name} id={`${id}${name}`} x1="0.12" y1="0" x2="0.88" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="0.5" stopColor={base} />
            <stop offset="1" stopColor={deep} />
          </linearGradient>
        ))}
      </defs>
      {children((vinyl) => `url(#${id}${vinyl})`)}
    </svg>
  );
}

export const Eye = ({ x, y, r = 2.6 }: { x: number; y: number; r?: number }) => (
  <>
    <ellipse cx={x} cy={y} rx={r * 0.84} ry={r} fill="#1E2A5A" />
    <circle cx={x - r * 0.28} cy={y - r * 0.4} r={r * 0.32} fill="#fff" />
  </>
);
export const Shine = ({ x, y, w = 7, h = 3, turn = -30, opacity = 0.7 }: { x: number; y: number; w?: number; h?: number; turn?: number; opacity?: number }) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={h / 2} fill="#fff" opacity={opacity} transform={`rotate(${turn} ${x} ${y})`} />
);
export const Cheek = ({ x, y, r = 2.6 }: { x: number; y: number; r?: number }) => <ellipse cx={x} cy={y} rx={r * 1.2} ry={r * 0.8} fill="#FF6B6B" opacity="0.38" />;
