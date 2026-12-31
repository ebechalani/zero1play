// What can be touched on the journey of water, and the drop that travels.
import { Face, paint, Puffs, Shine, pillar, wash, type Mood, type Vinyl } from './paint.tsx';

export const SunToy = ({ isAwake }: { isAwake: boolean }) => (
  <g>
    <g className={isAwake ? 'lab-spin lab-idle' : 'lab-spin'}>
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x="-1.2" y={isAwake ? -13.6 : -11.4} width="2.4" height="4.6" rx="1.2" fill={i % 2 ? '#FFB02E' : '#FFD75E'} transform={`rotate(${i * 36})`} opacity={isAwake ? 1 : 0.7} />
      ))}
    </g>
    <circle r="8.4" fill={paint(isAwake ? 'yellow' : 'orange')} />
    <Shine x={-3.4} y={-4.6} rx={2} />
    <Face y={0.6} size={1.15} mood={isAwake ? 'awake' : 'asleep'} />
    {!isAwake && (
      <g>
        <path d="M-7.6 -4.4 Q-4 -13 5 -12.4 Q12 -11.6 12.6 -4.6 Q9 -8.4 6.6 -5 Q0 -7.4 -7.6 -4.4 Z" fill={paint('purple')} />
        <path d="M-7.8 -4 Q0 -7.4 7.2 -4.4" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <circle cx="12.6" cy="-3.8" r="1.9" fill={paint('snow')} />
      </g>
    )}
  </g>
);

export const WindToy = ({ isBlowing }: { isBlowing: boolean }) => (
  <g>
    <g fill="#8CD9EE">
      <circle cx="-8" cy="2.6" r="5" />
      <circle cx="-7" cy="-3.4" r="4.2" />
      <circle cx="-1.6" cy="5" r="4.4" />
    </g>
    <circle cx="-0.6" cy="-0.4" r="7.4" fill="url(#lab-glass)" />
    <path d="M-1.4 -7.4 q-1 -3.6 2.4 -4 q3 0 2.4 2.6 q-0.8 1.6 -2.2 0.6" fill="none" stroke="#8CD9EE" strokeWidth="1.8" strokeLinecap="round" />
    <Shine x={-3.6} y={-4.2} rx={1.9} />
    <g fill="#1E2A5A">
      <ellipse cx="-1.4" cy="-1.6" rx="0.95" ry="1.25" />
      <ellipse cx="3" cy="-1.6" rx="0.95" ry="1.25" />
      <circle cx="-1.7" cy="-2.1" r="0.36" fill="#fff" />
      <circle cx="2.7" cy="-2.1" r="0.36" fill="#fff" />
    </g>
    <circle cx="-2.6" cy="1.4" r="1.5" fill="#FF6B6B" opacity="0.4" />
    <circle cx="5.4" cy="1.8" r="2.1" fill="#6FC3DE" />
    <circle cx="5.9" cy="1.8" r="1.3" fill="#1E5A8A" />
    <g className={isBlowing ? 'lab-gust' : 'lab-idle lab-breath'} fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round">
      <path d="M9 1.8 H16 q3 0 3 -2.4 q0 -1.9 -1.8 -1.9" />
      <path d="M9.6 5 H13.6 q2.2 0 2.2 1.7" />
      <path d="M8.6 -1.4 H11" />
    </g>
  </g>
);

export const CloudToy = ({ isHeavy }: { isHeavy: boolean }) => (
  <Puffs fill={isHeavy ? 'url(#lab-slate)' : 'url(#lab-snow)'}>
    <Face y={0.6} size={1.1} />
  </Puffs>
);

/** The hero of the journey. */
export const DropToy = ({ look, mood }: { look: 'clean' | 'used' | 'snow'; mood: Mood }) => (
  <g>
    <path d="M0 -6.6 C1.8 -3.4 4.8 -1.4 4.8 2 A4.8 4.8 0 0 1 -4.8 2 C-4.8 -1.4 -1.8 -3.4 0 -6.6 Z" fill="#fff" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M0 -6.6 C1.8 -3.4 4.8 -1.4 4.8 2 A4.8 4.8 0 0 1 -4.8 2 C-4.8 -1.4 -1.8 -3.4 0 -6.6 Z" fill={paint(look === 'used' ? 'soil' : look === 'snow' ? 'snow' : 'water')} />
    <Shine x={-2.4} y={-1.6} rx={1.3} turn={-58} opacity={0.9} />
    <Face y={1.6} size={0.78} mood={mood} />
    {look === 'used' && <g fill="#6B3F2A" opacity="0.6"><circle cx="-3" cy="4" r="0.7" /><circle cx="3.4" cy="-0.6" r="0.6" /><circle cx="1.6" cy="5.4" r="0.6" /></g>}
    {look === 'snow' && <g><path d="M-4.4 -2.2 Q0 -5 4.4 -2.2" stroke={wash('coral')} strokeWidth="2.4" fill="none" strokeLinecap="round" /><circle cy="-7" r="1.6" fill={paint('coral')} /></g>}
  </g>
);

const Flower = ({ x, y, color, size = 1 }: { x: number; y: number; color: Vinyl; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M0 0 V-6" stroke="#2E9E5B" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M0 -1.6 q-3 -0.2 -3.4 -2.8 q3 -0.2 3.4 2.8 M0 -2.4 q2.6 -0.2 3 -2.4 q-2.6 -0.2 -3 2.4" fill="#5CC45A" />
    <g className="lab-turn lab-bloom" style={{ transformOrigin: '0px -4px' }}>
      {Array.from({ length: 5 }, (_, i) => (
        <circle key={i} cx={Math.sin((i * Math.PI * 2) / 5) * 2.2} cy={-8 - Math.cos((i * Math.PI * 2) / 5) * 2.2} r="1.75" fill={paint(color)} />
      ))}
      <circle cx="0" cy="-8" r="1.5" fill={paint('yellow')} />
    </g>
  </g>
);
export const FlowerBed = () => (
  <g>
    <ellipse cx="0.6" cy="5.4" rx="13" ry="2" fill="#1B7256" opacity="0.25" />
    <Flower x={-8} y={5} color="coral" size={1.05} />
    <Flower x={0} y={5.6} color="pink" size={1.3} />
    <Flower x={8} y={5} color="purple" size={1.05} />
  </g>
);

/** Somebody thinks of water. */
export const WishToy = () => (
  <g>
    <circle cx="-4.4" cy="6" r="0.9" fill="#fff" />
    <circle cx="-3" cy="4.4" r="1.3" fill="#fff" />
    <ellipse rx="6" ry="4.6" fill="#fff" />
    <path d="M0 -3 C0.9 -1.4 2.2 -0.6 2.2 0.9 A2.2 2.2 0 0 1 -2.2 0.9 C-2.2 -0.6 -0.9 -1.4 0 -3 Z" fill={paint('water')} />
  </g>
);

/** 16 wide and 32 high. The window in the tank shows how much is in it. */
export const TowerToy = ({ isFull, isPumping }: { isFull: boolean; isPumping: boolean }) => (
  <g>
    <ellipse cx="1" cy="14.6" rx="9" ry="1.8" fill="#1B7256" opacity="0.28" />
    <path d="M-5.4 14.4 L-3.8 -4 H3.8 L5.4 14.4 Q0 16.2 -5.4 14.4 Z" fill={pillar('snow')} />
    <rect x="-7.8" y="-13.6" width="15.6" height="12" rx="5.4" fill={paint('turquoise')} />
    <path d="M-6 -13.2 Q0 -19.6 6 -13.2 Q0 -11.6 -6 -13.2 Z" fill={paint('coral')} />
    <circle cy="-16.6" r="1.2" fill={paint('yellow')} />
    <rect x="-5.4" y="-11.4" width="10.8" height="7.8" rx="3.6" fill="#0B5A6B" />
    <clipPath id="lab-tank">
      <rect x="-4.6" y="-10.7" width="9.2" height="6.4" rx="3" />
    </clipPath>
    <g clipPath="url(#lab-tank)">
      <rect x="-5" y="-11" width="10" height="7" fill="url(#lab-glass)" opacity="0.35" />
      <rect className="lab-rise" x="-5" y="-9.6" width="10" height="7" fill={wash('water')} style={{ transform: `translateY(${isFull ? 0 : 4.6}px)` }} />
    </g>
    <Shine x={-5} y={-11.4} rx={1.6} />
    {/* The pump that lifts the water. */}
    <rect x="-6.4" y="5" width="12.8" height="9.6" rx="3.4" fill={paint('blue')} />
    <circle cy="8.8" r="4.4" fill="#1E2F86" opacity="0.4" />
    <g className={isPumping ? 'lab-spin lab-fast' : 'lab-spin'} style={{ transformOrigin: '0px 8.6px' }}>
      <circle cy="8.6" r="3.5" fill="none" stroke={paint('yellow')} strokeWidth="1.7" />
      <path d="M0 5.4 V11.8 M-2.8 7 L2.8 10.2 M2.8 7 L-2.8 10.2" stroke="#F08C1A" strokeWidth="1.1" strokeLinecap="round" />
      <circle cy="8.6" r="1.2" fill="#fff" />
    </g>
  </g>
);

/** 30 wide and 30 high, open in front so that everybody sees who is waiting. */
export function HouseToy({ mood }: { mood: 'waiting' | 'showering' | 'clean' }) {
  return (
    <g>
      <ellipse cx="1" cy="14.4" rx="16" ry="1.8" fill="#1B7256" opacity="0.28" />
      <rect x="-13" y="-6" width="26" height="20.4" rx="4" fill={paint('wood')} />
      <path d="M-16 -4.4 Q-16.4 -6.4 -14.6 -7.6 L-2.6 -14.6 Q0 -16 2.6 -14.6 L14.6 -7.6 Q16.4 -6.4 16 -4.4 Q15.4 -3 13.6 -3 H-13.6 Q-15.4 -3 -16 -4.4 Z" fill={paint('coral')} />
      <Shine x={-7.4} y={-9.8} rx={3} turn={-30} opacity={0.6} />
      <rect x="-10.6" y="-1.6" width="21.2" height="14.4" rx="2.8" fill="#DDF6FF" />
      <g fill="#BDE8F6">
        {[-8.4, -4.2, 0, 4.2].map((x, i) => (
          <rect key={x} x={x} y={i % 2 ? 1.4 : -0.6} width="3.4" height="3.4" rx="0.8" />
        ))}
        <rect x="6.4" y="4" width="3.4" height="3.4" rx="0.8" />
        <rect x="-9.2" y="5.4" width="3.4" height="3.4" rx="0.8" />
      </g>
      {/* The shower. */}
      <path d="M9 12 V1.4 Q9 -0.2 7.4 -0.2 H2.4" stroke="#8593C4" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M-1.4 1.6 Q-1.4 -0.8 1.8 -0.8 Q5 -0.8 5 1.6 Z" fill={paint('slate')} />
      <ellipse cx="1.4" cy="12.2" rx="8" ry="1.5" fill="#8FD0F2" />
      <Friend mood={mood} />
      {mood === 'waiting' && <path d="M-9.6 4.4 h4.2 v6.4 q-1 0.9 -2.1 0 t-2.1 0 Z" fill={paint('yellow')} />}
      {mood === 'clean' && (
        <g fill="#FFE24D">
          <path d="M-8 1.6 l0.8 1.7 1.7 0.8 -1.7 0.8 -0.8 1.7 -0.8 -1.7 -1.7 -0.8 1.7 -0.8 Z M8 6 l0.6 1.3 1.3 0.6 -1.3 0.6 -0.6 1.3 -0.6 -1.3 -1.3 -0.6 1.3 -0.6 Z" />
        </g>
      )}
    </g>
  );
}

/** A round friend with two ears. Clean, it wears its towel as a hat. */
const Friend = ({ mood }: { mood: 'waiting' | 'showering' | 'clean' }) => (
  <g transform="translate(1.6 7.4)">
    <circle cx="-3" cy="-3.6" r="1.6" fill={paint('pink')} />
    <circle cx="3" cy="-3.6" r="1.6" fill={paint('pink')} />
    <ellipse cx="0" cy="0.4" rx="4.5" ry="4.6" fill={paint('pink')} />
    <Shine x={-2} y={-2.2} rx={1.1} />
    <Face y={0.2} size={0.72} mood={mood === 'waiting' ? 'waiting' : 'awake'} />
    {mood === 'waiting' && <g fill="#A9693F" opacity="0.75"><circle cx="-2.8" cy="3" r="0.8" /><circle cx="3.2" cy="-1.6" r="0.6" /><circle cx="1.8" cy="3.8" r="0.7" /></g>}
    {mood === 'showering' && <g fill="#fff"><circle cx="-2.4" cy="-3.8" r="1.4" /><circle cx="0" cy="-4.4" r="1.7" /><circle cx="2.4" cy="-3.7" r="1.3" /><circle cx="-4" cy="1.4" r="1" /><circle cx="4" cy="2" r="1.1" /></g>}
    {mood === 'clean' && <path d="M-4 -2.6 Q-3.4 -7.6 1 -7.4 Q4.4 -7 4 -2.6 Q0 -4.6 -4 -2.6 Z" fill={paint('yellow')} />}
  </g>
);

/** 26 wide and 17 high: two round basins with turning arms. */
export const WorksToy = ({ look }: { look: 'empty' | 'used' | 'cleaning' }) => (
  <g>
    <ellipse cx="0.6" cy="7.6" rx="13.6" ry="1.6" fill="#1B7256" opacity="0.28" />
    <rect x="-3.6" y="-8" width="7.6" height="12" rx="2.4" fill={paint('yellow')} />
    <path d="M-4.8 -6.2 Q0.2 -11.4 5.2 -6.2 Q0.2 -4.6 -4.8 -6.2 Z" fill={paint('blue')} />
    <circle cx="0.2" cy="-2.6" r="1.6" fill="url(#lab-glass)" />
    {[-6.8, 7].map((x, i) => (
      <g key={x} transform={`translate(${x} 2)`}>
        <path d="M-6 0 V3.6 Q-6 6.2 0 6.2 T6 3.6 V0 Z" fill={pillar('slate')} />
        <ellipse rx="6" ry="2.6" fill="#EEF3FF" />
        <ellipse rx="4.8" ry="1.9" fill={look === 'empty' ? '#8593C4' : i === 1 && look === 'used' ? '#B99B62' : i === 1 ? '#8FC9C0' : look === 'cleaning' ? '#5CC8F2' : '#A9B7E2'} />
        <g className={look === 'cleaning' ? 'lab-sweep' : undefined}>
          <rect x="-4.4" y="-1.1" width="8.8" height="1.3" rx="0.65" fill={paint('coral')} />
        </g>
        <circle cy="-0.8" r="1.1" fill="#fff" />
      </g>
    ))}
    <Shine x={-10.6} y={4.6} rx={1.4} turn={-70} opacity={0.6} />
  </g>
);
