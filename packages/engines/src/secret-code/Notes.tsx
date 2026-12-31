import type { CSSProperties } from 'react';
import { useLocale } from '@zero1/i18n';
import { countOf } from './lock.ts';
import { MarkSign, Peg } from './pegs.tsx';
import { MOST_NOTES, noteFor, notesPlan, type LockRoom } from './room.ts';
import { S } from './strings.ts';
import type { LockGame } from './useLock.ts';

/** Room for the edge of the pad. */
const EDGE = 12;

/** Everything that was tried, with the answer of the lock. */
export function Notes({ game: { tries, describe, refusal }, room, places, isCount }: { game: LockGame; room: LockRoom; places: number; isCount: boolean }) {
  const { t, n } = useLocale();
  const { cols, rows, mini } = notesPlan({ width: room.notes.width - EDGE * 2, height: room.notes.height - EDGE * 2 }, tries.length, places, isCount);
  const { width, height } = noteFor(places, isCount);
  const first = Math.max(0, tries.length - MOST_NOTES);
  return (
    <div className="sc-notes" style={{ width: room.notes.width, height: room.notes.height, padding: EDGE, '--m': `${mini}px` } as CSSProperties}>
      <ol role="list" aria-label={t(S.notes)} style={{ gridTemplateColumns: `repeat(${cols}, ${width * mini}px)`, gridTemplateRows: `repeat(${rows}, ${height * mini}px)` }}>
        {tries.slice(first).map((attempt, i) => {
          const { row, marks } = attempt;
          const index = first + i;
          return (
            <li key={index} className="sc-note" data-new={index === tries.length - 1 || undefined} data-twin={refusal.twin === index || undefined}>
              <span role="img" aria-label={describe(attempt, index)}>
                {row.map((sign, place) => (
                  <span key={place} className="sc-mini" data-mark={isCount ? undefined : marks[place]}>
                    <Peg sign={sign} />
                    {!isCount && <MarkSign mark={marks[place]!} />}
                  </span>
                ))}
                {isCount && (['here', 'near'] as const).map((mark) => (
                  <span key={mark} className="sc-count" data-none={countOf(marks, mark) === 0 || undefined}>
                    <MarkSign mark={mark} />
                    <b>{n(countOf(marks, mark))}</b>
                  </span>
                ))}
              </span>
            </li>
          );
        })}
        {/* Lines that are still empty, for as much as there is room. */}
        {Array.from({ length: Math.max(0, cols * rows - tries.length) }, (_, i) => (
          <li key={`empty ${i}`} className="sc-note" data-empty aria-hidden="true">
            <span>{Array.from({ length: places }, (_, place) => <span key={place} className="sc-mini"><i /></span>)}{isCount && <span className="sc-count"><i /></span>}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
