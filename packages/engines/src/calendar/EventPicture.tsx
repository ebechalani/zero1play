import type { ReactNode } from 'react';
import { paint } from './Paints.tsx';
import type { EventId } from './rounds.ts';

const Cake = () => (
  <>
    <ellipse cx="24" cy="41.5" rx="21" ry="3.8" fill={paint('snow')} />
    <path d="M6 25h36v13q0 3-3 3H9q-3 0-3-3Z" fill={paint('pink')} /><path d="M6 25q0-5 6-5h24q6 0 6 5v3.5q-3 5-6 0-3 5-6 0-3 5-6 0-3 5-6 0-3 5-6 0-3 5-6 0Z" fill={paint('cream')} />
    {[14, 24, 34].map((x, i) => <g key={x}><rect x={x - 1.8} y="10.5" width="3.6" height="11" rx="1.5" fill={paint((['blue', 'red', 'leaf'] as const)[i])} /><path d={`M${x} 2.5c2.3 3 2.6 4 2.6 5a2.6 2.6 0 0 1-5.2 0c0-1 .3-2 2.6-5Z`} fill={paint('yellow')} /></g>)}
    {[12, 20, 28, 36].map((x) => <circle key={x} cx={x} cy="36.5" r="1.8" fill="#FFF" opacity=".85" />)}
  </>
);
const Wheel = ({ x }: { x: number }) => <g><circle cx={x} cy="32" r="8.3" fill="#DCE6FF" stroke="#2C3A74" strokeWidth="3.2" /><path d={`M${x} 25v14M${x - 7} 32h14`} stroke="#8593C4" strokeWidth="1.2" /><circle cx={x} cy="32" r="2" fill="#FF9640" /></g>;
const Bicycle = () => (
  <>
    <Wheel x={11.5} /><Wheel x={36.5} />
    <path d="M11.5 32 17.5 18.5H31L23 32ZM17.5 18.5 23 32M31 18.5 36.5 32" fill="none" stroke="#F4525C" strokeWidth="3.3" strokeLinejoin="round" strokeLinecap="round" /><path d="M31 18.5 29.5 11.5h5.5M17.5 18.5l-1.5-4.5" fill="none" stroke="#56639A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="10.5" y="11" width="11" height="4.2" rx="2.1" fill="#2C3A74" /><circle cx="23" cy="32" r="3" fill={paint('yellow')} /><circle cx="36" cy="11.5" r="1.9" fill="#2C3A74" />
  </>
);
const Kite = () => (
  <>
    <path d="M20 31c-6 3-1 6-6 8s-6 1-8 4" fill="none" stroke="#5E6DA6" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M12 36l-4-1.5.5 4.5ZM16.5 38.5l4-.5-2.5 3.5Z" fill="#FFC83A" stroke="#FFC83A" strokeWidth="1.5" strokeLinejoin="round" />
    <g transform="rotate(28 28 18)" strokeLinejoin="round" strokeWidth="2"><path d="M28 2v17H16Z" fill={paint('red')} stroke="#F4525C" /><path d="M28 2v17h12Z" fill={paint('yellow')} stroke="#FFC83A" /><path d="M16 19h12v17Z" fill={paint('blue')} stroke="#2F6AF0" /><path d="M40 19H28v17Z" fill={paint('leaf')} stroke="#5CC45A" /></g>
  </>
);
const Ball = () => (
  <>
    <ellipse cx="24" cy="43" rx="13" ry="2.5" fill="#1E2A5A" opacity=".2" /><circle cx="24" cy="23.5" r="18.5" fill={paint('snow')} />
    <path d="M24 15.5l7.2 5.2-2.7 8.5h-9l-2.7-8.5Z" fill="#2C3A74" stroke="#2C3A74" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M24 15v-6M31.5 20.7l6-2.2M28.8 29.5l3.7 5.5M19.2 29.5l-3.7 5.5M16.5 20.7l-6-2.2" stroke="#56639A" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M19 6l5 3.5L29 6c-3-1.3-7-1.3-10 0ZM41.5 17l-4 1.5.8 6.5 3.9-1.5c.3-2 .1-4.5-.7-6.5ZM35.8 37.7l-3.4-3-5 2.5.4 4.4c3-.7 6-2 8-3.9ZM12.2 37.7l3.4-3 5 2.5-.4 4.4c-3-.7-6-2-8-3.9ZM6.5 17l4 1.5-.8 6.5-3.9-1.5c-.3-2-.1-4.5.7-6.5Z" fill="#2C3A74" />
  </>
);
const Suitcase = () => (
  <>
    <path d="M17 14V9a3.5 3.5 0 0 1 3.5-3.5h7A3.5 3.5 0 0 1 31 9v5" fill="none" stroke="#56639A" strokeWidth="3.2" /><rect x="4.5" y="13" width="39" height="28" rx="7" fill={paint('blue')} />
    <rect x="11" y="13" width="4.5" height="28" fill={paint('yellow')} /><rect x="32.5" y="13" width="4.5" height="28" fill={paint('yellow')} />
    <circle cx="24" cy="27" r="6" fill={paint('red')} /><path d="M24 23l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4Z" fill="#FFF" /><rect x="9" y="40" width="6" height="4" rx="2" fill="#2C3A74" /><rect x="33" y="40" width="6" height="4" rx="2" fill="#2C3A74" />
  </>
);
const Parasol = () => (
  <>
    <path d="M2 39q11-6 22-2.5T46 37v3q0 5-6 5H8q-6 0-6-5Z" fill={paint('cream')} /><path d="M22 12l5.5 27" stroke="#8E5A34" strokeWidth="2.8" strokeLinecap="round" />
    <g transform="rotate(-11 22 15)"><path d="M3 21a19 16.5 0 0 1 38 0Z" fill={paint('red')} /><path d="M15.7 21C15.5 13 18 7 22 4.5 26 7 28.5 13 28.3 21Z" fill="#FFF" /><path d="M3 21C3.5 13 11 5 22 4.5 13 8 10 14 9.5 21ZM41 21C40.5 13 33 5 22 4.5 31 8 34 14 34.5 21Z" fill="#FFF" opacity=".55" /><circle cx="22" cy="4" r="1.9" fill="#FFC83A" /></g>
    <circle cx="38" cy="36" r="5" fill={paint('yellow')} /><path d="M34 33.5q4 2 8 .5M34.5 39q3.5-2 7-.5" stroke="#F4525C" strokeWidth="1.5" fill="none" />
  </>
);
const Star = () => (
  <><path d="M24 4.5l5.8 12.3 13.4 1.7-9.9 9.3 2.6 13.4L24 34.7 12.1 41.2l2.6-13.4-9.9-9.3 13.4-1.7Z" fill={paint('yellow')} stroke="#FFB52E" strokeWidth="4" strokeLinejoin="round" /><ellipse cx="18" cy="16.5" rx="3.4" ry="2" fill="#FFF" opacity=".8" transform="rotate(-35 18 16.5)" /></>
);

const DRAWINGS: Record<EventId, () => ReactNode> = { cake: Cake, bicycle: Bicycle, kite: Kite, ball: Ball, suitcase: Suitcase, parasol: Parasol, star: Star };

/** Something to look forward to. */
export function EventPicture({ event, className }: { event: EventId; className?: string }) {
  const Drawing = DRAWINGS[event];
  return <svg viewBox="0 0 48 48" className={className} aria-hidden><Drawing /></svg>;
}
