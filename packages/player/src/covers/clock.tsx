import type { ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const Paints = () => (
  <defs>
    <linearGradient id="clc-case" x1=".15" y1=".05" x2=".85" y2=".95">
      <stop offset="0" stopColor="#FFF0B8" />
      <stop offset=".3" stopColor="#FFD248" />
      <stop offset=".7" stopColor="#FBB41F" />
      <stop offset="1" stopColor="#EE8A14" />
    </linearGradient>
    {(
      [
        ['bell', '#FFC2B8', '#FF6B6B', '#B52A55'],
        ['dial', '#FFFFFF', '#FFFDF6', '#E9E6F7'],
        ['purple', '#C9ADFF', '#8453EE', '#5B2BC4'],
        ['blue', '#A9C6FF', '#2F6AF0', '#1B46B8'],
        ['day', '#CFF0FF', '#7CC8FF', '#4AA6F5'],
        ['night', '#5C63CE', '#36419A', '#1F2A6E'],
      ] as const
    ).map(([id, light, base, deep]) => (
      <radialGradient key={id} id={`clc-${id}`} cx=".34" cy=".24" r=".9">
        <stop offset="0" stopColor={light} />
        <stop offset=".5" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
    ))}
  </defs>
);

const at = (degrees: number, radius: number) => `${(Math.sin((degrees * Math.PI) / 180) * radius).toFixed(2)} ${(-Math.cos((degrees * Math.PI) / 180) * radius).toFixed(2)}`;

interface ClockProps {
  x: number;
  y: number;
  hour: number;
  minute: number;
  /** Lies on the case, below the hands. */
  children?: ReactNode;
}

/** The alarm clock of the game, with the four numbers that can be read on a small cover. */
function Clock({ x, y, hour, minute, children }: ClockProps) {
  const { n } = useLocale();
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-15 24-19 31M15 24 19 31" stroke="#E07F12" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M-5.5-29C-5.5-35.5 5.5-35.5 5.5-29" fill="none" stroke="#8593C4" strokeWidth="2.4" strokeLinecap="round" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 17} -25.5) rotate(${side * 36})`}>
          <path d="M-7.5 2.5C-7.5-8.5 7.5-8.5 7.5 2.5Q0 4.5-7.5 2.5Z" fill="url(#clc-bell)" />
        </g>
      ))}
      <circle cy="1.5" r="30" fill="#C9620F" />
      <circle r="30" fill="url(#clc-case)" />
      <path d={`M${at(296, 28)}A28 28 0 0 1 ${at(336, 28)}`} fill="none" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
      {children}
      <circle r="23.6" fill="#C9620F" opacity=".5" />
      <circle cy=".4" r="23" fill="url(#clc-dial)" />
      {Array.from({ length: 12 }, (_, i) => i % 3 !== 0 && <circle key={i} cy="-19.5" r="1.1" fill="#8593C4" transform={`rotate(${i * 30})`} />)}
      <g fill="#1E2A5A">
        <ellipse cx="-4.8" cy="6" rx="1.3" ry="1.7" />
        <ellipse cx="4.8" cy="6" rx="1.3" ry="1.7" />
        <path d="M-2.2 8.3q2.2 2.2 4.4 0" fill="none" stroke="#1E2A5A" strokeWidth="1" strokeLinecap="round" />
      </g>
      <path d="M-1.7 2V-8.5H-3.4L0-14 3.4-8.5H1.7V2Z" fill="#F4525C" stroke="#F4525C" strokeWidth=".8" strokeLinejoin="round" transform={`rotate(${hour * 30 + minute / 2})`} />
      <path d="M0 3.5V-19" stroke="#2563EB" strokeWidth="1.9" strokeLinecap="round" transform={`rotate(${minute * 6})`} />
      <g fontFamily="var(--font-display)" fontWeight="600" fontSize="8" textAnchor="middle" fill="#1E2A5A" stroke="#FFFDF6" strokeWidth="1.6" strokeLinejoin="round" paintOrder="stroke">
        <text y="-14.5">{n(12)}</text>
        <text x="17.5" y="3">{n(3)}</text>
        <text y="20.5">{n(6)}</text>
        <text x="-17.5" y="3">{n(9)}</text>
      </g>
      <circle r="2.5" fill="#FFC83A" stroke="#C9620F" strokeWidth=".5" />
    </g>
  );
}

/** A digital time. The colours are those of the hands. */
function Time({ x, y, hour, minute, isLit }: { x: number; y: number; hour: number; minute: number; isLit?: boolean }) {
  const { n } = useLocale();
  const digits = String(minute).padStart(2, '0');
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-17.5" y="-7.5" width="35" height="17.5" rx="6" fill={isLit ? '#1B7256' : '#A9B9EA'} />
      <rect x="-17.5" y="-9" width="35" height="17.5" rx="6" fill={isLit ? '#DDF8E4' : '#FFF'} />
      <text y="4" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize="12" direction="ltr">
        <tspan fill="#D0344E">{n(hour)}</tspan>
        <tspan fill="#1E2A5A">:</tspan>
        <tspan fill="#1B46B8">{n(Number(digits[0])) + n(Number(digits[1]))}</tspan>
      </text>
    </g>
  );
}

const ReadScene = () => (
  <>
    <Clock x={42} y={43} hour={3} minute={0} />
    <Time x={95} y={17} hour={6} minute={0} />
    <Time x={95} y={37} hour={3} minute={0} isLit />
    <Time x={95} y={57} hour={3} minute={30} />
  </>
);

/** An arrow follows the hand that is being turned. */
const TurnScene = () => (
  <>
    <Clock x={39} y={44} hour={9} minute={0} />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" transform="translate(39 44)">
      {([['#5224B4', 6.4], ['#FFF', 3.6]] as const).map(([color, width]) => (
        <path key={color} d={`M${at(24, 34.5)}A34.5 34.5 0 0 1 ${at(76, 34.5)}M${at(66, 28.5)}L${at(77, 34.5)}L${at(66, 40)}`} stroke={color} strokeWidth={width} />
      ))}
    </g>
    <Time x={98} y={30} hour={9} minute={30} />
    {(['bell', 'blue'] as const).map((paint, i) => (
      <g key={paint} transform={`translate(${87 + i * 18.5} 54)`}>
        <circle cy="1.8" r="8" fill={i === 0 ? '#A92B55' : '#1E2F86'} />
        <circle r="8" fill={`url(#clc-${paint})`} />
        <path d={i === 0 ? 'M-3.5 0H3.5' : 'M-3.5 0H3.5M0-3.5V3.5'} stroke="#FFF" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    ))}
  </>
);

/** Half an hour goes by on the ring, and the sun goes down. */
const LaterScene = () => (
  <>
    <Clock x={41} y={43} hour={5} minute={0}>
      <path d={`M${at(0, 26.8)}A26.8 26.8 0 0 1 ${at(180, 26.8)}`} fill="none" stroke="#8453EE" strokeWidth="6.2" />
    </Clock>
    <g transform="translate(91 18)">
      <circle cy="1.5" r="14" fill="#1E2A5A" opacity=".25" />
      <circle r="14" fill="#FFF" />
      <circle r="12.3" fill="url(#clc-day)" />
      <circle cx="-2" cy="-1.5" r="5.5" fill="#FFD84F" />
      <path d="M-11.8 3.5C-6 0 2 1 11.9 3A12.3 12.3 0 0 1-11.8 3.5Z" fill="#7ACF63" />
    </g>
    <g transform="translate(91 56)">
      <circle cy="1.5" r="14" fill="#1E2A5A" opacity=".25" />
      <circle r="14" fill="#FFF" />
      <circle r="12.3" fill="url(#clc-night)" />
      <path d="M2.5-9A6 6 0 1 0 6.5 1 5 5 0 0 1 2.5-9Z" fill="#FFE9A0" />
      <circle cx="-7" cy="-4" r=".9" fill="#FFF3B8" />
      <circle cx="-5" cy="-8" r=".7" fill="#FFF3B8" />
      <path d="M-11.8 3.5C-6 1 2 5 11.9 3A12.3 12.3 0 0 1-11.8 3.5Z" fill="#3E63B5" />
    </g>
    <path d="M87 35h8l-4 4.6Z" fill="#8453EE" stroke="#FFF" strokeWidth="5" strokeLinejoin="round" />
    <path d="M87 35h8l-4 4.6Z" fill="#8453EE" stroke="#8453EE" strokeWidth="2.2" strokeLinejoin="round" />
  </>
);

/** A round window looks at the clock. Where time flies, the sun and the moon belong to it. */
const LOOKS: Record<string, { x: number; y: number; width: number }> = { set: { x: 43, y: 42, width: 70 }, later: { x: 57, y: 41, width: 92 } };

const Cover = ({ config: { mode } }: CoverProps) => (
  <Look {...(LOOKS[mode] ?? { x: 43, y: 41, width: 66 })}>
    <Scene>
      <Paints />
      {mode === 'set' ? <TurnScene /> : mode === 'later' ? <LaterScene /> : <ReadScene />}
    </Scene>
  </Look>
);

export const cover: EngineCover = { icon: 'clock', Cover };
