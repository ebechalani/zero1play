import type { CSSProperties } from 'react';
import { draw, Drawing, Icon, stretched, type RampName } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { cx } from '../lib/cx.ts';
import { K } from '../strings.ts';

const zero = (state: string, paint: RampName) => stretched(draw(`ui-zero-${state}`, (a) => a.ring(256, 256, 216, 252, 104, paint)));
const ZEROS = { next: zero('next', 'metal'), now: zero('now', 'yellow'), done: zero('done', 'leaf') };

export interface RingProgressProps {
  /** Number of rounds. */
  count: number;
  /** Rounds that are done. The next one is highlighted. A fraction fills the current Zero part of the way. */
  value: number;
  className?: string;
}

/** One Zero per round. They fill up as the child plays. Set `--ring` for another size. */
export function RingProgress({ count, value, className }: RingProgressProps) {
  const { t, n } = useLocale();
  const done = Math.floor(value);
  const text = done >= count ? t(K.roundsDone) : t(K.round, { n: n(done + 1), count: n(count) });
  return (
    <div
      role="progressbar"
      aria-label={text}
      aria-valuemin={0}
      aria-valuemax={count}
      aria-valuenow={done}
      aria-valuetext={text}
      className={cx('z1-rings', className)}
    >
      {Array.from({ length: count }, (_, i) => {
        const state = i < done ? 'done' : i === done ? 'now' : 'next';
        return (
          <span key={i} className="z1-ring" data-state={state}>
            <span className="z1-ring-hole">
              <span className="z1-ring-fill" style={{ '--fill': Math.min(1, Math.max(0, value - i)) } as CSSProperties} />
            </span>
            <Drawing svg={ZEROS[state]} />
            <Icon name="check" className="z1-ring-check" />
          </span>
        );
      })}
    </div>
  );
}
