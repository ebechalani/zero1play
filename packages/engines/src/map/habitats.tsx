// Where animals live, as round windows into a landscape: trees, sand, ice, waves.
import type { CSSProperties, ReactNode } from 'react';
import { Shine, Toy, type Fill } from './toys.tsx';

const fir = (x: number, y: number, s: number, fill: Fill) => (
  <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-3" y="-8" width="6" height="12" rx="2.5" fill="#8E5A34" />
    <path d="M0-52 13-32H7L18-17H10L22-3Q0 3-22-3L-10-17H-18L-7-32H-13Z" fill={fill('leaf')} />
    <path d="M1-52 13-32H7L18-17H10L22-3Q12 0 4 0Z" fill="#1B7256" opacity="0.4" />
  </g>
);
const palm = (x: number, y: number, s: number, key: number) => (
  <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-2 0Q4-20 0-42" stroke="#A86B3A" strokeWidth="6" fill="none" strokeLinecap="round" />
    <g fill="#3BAA5C"><path d="M0-42Q-18-54-28-38-14-44 0-40Z" /><path d="M0-42Q18-54 28-38 14-44 0-40Z" /><path d="M0-42Q-22-42-22-24-12-36 0-39Z" /><path d="M0-42Q22-42 22-24 12-36 0-39Z" /></g>
    <path d="M0-43Q-6-60-20-58-8-52-1-42ZM0-43Q6-60 20-58 8-52 1-42Z" fill="#8AD86A" /><circle cx="-2" cy="-39" r="3" fill="#8E5A34" /><circle cx="3" cy="-38.5" r="3" fill="#B0703C" />
  </g>
);
const berg = (fill: Fill) => (
  <>
    <path d="M18 70 30 38 44 26 56 42 66 34 82 70Z" fill={fill('white')} /><path d="M44 26 56 42 52 70H40Z" fill="#9FC4F0" opacity="0.55" /><path d="M66 34 82 70H66L62 48Z" fill="#7FA9E0" opacity="0.6" />
    <Shine x={34} y={42} w={13} h={3.5} turn={-66} opacity={1} />
  </>
);

const SKIES: Record<string, [string, string]> = {
  forest: ['#E3F6D0', '#9ED98A'], savanna: ['#FFF0BE', '#FFC766'], jungle: ['#C9F2C6', '#4DB77C'], desert: ['#FFF3D0', '#FFD08A'], sea: ['#D5F3FF', '#5FC3F0'], arctic: ['#EAF6FF', '#A9D3F7'], antarctica: ['#F1ECFF', '#B9C4F6'],
};
const VIEWS: Record<string, (fill: Fill) => ReactNode> = {
  forest: (fill) => <><path d="M0 72Q50 60 100 72V100H0Z" fill={fill('leaf')} />{fir(28, 78, 0.85, fill)}{fir(74, 78, 0.92, fill)}{fir(51, 88, 1.18, fill)}</>,
  savanna: (fill) => (
    <>
      <circle cx="26" cy="32" r="11" fill={fill('gold')} />
      <path d="M0 72Q40 62 100 70V100H0Z" fill={fill('gold')} /><path d="M0 84Q50 74 100 84V100H0Z" fill="#D98A2B" opacity="0.45" />
      <path d="M60 80Q58 62 61 50M61 60Q52 52 46 46M61 58Q72 52 78 44" stroke="#8E5A34" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="62" cy="36" rx="31" ry="9.5" fill={fill('leaf')} /><ellipse cx="46" cy="43" rx="15" ry="5.5" fill={fill('leaf')} /><ellipse cx="80" cy="42" rx="13" ry="5" fill={fill('leaf')} /><Shine x={48} y={31} w={18} h={3.5} turn={-6} opacity={0.6} />
      <path d="M22 82q-2-9-5-12M24 82q0-9 2-14M27 82q3-7 7-9" stroke="#A8601C" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </>
  ),
  jungle: (fill) => (
    <>
      <path d="M0 78Q50 68 100 78V100H0Z" fill={fill('leaf')} />{palm(28, 82, 1, 0)}{palm(72, 80, 1.15, 1)}
      <path d="M50 96Q34 80 20 86 30 98 50 99ZM50 96Q66 78 82 86 70 98 50 99ZM50 98Q40 72 50 60 60 72 50 98Z" fill="#1F8A55" /><path d="M50 95V68" stroke="#8AD86A" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  desert: (fill) => (
    <>
      <circle cx="74" cy="28" r="11" fill={fill('gold')} /><path d="M0 66Q28 40 56 62 80 50 100 62V100H0Z" fill={fill('stone')} /><path d="M28 51Q42 50 56 62 40 72 44 100H100V62Q80 50 56 62" fill="#C08F50" opacity="0.35" />
      <path d="M0 86Q36 66 100 88V100H0Z" fill={fill('gold')} opacity="0.75" />{palm(24, 84, 0.85, 0)}
    </>
  ),
  sea: (fill) => (
    <>
      {[[46, 'sea', 0.7], [62, 'sea', 0.85], [78, 'sea', 1]].map(([y, vinyl, opacity], i) => <path key={i} d={`M-10 ${y}q${10 - i * 2}-12 20 0t20 0 20 0 20 0 20 0 20 0V104H-10Z`} fill={fill(vinyl as 'sea')} opacity={Number(opacity)} />)}
      <path d="M8 52q4-6 9-5M44 68q5-6 10-5M66 84q5-6 10-5" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /><circle cx="28" cy="28" r="10" fill={fill('gold')} />
    </>
  ),
  arctic: (fill) => <>{berg(fill)}<path d="M0 68Q50 62 100 68V100H0Z" fill={fill('sea')} /><rect x="10" y="74" width="46" height="9" rx="4.5" fill={fill('white')} /><rect x="54" y="87" width="34" height="8" rx="4" fill={fill('white')} /><path d="M12 24q14-9 28-3t30-5" stroke="#8CE7B8" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.8" /></>,
  antarctica: (fill) => <><circle cx="73" cy="28" r="9" fill={fill('gold')} /><path d="M6 72 24 46 38 58 54 32 70 56 80 48 96 72Z" fill={fill('slate')} opacity="0.75" /><path d="M54 32 63 45 56 43 52 48 46 44ZM24 46 31 52 25 52 20 52ZM80 48 86 57 79 55 75 53Z" fill="#fff" /><path d="M0 72Q50 62 100 72V100H0Z" fill={fill('white')} /><path d="M12 82q16-5 30-1M56 89q12-4 26 0" stroke="#A9BCEB" strokeWidth="3" fill="none" strokeLinecap="round" /></>,
};

export function Habitat({ id, className, style }: { id: string; className?: string; style?: CSSProperties }) {
  const [high, low] = SKIES[id];
  return (
    <Toy className={className} style={style}>
      {(fill) => (
        <>
          <clipPath id={`mp-window-${id}`}><circle cx="50" cy="50" r="46" /></clipPath>
          <linearGradient id={`mp-sky-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={high} /><stop offset="1" stopColor={low} /></linearGradient>
          <circle cx="50" cy="51" r="49" fill="#A9B7E2" /><circle cx="50" cy="49.5" r="49" fill={fill('white')} />
          <g clipPath={`url(#mp-window-${id})`}><rect width="100" height="100" fill={`url(#mp-sky-${id})`} />{VIEWS[id](fill)}</g>
          <Shine x={24} y={21} w={16} h={5} turn={-42} opacity={0.75} />
        </>
      )}
    </Toy>
  );
}
