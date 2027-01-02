// The string of flags across the sky. What was collected flies to its flag.
import type { CSSProperties } from 'react';
import { UNKNOWN } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { SkyPlan, Spot } from './layout.ts';
import type { FlightRound, Sign } from './logic.ts';
import { S } from './strings.ts';

const COLOURS = ['coral', 'yellow', 'turquoise', 'purple', 'leaf', 'orange'];

export interface FlagsProps {
  round: FlightRound;
  sky: SkyPlan;
  /** So many signs hang there. */
  next: number;
  /** The next sign shows through on its empty flag. */
  showsNext: boolean;
  /** Where the last one was collected. */
  from: Spot | null;
  write(sign: Sign): string;
}

export function Flags({ round: { signs, rule }, sky, next, showsNext, from, write }: FlagsProps) {
  const { t, n, listOf } = useLocale();
  const { flag, badge } = sky;
  const place = ({ x, y }: Spot, { width, height }: { width: number; height: number }) => ({ left: x - width / 2, top: y, width, height });
  return (
    <div className="fl-string" style={{ '--flag': `${Math.min(flag.width, flag.height)}px` } as CSSProperties} role="img" aria-label={t(S.string, { signs: listOf(signs.slice(0, next).map(write)) || t(UNKNOWN) })}>
      <svg className="fl-rope" width={sky.width} height={sky.height} aria-hidden="true">
        {sky.ropes.map(({ from, low, to }) => {
          const way = `M${from.x} ${from.y}Q${low.x} ${low.y} ${to.x} ${to.y}`;
          return (
            <g key={from.y} fill="none" strokeLinecap="round">
              <path d={way} stroke="#b97a41" strokeWidth="7" />
              <path d={way} stroke="#ffd99a" strokeWidth="3" transform="translate(0 -1)" />
            </g>
          );
        })}
      </svg>
      {rule !== null && (
        <span className="fl-rule" dir="ltr" style={{ ...place(badge, badge), '--digits': String(Math.abs(rule)).length + 1, '--flag': `${badge.width}px` } as CSSProperties}>
          {rule < 0 ? '−' : '+'}
          {n(Math.abs(rule))}
        </span>
      )}
      {signs.map((sign, i) => {
        const text = write(sign);
        const isHere = i < next;
        const isLast = i === next - 1 && from !== null;
        const spot = sky.flags[i];
        const flight = isLast ? { '--from-x': `${from.x - spot.x}px`, '--from-y': `${from.y - spot.y - flag.height / 2}px` } : null;
        const style: Record<string, string | number> = { ...place(spot, flag), '--digits': [...text].length, '--turn': i % 2 ? -1 : 1, ...flight };
        return (
          <span
            key={i}
            className="fl-flag"
            data-state={isHere ? 'full' : i === next ? 'next' : 'empty'}
            data-colour={COLOURS[i % COLOURS.length]}
            style={style as CSSProperties}
          >
            {isHere && <b key="sign" data-new={isLast || undefined}>{text}</b>}
            {i === next && <b className="fl-asked" data-shown={showsNext || undefined}>{showsNext ? text : t(UNKNOWN)}</b>}
          </span>
        );
      })}
    </div>
  );
}
