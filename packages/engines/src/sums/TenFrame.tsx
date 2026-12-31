import type { CSSProperties } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { S } from './strings.ts';

export interface TenFrameProps {
  /** Balls of the first colour, and then those of the second one. */
  first: number;
  second: number;
  /** Numbers in the places: from the first to the last of them, counted from one, or on from what was there before. */
  counted?: { from: number; to: number; after?: number };
  /** Balls of the second colour fall in one after the other. */
  falls?: boolean;
  isFull?: boolean;
  onTouch?(place: number): void;
}

/** A box with ten places, five and five, as for eggs. Nobody has to count to see how many are missing. */
export function TenFrame({ first, second, counted, falls = false, isFull = false, onTouch }: TenFrameProps) {
  const { t, n } = useLocale();
  return (
    <span className="sm-frame" data-full={isFull || undefined} role="group" aria-label={t(S.frame, { n: n(first + second) })} dir="ltr">
      {Array.from({ length: 10 }, (_, i) => (
        <Place
          key={i}
          ball={i < first ? 'one' : i < first + second ? 'two' : null}
          delay={falls && i >= first ? i - first : 0}
          number={counted && i >= counted.from && i < counted.to ? (counted.after ?? 0) + i - counted.from + 1 : null}
          onTouch={onTouch && (() => onTouch(i))}
        />
      ))}
      {isFull && <b className="sm-frame-ten">{n(10)}</b>}
    </span>
  );
}

function Place({ ball, delay, number, onTouch }: { ball: 'one' | 'two' | null; delay: number; number: number | null; onTouch?: () => void }) {
  const { n } = useLocale();
  const press = usePress<HTMLButtonElement>(() => onTouch?.());
  const inside = (
    <>
      {ball && <i key={ball} data-ball={ball} style={{ '--delay': delay } as CSSProperties} />}
      {number !== null && <b key={number} data-on-ball={ball !== null || undefined}>{n(number)}</b>}
    </>
  );
  // Counting along is a treat for fingers. Whoever listens hears how many there are from the box itself.
  if (!onTouch) return <span className="sm-place">{inside}</span>;
  return <button type="button" className="sm-place" tabIndex={-1} aria-hidden {...press}>{inside}</button>;
}

/** Tens that are full already, closed and on a pile. */
export function FullTens({ count }: { count: number }) {
  const { n } = useLocale();
  if (count === 0) return null;
  return (
    <span className="sm-tens" aria-hidden>
      {Array.from({ length: count }, (_, i) => <i key={i}>{n(10)}</i>)}
    </span>
  );
}
