import type { CSSProperties } from 'react';
import { lengthOf, monthOf, placeOf, rowsOf, WEEK, weekFrom, yearOf, type FirstDay } from './dates.ts';
import { EventPicture } from './EventPicture.tsx';
import type { Occasion } from './rounds.ts';
import type { CalendarWords } from './useWords.ts';

interface PaperMonthProps {
  page: number;
  firstDay: FirstDay;
  words: CalendarWords;
  /** Black: the day from which the days are counted. */
  today?: number;
  /** The solution, with a ring around it. */
  answers?: readonly number[];
  /** The solution among the names of the days. */
  weekday?: number;
  pictures?: ReadonlyMap<number, Occasion>;
}

/** One month in fine lines, with room for a pencil around every day. */
export function PaperMonth({ page, firstDay, words, today, answers = [], weekday, pictures }: PaperMonthProps) {
  const { t, n } = words;
  const first = placeOf({ page, day: 1 }, firstDay).column;
  return (
    <div className="cal-paper-month" style={{ '--rows': rowsOf(page, firstDay) } as CSSProperties}>
      <b className="cal-paper-title">{words.capital(t(words.month(monthOf(page))))} {n(yearOf(page))}</b>
      {weekFrom(firstDay).map((one) => <b key={one} className="cal-paper-head" data-answer={one === weekday || undefined}>{t(words.shortDay(one))}</b>)}
      {Array.from({ length: lengthOf(page) }, (_, i) => i + 1).map((day) => {
        const picture = pictures?.get(day);
        return (
          <span key={day} className="cal-paper-day" style={{ gridColumn: ((first + day - 1) % WEEK) + 1 }} data-today={day === today || undefined} data-answer={answers.includes(day) || undefined}>
            <span>{n(day)}</span>
            {picture && <EventPicture event={picture.event} />}
          </span>
        );
      })}
    </div>
  );
}
