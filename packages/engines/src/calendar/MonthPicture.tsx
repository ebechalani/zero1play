import type { ReactNode } from 'react';
import { paint } from './Paints.tsx';

/* Each drawing fills a circle of 48 units. Nothing in it belongs to a feast. */

const Snowman = () => (
  <>
    <ellipse cx="24" cy="41" rx="15" ry="3" fill="#9DB4E8" opacity=".7" />
    <path d="M10 24 4.5 18M38 24l5.5-6M5 21.5 4 22M43 21.5l1 .5" stroke="#8E5A34" strokeWidth="2" strokeLinecap="round" />
    <circle cx="24" cy="31" r="11.5" fill={paint('snow')} /><circle cx="24" cy="16.5" r="8.3" fill={paint('snow')} />
    <path d="M16.5 22.5q7.5 4.5 15 0l.5 3.5q-8 4.5-16 0Z" fill={paint('red')} /><path d="M28 25.5l4.5 7.5-4 1.5-3-7.5Z" fill={paint('red')} />
    <rect x="15" y="8.3" width="18" height="3" rx="1.5" fill="#1E2A5A" /><rect x="18" y="1.5" width="12" height="8.5" rx="2" fill="#2C3A74" /><rect x="18" y="6.5" width="12" height="2" fill="#F4525C" />
    <circle cx="20.8" cy="15.5" r="1.2" fill="#1E2A5A" /><circle cx="27.2" cy="15.5" r="1.2" fill="#1E2A5A" /><path d="M23.5 17.2l5.5 1.4-5.5 1.2Z" fill="#FF9640" />
    <circle cx="24" cy="31" r="1.2" fill="#2C3A74" /><circle cx="24" cy="36" r="1.2" fill="#2C3A74" />
  </>
);
const Mitten = ({ flip }: { flip?: boolean }) => (
  <g transform={flip ? 'translate(48 0) scale(-1 1)' : undefined}>
    <g transform="rotate(-14 15 26)">
      <path d="M7 30V17.5a7 7 0 0 1 14 0V21c1.5-2.6 4.6-2.8 5.6-1 1.2 2.2-2.6 6-5.6 10Z" fill={paint('purple')} />
      <rect x="5.5" y="29" width="17" height="7.5" rx="3.7" fill={paint('snow')} />
      <path d="M14 14.5v8M10.5 16.5l7 4M17.5 16.5l-7 4" stroke="#FFF" strokeWidth="1.7" strokeLinecap="round" />
    </g>
  </g>
);
const Mittens = () => (<><Mitten /><Mitten flip /></>);
const Butterfly = () => (
  <g transform="rotate(12 24 24)">
    <ellipse cx="14.5" cy="17.5" rx="10" ry="9" fill={paint('orange')} transform="rotate(30 14.5 17.5)" /><ellipse cx="33.5" cy="17.5" rx="10" ry="9" fill={paint('orange')} transform="rotate(-30 33.5 17.5)" />
    <ellipse cx="16.5" cy="32" rx="7" ry="6.5" fill={paint('yellow')} /><ellipse cx="31.5" cy="32" rx="7" ry="6.5" fill={paint('yellow')} />
    <circle cx="13.5" cy="16.5" r="3.2" fill="#FFF1D6" /><circle cx="34.5" cy="16.5" r="3.2" fill="#FFF1D6" /><circle cx="16" cy="32.5" r="2.1" fill="#F4525C" /><circle cx="32" cy="32.5" r="2.1" fill="#F4525C" />
    <path d="M22.5 12C20 7 17.5 6 16 6M25.5 12C28 7 30.5 6 32 6" fill="none" stroke="#2C3A74" strokeWidth="1.6" strokeLinecap="round" />
    <rect x="21.2" y="11" width="5.6" height="27" rx="2.8" fill="#2C3A74" /><rect x="22.3" y="13" width="1.5" height="9" rx=".7" fill="#8593C4" />
  </g>
);
const Umbrella = () => (
  <>
    <path d="M24 22v16.5a4 4 0 0 0 8 0" fill="none" stroke="#8E5A34" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M4.5 25.5a19.5 19.5 0 0 1 39 0q-4.8-4.5-9.7 0-4.9-4.5-9.8 0-4.9-4.5-9.8 0-4.9-4.5-9.7 0Z" fill={paint('blue')} />
    <path d="M14.2 25.5C14.5 15 19 8.5 24 6c5 2.5 9.5 9 9.8 19.5q-4.9-4.5-9.8 0-4.9-4.5-9.8 0Z" fill={paint('yellow')} /><circle cx="24" cy="5" r="1.9" fill="#1B3E9E" />
    {[[9, 33], [16, 38], [39, 33], [38, 41]].map(([x, y]) => <path key={x} d={`M${x} ${y}c2 2.7 2.6 3.6 2.6 4.8a2.6 2.6 0 0 1-5.2 0c0-1.2.6-2.1 2.6-4.8Z`} fill={paint('sky')} />)}
  </>
);
const Flower = () => (
  <>
    <path d="M24 26V44" stroke="#2E9E5B" strokeWidth="3" strokeLinecap="round" /><path d="M24 41c-8 .5-11-3-11.5-8 6-.5 10.5 2.5 11.5 8ZM24 38c7 0 10-3 10.5-8-5.5 0-9.5 3-10.5 8Z" fill={paint('leaf')} />
    {[0, 60, 120, 180, 240, 300].map((turn) => <ellipse key={turn} cx="24" cy="8.5" rx="5.6" ry="7" fill={paint('pink')} transform={`rotate(${turn} 24 18)`} />)}
    <circle cx="24" cy="18" r="5.8" fill={paint('yellow')} />
  </>
);
const Cherries = () => (
  <>
    <path d="M27 7c-8 5-12 11-12.5 20M27 7c2 7 5 12 6.5 19" fill="none" stroke="#2E9E5B" strokeWidth="2.6" strokeLinecap="round" /><path d="M27 8c4-6.5 11-6 15-3-3 5-9 7-15 3Z" fill={paint('leaf')} />
    <circle cx="14.5" cy="33" r="9.5" fill={paint('red')} /><circle cx="33.5" cy="33.5" r="9.5" fill={paint('red')} /><ellipse cx="11" cy="28.8" rx="2.7" ry="1.7" fill="#FFF" opacity=".8" transform="rotate(-35 11 28.8)" /><ellipse cx="30" cy="29.3" rx="2.7" ry="1.7" fill="#FFF" opacity=".8" transform="rotate(-35 30 29.3)" />
  </>
);
const Sun = () => (
  <>
    {Array.from({ length: 10 }, (_, i) => <rect key={i} x="21.6" y="1.5" width="4.8" height="9" rx="2.4" fill="#FFB52E" transform={`rotate(${i * 36} 24 24)`} />)}
    <circle cx="24" cy="24" r="12.5" fill={paint('yellow')} />
    <path d="M13 20.5h22l-1.2 4.2a4.4 4.4 0 0 1-8.3 0l-.6-2h-1.8l-.6 2a4.4 4.4 0 0 1-8.3 0Z" fill="#1E2A5A" /><path d="M16.5 22h3l-1.7 2.5ZM28.5 22h3l-1.7 2.5Z" fill="#8FA3E8" />
    <path d="M20 29.5q4 3.5 8 0" fill="none" stroke="#A34A08" strokeWidth="1.9" strokeLinecap="round" />
  </>
);
const IceCream = () => (
  <>
    <path d="M14.5 26h19L25.6 44.5a1.8 1.8 0 0 1-3.2 0Z" fill={paint('wood')} /><path d="M18 26.5l9.5 13M30 26.5l-9.5 13" stroke="#8E5A34" strokeWidth="1.3" opacity=".55" />
    <circle cx="17.5" cy="21" r="8" fill={paint('pink')} /><circle cx="30.5" cy="21" r="8" fill={paint('snow')} /><circle cx="24" cy="12.5" r="8.3" fill={paint('yellow')} />
    <path d="M12 26q3.5 4.5 6 .5 3 5 6 0 3 5 6 0 3 4 6-.5Z" fill="#FF8FBC" /><circle cx="24" cy="4.5" r="3" fill={paint('red')} />
  </>
);
const Satchel = () => (
  <>
    <path d="M17 12V9.5a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4V12" fill="none" stroke="#A92B55" strokeWidth="3" /><rect x="7.5" y="11" width="33" height="31" rx="8" fill={paint('red')} />
    <path d="M7.5 19a8 8 0 0 1 8-8h17a8 8 0 0 1 8 8v3.5q-16.5 9-33 0Z" fill={paint('yellow')} /><rect x="13" y="28.5" width="22" height="10.5" rx="4" fill={paint('orange')} />
    <rect x="21" y="22.5" width="6" height="8" rx="2.6" fill={paint('snow')} /><path d="M16.5 34.5h15" stroke="#B0441A" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
  </>
);
const Leaf = () => (
  <g transform="rotate(16 24 24)">
    <path d="M24 45V33" stroke="#8E5A34" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M24 3.5 28.5 12l6-2.5-.8 9 9.3-.5-4.5 7 4 3.5-8.5 2.5.5 4.5L24 34l-10.5 1.5.5-4.5L5.5 28.5l4-3.5L5 18l9.3.5-.8-9 6 2.5Z" fill={paint('orange')} stroke="#E66A1F" strokeWidth="2" strokeLinejoin="round" />
    <path d="M24 33V13M24 27l9-6.5M24 27l-9-6.5M24 32l8-2M24 32l-8-2" stroke="#B0441A" strokeWidth="1.5" strokeLinecap="round" opacity=".65" fill="none" />
  </g>
);
const Mushroom = () => (
  <>
    <ellipse cx="24" cy="42" rx="15" ry="3" fill="#8E5A34" opacity=".35" /><path d="M18 24h12c-1 7 1 11 2 15.5 0 3-16 3-16 0C17 35 19 31 18 24Z" fill={paint('cream')} />
    <path d="M4.5 24.5C5 12 13 5 24 5s19 7 19.5 19.5c0 3-39 3-39 0Z" fill={paint('red')} /><ellipse cx="18" cy="13" rx="3.8" ry="3" fill="#FFF" /><ellipse cx="31" cy="12.5" rx="3" ry="2.5" fill="#FFF" /><ellipse cx="25" cy="20.5" rx="3.2" ry="2.3" fill="#FFF" /><ellipse cx="11" cy="21" rx="2.5" ry="2" fill="#FFF" /><ellipse cx="37.5" cy="20.5" rx="2.5" ry="2" fill="#FFF" />
    <path d="M38 41c0-5 1.5-7 4-8M10 41c0-3-1-5-3-6.5" stroke="#2E9E5B" strokeWidth="2.2" strokeLinecap="round" fill="none" />
  </>
);
const Fir = () => (
  <>
    <ellipse cx="24" cy="42" rx="16" ry="3.5" fill="#C9D8F8" /><rect x="21" y="34" width="6" height="8.5" rx="2" fill={paint('wood')} />
    {([[36.5, 16.5, 13], [27, 13, 11], [17.5, 9.5, 10]] as const).map(([y, half, high]) => (
      <g key={y}>
        <path d={`M24 ${y - high}L${24 + half} ${y}H${24 - half}Z`} fill={paint('pine')} stroke="#23865A" strokeWidth="2.5" strokeLinejoin="round" />
        <path d={`M24 ${y - high - 1}l${half * 0.62} ${high * 0.62}q-2.5 2-4 0-2 2.5-4 .3-2 2.2-4 .2-1.8 1.5-${half * 1.24 - 12 > 0 ? 3 : 2.5}-.5Z`} fill="#F4F7FF" />
      </g>
    ))}
    {[[7, 12], [40, 8], [8, 27], [42, 22]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.7" fill="#FFF" />)}
  </>
);

const DRAWINGS: (() => ReactNode)[] = [Snowman, Mittens, Butterfly, Umbrella, Flower, Cherries, Sun, IceCream, Satchel, Leaf, Mushroom, Fir];

/** What the month is like: a snowman, cherries, a leaf. */
export function MonthDrawing({ month }: { month: number }) {
  const Drawing = DRAWINGS[month];
  return <Drawing />;
}
