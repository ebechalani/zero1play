import { useId, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import { useLocale } from '@zero1/i18n';
import type { ClockLevel } from './logic.ts';
import { S } from './strings.ts';
import { DIAL, dialHour, HOUR, hourAngle, minuteAngle, minuteOf, REACH, type Hand } from './times.ts';

/** The drawing: the middle of the dial is 0 0, and its radius is 100. */
export const VIEW = { x: -133, y: -143, width: 266, height: 280 };
const RING = 109;

const at = (degrees: number, radius: number): [x: number, y: number] => [Math.sin((degrees * Math.PI) / 180) * radius, -Math.cos((degrees * Math.PI) / 180) * radius];
const round = (value: number) => Math.round(value * 100) / 100;
/** A piece of a ring, clockwise. */
function arc(from: number, to: number, radius: number): string {
  const [[x1, y1], [x2, y2]] = [at(from, radius), at(to, radius)];
  return `M${round(x1)} ${round(y1)}A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${round(x2)} ${round(y2)}`;
}
const slice = (from: number, to: number, radius: number) => `${arc(from, to, radius)}L0 0Z`;

export interface ClockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  ref?: Ref<HTMLDivElement>;
  time: number;
  numbers: ClockLevel['numbers'];
  /** The minutes on the outer ring. */
  hasRing?: boolean;
  /** Shows what each hand points at. */
  isExplained?: boolean;
  /** Time that goes by, painted on the ring. */
  span?: { from: number; minutes: number };
  /** Where the hands belong. */
  ghost?: number;
  /** These hands ask to be turned. */
  calling?: readonly Hand[];
  isHappy?: boolean;
  /** Lies at the lower right, a drawing of 100 x 100. */
  corner?: ReactNode;
}

/** A big alarm clock. The hands are turned with two CSS variables, so that a finger moves them without React. */
export function Clock({ time, numbers, hasRing, isExplained, span, ghost, calling = [], isHappy, corner, className = '', style, ...rest }: ClockProps) {
  const { t, n } = useLocale();
  const id = useId();
  const hour = dialHour(time);
  const minute = minuteOf(time);
  const fill = (name: string) => `url(#${id}${name})`;
  const showsNumber = (value: number) => numbers === 'all' || (numbers === 'quarters' && value % 3 === 0);
  return (
    <div
      role="img"
      aria-label={t(S.clock, { hour: n(hour), minute: n(minute) })}
      className={`ck-clock ${className}`}
      data-happy={isHappy || undefined}
      style={{ '--hour': `${hourAngle(time)}deg`, '--minute': `${minuteAngle(time)}deg`, ...style } as CSSProperties}
      {...rest}
    >
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} aria-hidden>
        <defs>
          <linearGradient id={`${id}case`} x1=".15" y1=".05" x2=".85" y2=".95"><stop offset="0" stopColor="#FFF0B8" /><stop offset=".3" stopColor="#FFD248" /><stop offset=".68" stopColor="#FBB41F" /><stop offset="1" stopColor="#EE8A14" /></linearGradient>
          <radialGradient id={`${id}bell`} cx=".34" cy=".26" r=".85"><stop offset="0" stopColor="#FFC2B8" /><stop offset=".45" stopColor="#FF6B6B" /><stop offset="1" stopColor="#B52A55" /></radialGradient>
          <radialGradient id={`${id}dial`} cx=".38" cy=".3" r=".85"><stop offset="0" stopColor="#FFF" /><stop offset=".62" stopColor="#FFFDF6" /><stop offset="1" stopColor="#E9E6F7" /></radialGradient>
        </defs>
        {/* Feet, bells and the hammer between them. */}
        <g stroke="#C9620F" strokeWidth="17" strokeLinecap="round"><path d="M-62 98-76 126M62 98 76 126" /></g>
        <g stroke="#F9A81E" strokeWidth="13" strokeLinecap="round"><path d="M-63 98-76 123M61 98 74 123" /></g>
        <g className="ck-bells">
          <path d="M-22-120C-22-146 22-146 22-120" fill="none" stroke="#8593C4" strokeWidth="8" strokeLinecap="round" /><path d="M-22-122C-22-146 20-146 21-124" fill="none" stroke="#E3EAFB" strokeWidth="4" strokeLinecap="round" />
          {[-1, 1].map((side) => (
            <g key={side} transform={`translate(${side * 70} -106) rotate(${side * 36})`}>
              <rect x="-5" y="6" width="10" height="22" rx="4" fill="#8593C4" />
              <path d="M-31 10C-31-34 31-34 31 10Q0 19-31 10Z" fill={fill('bell')} />
              <path d="M-31 10Q0 19 31 10 30 3 30 1 0 11-30 1-30 5-31 10Z" fill="#8E1F45" opacity=".45" />
            </g>
          ))}
          <ellipse cx="-84" cy="-117" rx="10" ry="5" fill="#FFF" opacity=".75" transform="rotate(-54 -84 -117)" /><ellipse cx="58" cy="-122" rx="9" ry="4.5" fill="#FFF" opacity=".6" transform="rotate(12 58 -122)" />
        </g>
        {/* The case. */}
        <circle cy="3.5" r="124" fill="#C9620F" /><circle r="123" fill={fill('case')} />
        <path d={arc(100, 170, 118)} fill="none" stroke="#C9620F" strokeWidth="6" strokeLinecap="round" opacity=".28" />
        <path d={arc(296, 334, 116)} fill="none" stroke="#FFF" strokeWidth="6.5" strokeLinecap="round" opacity=".8" />
        <circle r="97" fill="#C9620F" opacity=".5" /><circle cy="1.5" r="95" fill={fill('dial')} />
        <path d="M-94-8A94 94 0 0 1 92-22 94 88 0 0 0-94-8Z" fill="#8F86C9" opacity=".22" />
        {isExplained && (
          <>
            <path d={slice((hour % 12) * 30, (hour % 12) * 30 + 30, 92)} fill="#FF6B6B" opacity=".2" />
            {minute > 0 && <path d={arc(0, minuteAngle(minute), RING)} fill="none" stroke="#7DA9FF" strokeWidth="25" />}
          </>
        )}
        {span && <Span {...span} />}
        {/* The dial. */}
        {Array.from({ length: HOUR }, (_, mark) => {
          const isBig = mark % 5 === 0;
          const [[x1, y1], [x2, y2]] = [at(mark * 6, isBig ? 83 : 87), at(mark * 6, 91)];
          return <path key={mark} d={`M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`} stroke={isBig ? '#1E2A5A' : '#8593C4'} strokeWidth={isBig ? 3.6 : 1.6} strokeLinecap="round" />;
        })}
        <Face />
        {(hasRing || isExplained) &&
          Array.from({ length: 12 }, (_, i) => i * 5).map((value) => {
            const [x, y] = at(value * 6, RING);
            const isLit = isExplained && value === minute;
            return (
              <g key={value} className="ck-minute" transform={`translate(${round(x)} ${round(y)})`}>
                <circle cy="1.2" r="11.8" fill="#A85410" opacity=".55" /><circle r="11.6" fill={isLit ? '#1B46B8' : '#FFF'} />
                <text y="4.7" textAnchor="middle" fontSize="13" fill={isLit ? '#FFF' : '#1B46B8'}>{n(value)}</text>
              </g>
            );
          })}
        {corner && <svg className="ck-corner" x="62" y="62" width="70" height="70" viewBox="0 0 100 104">{corner}</svg>}
      </svg>
      {/* A layer of its own: only this small part is drawn again while the hands move. */}
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} className="ck-hands" aria-hidden>
        <defs>
          <linearGradient id={`${id}hour`}><stop offset="0" stopColor="#FF9C94" /><stop offset=".45" stopColor="#F4525C" /><stop offset="1" stopColor="#C2304F" /></linearGradient>
          <linearGradient id={`${id}minute`}><stop offset="0" stopColor="#7FA8FF" /><stop offset=".45" stopColor="#2563EB" /><stop offset="1" stopColor="#1B46B8" /></linearGradient>
        </defs>
        {ghost !== undefined && (
          <g className="ck-ghost">
            <g transform={`rotate(${hourAngle(ghost)})`}><path d={HANDS.hour} fill="#FFF" stroke="#F4525C" strokeWidth="3" strokeDasharray="6 4" /></g>
            <g transform={`rotate(${minuteAngle(ghost)})`}><path d={HANDS.minute} fill="#FFF" stroke="#2563EB" strokeWidth="3" strokeDasharray="6 4" /></g>
          </g>
        )}
        <g transform="translate(2.5 4)" fill="#1E2A5A" opacity=".2">
          <path className="ck-hand-hour" d={HANDS.hour} /><path className="ck-hand-minute" d={HANDS.minute} />
        </g>
        {(['hour', 'minute'] as const).map((hand) => (
          <g key={hand} className={`ck-hand-${hand}`}>
            <g className="ck-hand" data-calling={calling.includes(hand) || undefined}>
              {calling.includes(hand) && <path d={HANDS[hand]} fill="none" stroke="#FFD84F" strokeWidth="9" strokeLinejoin="round" />}
              <path d={HANDS[hand]} fill={fill(hand)} />
              <path d={hand === 'hour' ? 'M-3-17V-34' : 'M-1.4-16V-42'} stroke="#FFF" strokeWidth={hand === 'hour' ? 2.6 : 1.8} strokeLinecap="round" opacity=".65" />
            </g>
          </g>
        ))}
        <circle cx="1" cy="2" r="10" fill="#C9620F" /><circle r="9.5" fill="#FFC83A" /><ellipse cx="-3" cy="-3.5" rx="3" ry="2" fill="#FFF" opacity=".9" transform="rotate(-30 -3 -3.5)" />
      </svg>
      {/* The numbers lie above the long hand, so that the one it points at can always be read. */}
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} aria-hidden>
        {Array.from({ length: 12 }, (_, i) => i + 1).map((value) => {
          const [x, y] = at(value * 30, 68);
          const isLit = isExplained && value === hour;
          return (
            showsNumber(value) && (
              <g key={value} transform={`translate(${round(x)} ${round(y)})`}>
                {isLit && <circle r="14" fill="#FF6B6B" />}
                <text y="7.6" textAnchor="middle" fontSize="21.5" fill={isLit ? '#FFF' : '#1E2A5A'} stroke={isLit ? 'none' : '#FFFDF6'} strokeWidth="5" strokeLinejoin="round" paintOrder="stroke">{n(value)}</text>
              </g>
            )
          );
        })}
      </svg>
    </div>
  );
}

/** The short one is thick and ends in an arrow, the long one is slim: nobody needs to tell colours apart. */
const HANDS: Record<Hand, string> = {
  hour: `M-6.5 8V-${REACH.hour - 17}H-10.5Q-13-${REACH.hour - 17}-11.5-${REACH.hour - 14}L-2.5-${REACH.hour + 1}Q0-${REACH.hour + 4} 2.5-${REACH.hour + 1}L11.5-${REACH.hour - 14}Q13-${REACH.hour - 17} 10.5-${REACH.hour - 17}H6.5V8Q0 14-6.5 8Z`,
  minute: `M-4.5 14L-3.8-46L-2-54V-${REACH.minute - 1}Q0-${REACH.minute + 3} 2-${REACH.minute - 1}V-54L3.8-46L4.5 14Q0 20-4.5 14Z`,
};

/** It looks out from below the hands, and laughs when the time is right. */
const Face = () => (
  <g className="ck-face">
    <g className="ck-eyes" fill="#1E2A5A"><ellipse cx="-20" cy="25" rx="5" ry="6.3" /><ellipse cx="20" cy="25" rx="5" ry="6.3" /><g fill="#FFF"><circle cx="-21.8" cy="22.6" r="1.8" /><circle cx="18.2" cy="22.6" r="1.8" /></g></g>
    <path className="ck-smiling" d="M-26 27q6-9 12 0M14 27q6-9 12 0" fill="none" stroke="#1E2A5A" strokeWidth="3.4" strokeLinecap="round" />
    <circle cx="-32" cy="35" r="5.5" fill="#FF6B6B" opacity=".32" /><circle cx="32" cy="35" r="5.5" fill="#FF6B6B" opacity=".32" />
    <path d="M-8 35q8 8 16 0" fill="none" stroke="#1E2A5A" strokeWidth="3.2" strokeLinecap="round" />
  </g>
);

/** The time that goes by. More than an hour goes round the ring again, in a stronger colour. */
function Span({ from, minutes }: { from: number; minutes: number }) {
  const start = minuteAngle(from % DIAL);
  const rest = minutes % HOUR;
  return (
    <g fill="none" strokeWidth="25">
      {minutes >= HOUR && <circle r={RING} stroke={minutes >= 2 * HOUR ? '#7443E4' : '#B79BFF'} />}
      {rest > 0 && <path d={arc(start, start + rest * 6, RING)} stroke={minutes > HOUR ? '#7443E4' : '#A584FA'} />}
    </g>
  );
}
