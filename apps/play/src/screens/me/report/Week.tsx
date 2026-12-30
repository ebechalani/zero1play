import type { CSSProperties } from 'react';
import type { DayOverview } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Tooltip } from '@zero1/ui';
import { dateText } from '../../../parts/dates.ts';
import { PLAYS, S } from './strings.ts';
import { useTimeText } from './useTimeText.ts';

const MINUTE = 60_000;

/** Seven columns, one per day. The minutes stand on top of them, so that they can be read on paper as well. */
export function Week({ days }: { days: DayOverview[] }) {
  const { t, tn, n, lang } = useLocale();
  const timeText = useTimeText();
  const most = Math.max(...days.map(({ timeMs }) => timeMs));
  if (most === 0) return <p className="report-quiet">{t(S.quietWeek)}</p>;
  return (
    <ol className="week">
      {days.map(({ date, plays, timeMs }) => {
        // Noon, because a date alone means midnight in Greenwich, which is the day before in some countries.
        const day = `${date}T12:00:00`;
        const long = dateText(day, lang, { weekday: 'long', day: 'numeric', month: 'long' });
        const text = plays > 0 ? t(S.day, { day: long, time: timeText(timeMs), games: tn(PLAYS, plays) }) : t(S.noPlay, { day: long });
        return (
          <li key={date}>
            <Tooltip label={text} names>
              <div className="week-day" role="img" aria-label={text} tabIndex={0}>
                <span className="week-room">
                  {plays > 0 && (
                    <span className="week-bar" style={{ '--share': timeMs / most } as CSSProperties}>
                      <span className="week-value">{n(Math.max(1, Math.round(timeMs / MINUTE)))}</span>
                    </span>
                  )}
                </span>
                {/* The short names are whole words in Arabic. Calendars write one letter there. */}
                <span className="week-name">{dateText(day, lang, { weekday: lang === 'ar' ? 'narrow' : 'short' })}</span>
              </div>
            </Tooltip>
          </li>
        );
      })}
    </ol>
  );
}
