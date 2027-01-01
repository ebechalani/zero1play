import { memo, type CSSProperties } from 'react';
import { UNKNOWN, usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Spot } from './layout.ts';
import { COLOURS, VARIANTS } from './shapes.tsx';
import { equationOf, type Equation, type Stone } from './stones.ts';

/** Written from left to right in every language. */
export function Label({ equation, className, isStacked }: { equation: Equation; className?: string; isStacked?: boolean }) {
  const { t, n } = useLocale();
  return (
    <b className={className ?? 'nh-label'} data-stacked={isStacked || undefined} dir="ltr">
      {equation.map((part, i) => (typeof part === 'number' ? <span key={i}>{n(part)}</span> : <i key={i}>{part === '?' ? t(UNKNOWN) : part}</i>))}
    </b>
  );
}

export const at = ({ x, y }: Spot, more?: Record<string, string | number>) => ({ '--x': x, '--y': y, ...more }) as CSSProperties;

interface StoneButtonProps {
  id: number;
  stone: Stone;
  x: number;
  y: number;
  /** The how manieth flower this is, or null. */
  flower: number | null;
  /** The friend stands here and holds up what is written on it. */
  isHeld: boolean;
  /** It was watered and does not fit. */
  isTried: boolean;
  /** `glow`: the light bulb points here. `invite`: begin here. */
  call?: 'glow' | 'invite';
  isStacked: boolean;
  /** Counts how often it shook its head. */
  shakes: number;
  isFocus: boolean;
  label: string;
  onPress(stone: number): void;
}

export const StoneButton = memo(function StoneButton({ id, stone, x, y, flower, isHeld, isTried, call, isStacked, shakes, isFocus, label, onPress }: StoneButtonProps) {
  const press = usePress<HTMLButtonElement>(() => onPress(id));
  const isFlower = flower !== null;
  return (
    <button
      type="button"
      className="nh-place"
      data-stone={id}
      data-flower={isFlower || undefined}
      data-held={isHeld || undefined}
      data-tried={isTried || undefined}
      data-call={call}
      tabIndex={isFocus ? 0 : -1}
      aria-label={label}
      style={at({ x, y }, isFlower ? { '--nth': flower } : undefined)}
      {...press}
    >
      {call && <i className="nh-glow" />}
      <span key={shakes} className="nh-body" data-shakes={shakes > 0 || undefined}>
        {isFlower ? (
          <>
            <svg className="nh-petals" aria-hidden="true"><use href={`#nh-flower-${flower % COLOURS}`} /></svg>
            <svg className="nh-middle" aria-hidden="true"><use href="#nh-middle" /></svg>
          </>
        ) : (
          <svg className="nh-stone" aria-hidden="true"><use href={`#nh-stone-${(id * 5 + (id >> 2)) % VARIANTS}`} /></svg>
        )}
        <Label equation={equationOf(stone)} isStacked={isStacked && stone.sign !== undefined} />
      </span>
    </button>
  );
});
