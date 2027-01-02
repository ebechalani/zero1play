import { Icon } from '@zero1/art';
import { FitText, UNKNOWN, usePress } from '@zero1/engine-sdk';
import { monthOf } from './dates.ts';
import { EventPicture } from './EventPicture.tsx';
import type { CountRound } from './rounds.ts';
import { S } from './strings.ts';
import type { CalendarWords } from './useWords.ts';

interface CardProps {
  round: CountRound;
  words: CalendarWords;
  direction: 'row' | 'column';
  /** The answer is known. */
  isDone: boolean;
  label: string;
  onListen(): void;
}

/** "Today, and nine days later the party": the red ring, an arrow with the days, and what there is to look forward to. */
export function Card({ round, words, direction, isDone, label, onListen }: CardProps) {
  const press = usePress<HTMLButtonElement>(onListen);
  const { t, n } = words;
  const { ask, today, goal, days } = round;
  const isAgo = ask === 'ago';
  const isAsked = ask === 'until' && !isDone;
  const hasMonth = goal.page !== today.page;
  const now = (
    <span className="cal-now" key="now">
      <svg viewBox="0 0 60 62" aria-hidden><circle cx="30" cy="30" r="25" fill="#FFF" /><use href="#cal-ring-toy" /></svg>
      <b>{n(today.day)}</b>
    </span>
  );
  const goalDay = isDone || ask === 'until' ? n(goal.day) : t(UNKNOWN);
  const later = (
    <span className="cal-goal" key="later">
      <span className="cal-goal-sky"><EventPicture event={round.event} /></span>
      <span className="cal-goal-day" data-known={isDone || ask === 'until' || undefined}><b>{goalDay}</b>{hasMonth && (isDone || ask === 'until') && <small>{t(words.month(monthOf(goal.page)))}</small>}</span>
    </span>
  );
  const way = (
    <span className="cal-way" key="way" data-asked={isAsked || undefined} data-ago={isAgo || undefined}>
      <FitText>{isAsked ? <b className="cal-unknown">{t(UNKNOWN)}</b> : words.writeLength(days, isAgo)}</FitText>
      <Icon name={isAgo ? 'back' : 'forward'} />
    </span>
  );
  return (
    <button type="button" className="cal-card" data-direction={direction} aria-label={t(S.listen, { text: t(label) })} {...press}>
      {/* What was before stands before, as on a line of time. */}
      {isAgo ? [later, way, now] : [now, way, later]}
    </button>
  );
}
