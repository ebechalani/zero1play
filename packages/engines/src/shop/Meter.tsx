// The sum so far, as beads or as a bar. Like a number line it runs from left to right in every language.
import type { CSSProperties } from 'react';
import { UNKNOWN } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import './meter.css';
import type { MoneyWords } from './words.ts';

/** More beads than this are a bar. */
const MOST_BEADS = 12;

export interface MeterProps {
  /** Where it begins: nothing, or the price when somebody counts on to what was paid. */
  from: number;
  now: number;
  goal: number;
  /** The worth of one bead. Null for a bar: half a euro has no bead of its own. */
  step: number | null;
  /** The sum is a secret until the bell rings. */
  isSecret?: boolean;
  words: Pick<MoneyWords, 'write'>;
}

export function Meter({ from, now, goal, step, isSecret = false, words }: MeterProps) {
  const { t, dir } = useLocale();
  const beads = step ? goal / step : Infinity;
  const share = Math.min(1, now / goal);
  return (
    <div className="shop-meter" dir="ltr" data-secret={isSecret || undefined} data-full={(!isSecret && now === goal) || undefined} data-over={(!isSecret && now > goal) || undefined} aria-hidden>
      <span key={isSecret ? 'secret' : now} className="shop-plate" dir={dir}>{isSecret ? t(UNKNOWN) : words.write(now)}</span>
      {step && beads <= MOST_BEADS && !isSecret ? (
        <span className="shop-beads" style={{ '--beads': beads } as CSSProperties}>
          {Array.from({ length: beads }, (_, i) => {
            const at = (i + 1) * step;
            return <i key={i} data-on={at <= from ? 'price' : at <= now ? 'laid' : undefined}><u /></i>;
          })}
        </span>
      ) : (
        <span className="shop-bar"><i style={{ transform: `scaleX(${isSecret ? 0 : share})` }} />{from > 0 && !isSecret && <i data-price style={{ transform: `scaleX(${from / goal})` }} />}</span>
      )}
      <span className="shop-plate" data-goal dir={dir}>{words.write(goal)}</span>
    </div>
  );
}
