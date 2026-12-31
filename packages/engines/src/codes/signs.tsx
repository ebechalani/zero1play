// The signs as things that can be touched: raised dots on warm card, and pearls and bars on a strip of paper.
import type { CSSProperties } from 'react';
import { cx } from '@zero1/ui';

/** Dots 1 to 3 stand in the left column, 4 to 6 in the right one. In the order of the rows. */
export const PLACES = ['1', '4', '2', '5', '3', '6'] as const;

/** A braille cell. Flat places can be seen too, so that nobody has to guess where the dots are. */
export const Cell = ({ dots, className }: { dots: string; className?: string }) => (
  <span className={cx('codes-cell', className)} dir="ltr" aria-hidden>
    {PLACES.map((place) => (
      <i key={place} data-dot={place} data-raised={dots.includes(place) || undefined} />
    ))}
  </span>
);

export interface BeatsProps {
  sign: string;
  /** How many of them are there already. The others are only a shadow. */
  done?: number;
  /** The one that is heard, or whose turn it is. */
  at?: number;
  className?: string;
}

/** Shorts and longs: a Zero and a One, lying on their side. */
export const Beats = ({ sign, done = Infinity, at, className }: BeatsProps) => (
  <span className={cx('codes-beats', className)} dir="ltr" aria-hidden style={{ '--length': lengthOf(sign) } as CSSProperties}>
    {[...sign].map((beat, i) => (
      <i key={i} data-beat={beat === '-' ? 'long' : 'short'} data-ghost={i >= done || undefined} data-at={i === at || undefined} />
    ))}
  </span>
);

/** Length of a sign in dots: a long one takes the room of three, and there is a gap between two. */
const lengthOf = (sign: string) => Math.max(1, [...sign].reduce((sum, beat) => sum + (beat === '-' ? 2.6 : 1) + 0.5, -0.5));

/** A letter in either writing. */
export const Sign = ({ code, sign }: { code: 'braille' | 'morse'; sign: string }) => (code === 'braille' ? <Cell dots={sign} /> : <Beats sign={sign} />);
