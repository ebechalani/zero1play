import type { ReactNode } from 'react';
import { seasonOf } from './dates.ts';
import { MonthDrawing } from './MonthPicture.tsx';
import { paint, type Vinyl } from './Paints.tsx';
import type { RingId } from './rounds.ts';

/* The days are named after the lights in the sky: Monday after the moon, Saturday after Saturn, Sunday after the sun. */
const Shine = () => <ellipse cx="16" cy="14.5" rx="4.2" ry="2.5" fill="#FFF" opacity=".75" transform="rotate(-35 16 14.5)" />;
const DAYS: (() => ReactNode)[] = [
  () => (<><circle cx="24" cy="24" r="15" fill={paint('snow')} />{[[19, 28, 3.5], [30, 20, 2.8], [28.5, 31, 2], [21, 18, 1.7]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#B9C7EC" />)}<Shine /></>),
  () => (<><circle cx="24" cy="24" r="15" fill={paint('red')} /><path d="M10 27q7-4 13 0t15-1M13 34q8-3 14 0t8-1" stroke="#B52A55" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity=".6" /><circle cx="30" cy="17" r="2.5" fill="#B52A55" opacity=".5" /><Shine /></>),
  () => (<><circle cx="24" cy="24" r="12.5" fill={paint('slate')} />{[[20, 28, 2.6], [29, 22, 2.2], [27.5, 31, 1.5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#5E6DA6" opacity=".6" />)}<ellipse cx="18" cy="17" rx="3.5" ry="2" fill="#FFF" opacity=".75" transform="rotate(-35 18 17)" /></>),
  () => (<><circle cx="24" cy="24" r="17.5" fill={paint('orange')} /><path d="M7.5 18.5q8 3 16 1t17-1.5M6.8 27q9 3 17 .8t17.3-.8M11 35q7 1.5 13 .3t13-.3" stroke="#FFF1D6" strokeWidth="2.8" fill="none" opacity=".75" strokeLinecap="round" /><ellipse cx="31" cy="30" rx="4" ry="2.4" fill="#C62C4B" opacity=".8" /><Shine /></>),
  () => (<><circle cx="24" cy="24" r="15" fill={paint('leaf')} /><path d="M10 21q7-3.5 13-.5t15-1M10.5 29.5q7-3 13 0t14-.5" stroke="#FFF" strokeWidth="2.4" fill="none" opacity=".6" strokeLinecap="round" /><Shine /></>),
  () => (<><path d="M5 31C1 26 14 17 26 13.5S45 12.5 43 17" fill="none" stroke="#8B5CF6" strokeWidth="3.6" strokeLinecap="round" /><circle cx="24" cy="24" r="12.5" fill={paint('purple')} /><path d="M12.5 21q6 2 12 0t10.5-2" stroke="#E9DEFF" strokeWidth="2.2" fill="none" opacity=".8" /><path d="M5 31c4 4.5 17 .5 27-6s14-11.5 11-14" fill="none" stroke="#C9ADFF" strokeWidth="3.6" strokeLinecap="round" /><ellipse cx="18.5" cy="16.5" rx="3.2" ry="1.9" fill="#FFF" opacity=".7" transform="rotate(-35 18.5 16.5)" /></>),
  () => (<>{Array.from({ length: 12 }, (_, i) => <rect key={i} x="21.8" y="2.5" width="4.4" height="8" rx="2.2" fill="#FFB52E" transform={`rotate(${i * 30} 24 24)`} />)}<circle cx="24" cy="24" r="12.8" fill={paint('yellow')} /><ellipse cx="18" cy="17" rx="3.5" ry="2" fill="#FFF" opacity=".8" transform="rotate(-35 18 17)" /></>),
];

const Trunk = () => <path d="M21.5 42c1-6 .5-10 0-14L15 20.5M24 30l0-14M26.5 42c-1-6-.5-10 0-14L33 20.5" fill="none" stroke="#8E5A34" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />;
const Crown = ({ color }: { color: Vinyl }) => (<><circle cx="13.5" cy="21" r="8.5" fill={paint(color)} /><circle cx="34.5" cy="21" r="8.5" fill={paint(color)} /><circle cx="24" cy="14.5" r="11.5" fill={paint(color)} /><circle cx="24" cy="24" r="8" fill={paint(color)} /></>);
const dots = (places: number[][], color: string, r = 1.9) => places.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill={color} />);
const SPOTS = [[13, 19], [20, 11], [29, 13], [35, 21], [24, 22], [16, 26], [31, 27]];
/** One tree, four times a year. */
const SEASONS: (() => ReactNode)[] = [
  () => (<><ellipse cx="24" cy="42" rx="17" ry="4" fill="#FFF" /><Trunk /><path d="M11 17.5l4 3M37 17.5l-4 3M24 16l-4-5M24 17l4-6" stroke="#8E5A34" strokeWidth="3" strokeLinecap="round" /><path d="M10 15.5l4.5 3.2M38 15.5l-4.5 3.2M19.5 9.5l3.2 4M28.5 9.5l-3.2 4" stroke="#FFF" strokeWidth="2.6" strokeLinecap="round" />{dots([[8, 8], [40, 7], [33, 31], [9, 30], [24, 4]], '#FFF')}</>),
  () => (<><ellipse cx="24" cy="42" rx="17" ry="4" fill="#5CC45A" /><Trunk /><Crown color="pink" />{dots(SPOTS, '#FFF')}</>),
  () => (<><ellipse cx="24" cy="42" rx="17" ry="4" fill="#5CC45A" /><Trunk /><Crown color="leaf" />{dots(SPOTS, '#F4525C', 2.5)}</>),
  () => (<><ellipse cx="24" cy="42" rx="17" ry="4" fill="#D9975A" /><Trunk /><Crown color="orange" />{dots([[10, 40], [35, 41], [40, 33], [8, 32]], '#FF9640', 2.3)}</>),
];

/** The ground behind a picture. */
const GROUNDS: Record<RingId, (item: number) => string> = {
  week: () => '#26337E',
  months: (month) => SEASON_GROUND[seasonOf(month)],
  seasons: (season) => SEASON_GROUND[season],
};
const SEASON_GROUND = ['#A9C9FF', '#CDEFA6', '#FFE489', '#FFD2A6'];

/** One of the round pictures of a ring. */
export function RingPicture({ ring, item }: { ring: RingId; item: number }) {
  return (
    <svg viewBox="0 0 60 62" aria-hidden>
      <circle cx="30" cy="32.5" r="29" fill="#1E2A5A" opacity=".32" /><circle cx="30" cy="30" r="29.5" fill="#FFF" /><circle cx="30" cy="30" r="26" fill={GROUNDS[ring](item)} />
      <path d="M30 4a26 26 0 0 1 26 26 26 26 0 0 1-39 22.5A26 26 0 0 0 48 11 26 26 0 0 0 30 4Z" fill="#1E2A5A" opacity=".07" />
      <g transform="translate(9.5 9.5) scale(.855)">{ring === 'week' ? DAYS[item]() : ring === 'seasons' ? SEASONS[item]() : <MonthDrawing month={item} />}</g>
    </svg>
  );
}
