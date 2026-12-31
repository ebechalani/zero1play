// The machines that make electricity, and the houses that use it.
import type { Battery, Time } from './energy.ts';
import { Face, paint, pillar, Puffs, Shine, wash, type Vinyl } from './paint.tsx';

/** One small sun stands for one piece of electricity. Pale, it is only possible. */
export const SunDot = ({ x, y, r = 2.1, isOn }: { x: number; y: number; r?: number; isOn: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 2.1})`} opacity={isOn ? 1 : 0.9}>
    {isOn && (
      <g stroke="#FF9640" strokeWidth="0.9" strokeLinecap="round">
        {[0, 45, 90, 135].map((turn) => (
          <path key={turn} d="M0 -2.3 V2.3" transform={`rotate(${turn})`} />
        ))}
      </g>
    )}
    <circle r={isOn ? 1.85 : 1.7} fill={isOn ? paint('yellow') : '#fff'} stroke={isOn ? 'none' : '#A9B7E2'} strokeWidth="0.55" />
    {isOn && <ellipse cx="-0.6" cy="-0.8" rx="0.6" ry="0.32" fill="#fff" opacity="0.9" transform="rotate(-32 -0.6 -0.8)" />}
  </g>
);

/** A plate with as many suns as something gives. */
export const Plate = ({ y, count, on }: { y: number; count: number; on: number }) =>
  count === 0 ? null : (
    <g transform={`translate(0 ${y})`}>
      <rect x={-count * 2.4 - 0.9} y="-2.9" width={count * 4.8 + 1.8} height="5.8" rx="2.9" fill="#1E2A5A" opacity="0.2" transform="translate(0.3 0.5)" />
      <rect x={-count * 2.4 - 0.9} y="-2.9" width={count * 4.8 + 1.8} height="5.8" rx="2.9" fill="#fff" />
      {Array.from({ length: count }, (_, i) => (
        <SunDot key={i} x={(i - (count - 1) / 2) * 4.8} y={0} r={1.85} isOn={i < on} />
      ))}
    </g>
  );

/** Sun, evening sun or moon: the time of the day. */
export const ClockToy = ({ time, isHidden }: { time: Time; isHidden: boolean }) => (
  <g>
    {time === 'night' ? (
      <g>
        <circle r="9.4" fill="#fff" opacity="0.18" />
        <circle r="7.6" fill={paint('snow')} />
        <g fill="#C3D0F0"><circle cx="4" cy="-3.6" r="1.3" /><circle cx="-4.6" cy="3.8" r="1" /><circle cx="3.6" cy="4.6" r="0.8" /></g>
        <Face y={0.4} mood="asleep" />
        <Shine x={-3.2} y={-4.4} rx={1.6} />
      </g>
    ) : (
      <g>
        <g className="lab-spin lab-idle">
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x="-1.1" y="-12.6" width="2.2" height="4" rx="1.1" fill={time === 'evening' ? '#FF9640' : '#FFD75E'} transform={`rotate(${i * 36})`} />
          ))}
        </g>
        <circle r="7.6" fill={paint(time === 'evening' ? 'orange' : 'yellow')} />
        <Face y={0.6} mood={time === 'evening' ? 'asleep' : 'awake'} />
        <Shine x={-3} y={-4.4} rx={1.7} />
      </g>
    )}
    {isHidden && (
      <g transform="translate(-1 2.4) scale(1.02)"><Puffs fill="url(#lab-slate)" /></g>
    )}
  </g>
);

/** 24 wide and 46 high. The hub is at 0, -14. */
export const TurbineToy = ({ isTurning, isStill, gives }: { isTurning: boolean; isStill: boolean; gives: number }) => (
  <g>
    <ellipse cx="1" cy="21.6" rx="6" ry="1.5" fill="#1B7256" opacity="0.3" />
    <path d="M-1.3 -13 H1.3 L2.8 21.4 Q0 22.8 -2.8 21.4 Z" fill={pillar('snow')} />
    <g transform="translate(0 -14)">
      <g className={isTurning ? 'lab-spin lab-blades' : 'lab-spin'}>
        {[20, 140, 260].map((turn) => (
          <g key={turn} transform={`rotate(${turn})`}>
            <path d="M-1.3 0 C-2.4 -6 -1.4 -12.4 0.3 -13.6 C1.9 -11.6 2.1 -4.8 1.3 0 Z" fill={isTurning ? paint('coral') : isStill ? paint('slate') : paint('coral')} />
            <path d="M-0.6 -3 C-1.2 -7 -0.6 -10.4 0.2 -11.8" stroke="#fff" strokeWidth="0.7" fill="none" opacity="0.7" strokeLinecap="round" />
          </g>
        ))}
      </g>
      <circle r="2.6" fill={paint('yellow')} />
      <Shine x={-0.8} y={-1} rx={0.8} />
    </g>
    <Plate y={14} count={gives} on={isTurning ? gives : 0} />
  </g>
);

/** 26 wide and 17 high. */
export const SolarToy = ({ isOn, gives }: { isOn: boolean; gives: number }) => (
  <g>
    <ellipse cx="1" cy="7.6" rx="11" ry="1.5" fill="#1B7256" opacity="0.3" />
    <path d="M-5 1 V7.4 M5 1 V7.4" stroke="#8593C4" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M-8.4 -8 H8.4 Q9.6 -8 10 -6.8 L12.6 2 Q12.8 3.4 11.4 3.4 H-11.4 Q-12.8 3.4 -12.6 2 L-10 -6.8 Q-9.6 -8 -8.4 -8 Z" fill={paint('snow')} />
    <path d="M-8.2 -6.8 H8.2 Q8.9 -6.8 9.1 -6.2 L11.4 1.4 Q11.6 2.2 10.8 2.2 H-10.8 Q-11.6 2.2 -11.4 1.4 L-9.1 -6.2 Q-8.9 -6.8 -8.2 -6.8 Z" fill={paint('ink')} />
    <path d="M-8.2 -6.8 H8.2 Q8.9 -6.8 9.1 -6.2 L11.4 1.4 Q11.6 2.2 10.8 2.2 H-10.8 Q-11.6 2.2 -11.4 1.4 L-9.1 -6.2 Q-8.9 -6.8 -8.2 -6.8 Z" fill={paint('blue')} className="lab-lit" data-on={isOn || undefined} />
    <path d="M-3 -6.8 L-4 2.2 M3 -6.8 L4 2.2 M-10.2 -2.6 H10.2" stroke="#B9CDFF" strokeWidth="0.7" opacity="0.85" />
    <path d="M-7.4 -5.6 L-4 -5.6 L-6 1 L-9.6 1 Z" fill="#fff" opacity="0.28" />
    <Plate y={7} count={gives} on={isOn ? gives : 0} />
  </g>
);

/** 34 wide and 36 high: rocks, a lake behind the wall, and three gates in it. */
export const DamToy = ({ open, most }: { open: number; most: number }) => (
  <g>
    <path d="M-18 18 C-19 2 -17 -12 -11 -16 C-8 -18 -6 -12 -5.4 18 Z" fill={paint('rock')} />
    <path d="M18 18 C19.5 0 18 -13 12 -17 C8.6 -19 6 -12 5.4 18 Z" fill={paint('rock')} />
    <Shine x={-13} y={-9} rx={2.2} turn={-60} opacity={0.4} />
    <ellipse cx="0" cy="-10.4" rx="10.4" ry="3" fill={paint('water')} />
    <path d="M-6 -11 q1.6 -1 3.2 0 M1 -10 q1.6 -1 3.2 0" stroke="#fff" strokeWidth="0.7" fill="none" strokeLinecap="round" opacity="0.8" />
    <path d="M-11.4 -9 Q0 -5.4 11.4 -9 L10 15 Q0 18.4 -10 15 Z" fill={paint('snow')} />
    <path d="M-11.8 -9.8 Q0 -6 11.8 -9.8 L11.6 -7 Q0 -3.4 -11.6 -7 Z" fill={wash('slate')} />
    {Array.from({ length: most }, (_, i) => {
      const x = (i - (most - 1) / 2) * 6.2;
      return (
        <g key={i}>
          <rect x={x - 2.1} y="-2" width="4.2" height="4.6" rx="2" fill="#56639A" />
          <g className="lab-fall" data-on={i < open || undefined}>
            <path d={`M${x - 1.6} 0.4 H${x + 1.6} L${x + 2.3} 17 H${x - 2.3} Z`} fill={wash('water')} />
            <path className="lab-idle lab-rush" d={`M${x - 0.5} 2 V16 M${x + 0.9} 3 V16`} stroke="#E2FAFF" strokeWidth="0.7" strokeDasharray="3 2.4" strokeLinecap="round" />
          </g>
        </g>
      );
    })}
    <path d="M-15 16.4 Q0 13.4 15 16.4 Q13 20.4 0 20.4 T-15 16.4 Z" fill={paint('water')} />
    <Plate y={-4.2} count={most} on={open} />
  </g>
);

export const TapToy = ({ isMore }: { isMore: boolean }) => (
  <g>
    <circle cy="0.8" r="7.4" fill="#1E2F86" />
    <circle r="7.2" fill={paint('blue')} />
    <path d="M0 -4.8 C1.8 -2.4 4 -0.6 4 1.8 A4 4 0 0 1 -4 1.8 C-4 -0.6 -1.8 -2.4 0 -4.8 Z" fill="#fff" />
    <path d={isMore ? 'M-1.9 1.4 H1.9 M0 -0.5 V3.3' : 'M-1.9 1.4 H1.9'} stroke="#2563EB" strokeWidth="1.3" strokeLinecap="round" />
    <Shine x={-3.8} y={-4.4} rx={1.5} />
  </g>
);

/** 14 wide and 18 high. */
export const TransformerToy = ({ isOn }: { isOn: boolean }) => (
  <g>
    <ellipse cx="0.8" cy="8" rx="7.6" ry="1.4" fill="#1B7256" opacity="0.3" />
    {[-3.4, 3.4].map((x) => (
      <g key={x}>
        <rect x={x - 0.7} y="-9" width="1.4" height="6" rx="0.7" fill="#8593C4" />
        <ellipse cx={x} cy="-6.8" rx="2" ry="0.9" fill={paint('orange')} />
        <ellipse cx={x} cy="-4.9" rx="2.2" ry="0.9" fill={paint('orange')} />
        <circle cx={x} cy="-9" r="1.1" fill={paint('yellow')} />
      </g>
    ))}
    <rect x="-6.6" y="-4" width="13.2" height="12" rx="3" fill={paint(isOn ? 'leaf' : 'slate')} />
    <circle cy="2" r="4.3" fill="#fff" />
    <path d="M0.8 -1.4 L-2.2 2.6 H-0.2 L-0.9 5.4 L2.2 1.4 H0.2 Z" fill={isOn ? '#FBBF24' : '#A9B7E2'} stroke={isOn ? '#F08C1A' : '#8593C4'} strokeWidth="0.4" strokeLinejoin="round" />
    <Shine x={-4.4} y={-2} rx={1.2} />
  </g>
);

/** 26 wide and 13 high, a face at the left and two pieces of electricity at the right. */
export const BatteryToy = ({ state }: { state: Battery }) => (
  <g>
    <ellipse cx="0.8" cy="6.6" rx="12" ry="1.3" fill="#1B7256" opacity="0.3" />
    <rect x="11" y="-2.6" width="3" height="5.2" rx="1.4" fill={paint('slate')} />
    <rect x="-12.4" y="-6" width="24.4" height="12" rx="4.6" fill={paint('purple')} />
    <Shine x={-8.4} y={-4} rx={2} turn={-12} />
    <circle cx="-7.2" cy="0.4" r="4" fill="#fff" opacity="0.95" />
    <Face x={-7.2} y={0.4} size={0.72} mood={state === 'empty' ? 'asleep' : 'awake'} />
    <rect x="-1.4" y="-3.6" width="11.4" height="7.4" rx="2.6" fill="#2D1F6B" />
    {[0, 1].map((i) => (
      <g key={i} className={state === 'filling' ? 'lab-idle lab-load' : undefined} style={{ animationDelay: `${i * 250}ms` }}>
        <rect x={i * 5 - 0.5} y="-2.7" width="4.6" height="5.6" rx="1.8" fill={state === 'empty' ? '#47349A' : paint('leaf')} />
        {state !== 'empty' && <SunDot x={i * 5 + 1.8} y={0.1} r={1.6} isOn />}
      </g>
    ))}
  </g>
);

const ROOFS: Vinyl[] = ['coral', 'turquoise', 'orange', 'purple'];

/** 20 wide and 19 high. The suns in the gable show what it needs. */
export const TownHouse = ({ index, isLit, needs }: { index: number; isLit: boolean; needs: number }) => (
  <g>
    <ellipse cx="0.8" cy="8.6" rx="10" ry="1.4" fill="#1B7256" opacity="0.3" />
    <rect x="4" y="-9" width="2.8" height="5" rx="1" fill={paint('soil')} />
    <rect x="-7.8" y="-3" width="15.6" height="11.6" rx="2.6" fill={paint(isLit ? 'wood' : 'stone')} />
    <path d="M-9.8 -1.6 Q-10 -3 -8.8 -3.8 L-1.4 -9 Q0 -9.8 1.4 -9 L8.8 -3.8 Q10 -3 9.8 -1.6 Z" fill={paint(ROOFS[index % ROOFS.length])} />
    {[-4.2, 4.2].map((x) => (
      <g key={x}>
        {isLit && <circle cx={x} cy="2.2" r="4" fill="#FFE98A" opacity="0.5" />}
        <rect x={x - 2.1} y="-0.1" width="4.2" height="4.6" rx="1.5" fill={isLit ? '#FFE24D' : '#56639A'} />
        <path d={`M${x} 0.2 V4.3 M${x - 2} 2.2 H${x + 2}`} stroke={isLit ? '#fff' : '#8593C4'} strokeWidth="0.55" />
      </g>
    ))}
    <rect x="-1.4" y="2.8" width="2.8" height="5.8" rx="1.4" fill={paint(ROOFS[(index + 1) % ROOFS.length])} />
    <rect x={-needs * 2.2 - 0.5} y="-7" width={needs * 4.4 + 1} height="5.2" rx="2.6" fill="#fff" />
    {Array.from({ length: needs }, (_, i) => (
      <SunDot key={i} x={(i - (needs - 1) / 2) * 4.4} y={-4.4} r={1.9} isOn={isLit} />
    ))}
  </g>
);

/** 42 wide and 33 high: what is made on the left, what is used on the right. */
export function BoardToy({ made, used, isEqual }: { made: number; used: number; isEqual: boolean }) {
  const PER_ROW = 3;
  const column = (count: number, x: number) =>
    Array.from({ length: PER_ROW * 4 }, (_, i) => <SunDot key={i} x={x + ((i % PER_ROW) - 1) * 5.4} y={11.6 - Math.floor(i / PER_ROW) * 5.3} r={2.15} isOn={i < count} />).slice(0, Math.max(count, PER_ROW * 2));
  return (
    <g>
      <rect x="-20.4" y="-15.4" width="41.6" height="32.4" rx="5.4" fill="#1E2A5A" opacity="0.18" />
      <rect x="-21" y="-16.5" width="42" height="32.6" rx="5.4" fill={paint('snow')} />
      <rect x="-19.4" y="-15" width="17.4" height="29.6" rx="4.2" fill="#FFF3D0" />
      <rect x="2" y="-15" width="17.4" height="29.6" rx="4.2" fill="#DDF3FF" />
      <g transform="translate(-10.7 -10.6)">
        <circle r="3.6" fill={paint('orange')} />
        <path d="M0.7 -2.6 L-1.8 0.6 H-0.2 L-0.7 2.6 L1.8 -0.6 H0.2 Z" fill="#fff" />
      </g>
      <g transform="translate(10.7 -10.6)">
        <circle r="3.6" fill={paint('blue')} />
        <path d="M-2.2 0 L0 -2.1 L2.2 0 H1.5 V1.9 H-1.5 V0 Z" fill="#fff" stroke="#fff" strokeWidth="0.4" strokeLinejoin="round" />
      </g>
      {column(made, -10.7)}
      {column(used, 10.7)}
      <g transform="translate(0 -10.6)">
        <g className="lab-turn" style={{ transformOrigin: '0px 0px', transform: made === used ? 'none' : `rotate(${made > used ? -24 : 24}deg)` }}>
          <circle r="4.4" fill={paint(isEqual ? 'leaf' : 'slate')} />
          <path d="M-1.9 -1.2 H1.9 M-1.9 1.2 H1.9" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}
