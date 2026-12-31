import type { CSSProperties } from 'react';
import { useLocale } from '@zero1/i18n';
import { countOf } from './lock.ts';
import { MarkSign, Peg } from './pegs.tsx';
import { CLIP, EDGE, notesPlan, type LockRoom } from './room.ts';
import { S } from './strings.ts';
import type { LockGame } from './useLock.ts';

/** Everything that was tried, with the answer of the lock. */
export function Notes({ game: { tries, describe, refusal }, room, places, isCount }: { game: LockGame; room: LockRoom; places: number; isCount: boolean }) {
  const { t, n } = useLocale();
  const { cols, rows, mini, isStacked, note, board } = notesPlan(room.notes, tries.length, places, isCount, room.spot);
  const first = Math.max(0, tries.length - cols * rows);
  return (
    <div className="sc-notes" data-stacked={isStacked || undefined} style={{ ...board, padding: EDGE, paddingTop: EDGE + CLIP, '--m': `${mini}px` } as CSSProperties}>
      <i className="sc-clip" />
      <ol role="list" aria-label={t(S.notes)} style={{ gridTemplateColumns: `repeat(${cols}, ${note.width * mini}px)`, gridTemplateRows: `repeat(${rows}, ${note.height * mini}px)` }}>
        {tries.slice(first).map((attempt, i) => {
          const { row, marks } = attempt;
          const index = first + i;
          return (
            <li key={index} className="sc-note" data-new={index === tries.length - 1 || undefined} data-twin={refusal.twin === index || undefined}>
              <span role="img" aria-label={describe(attempt, index)}>
                <span className="sc-minis">
                  {row.map((sign, place) => (
                    <span key={place} className="sc-mini" data-mark={isCount ? undefined : marks[place]}>
                      <Peg sign={sign} />
                      {!isCount && <MarkSign mark={marks[place]!} />}
                    </span>
                  ))}
                </span>
                {isCount && (
                  <span className="sc-counts">
                    {(['here', 'near'] as const).map((mark) => (
                      <span key={mark} data-none={countOf(marks, mark) === 0 || undefined}>
                        <MarkSign mark={mark} />
                        <b>{n(countOf(marks, mark))}</b>
                      </span>
                    ))}
                  </span>
                )}
              </span>
            </li>
          );
        })}
        {/* Lines that are still empty, for as much as there is room. */}
        {Array.from({ length: Math.max(0, cols * rows - tries.length) }, (_, i) => (
          <li key={`empty ${i}`} className="sc-note" data-empty aria-hidden="true">
            <span>
              <span className="sc-minis">{Array.from({ length: places }, (_, place) => <span key={place} className="sc-mini"><i /></span>)}</span>
              {isCount && <span className="sc-counts"><i /></span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
