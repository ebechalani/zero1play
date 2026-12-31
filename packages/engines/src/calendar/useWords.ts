import type { StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { weekdayOf, type Day } from './dates.ts';
import type { CountRound, FindRound, Occasion, RingId, StepsRound } from './rounds.ts';
import { DAYS_AGO, EVENT, IN_DAYS, S } from './strings.ts';
import { arabicFromNow, dayBefore, dayName, dayParts, lengthWords, monthAfter, monthName, rankName, seasonName, shortDayName, type MonthNames } from './words.ts';

/** The first word of a sentence. */
const capital = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);
type Text = (typeof S)[keyof typeof S];

/** Everything that is said and written about days and months. Sentences are made for the voice, and `t` writes them as the reader wants. */
export function useWords(lang: StageEnv['lang'], names: MonthNames) {
  const { t, spoken, tn, n } = useLocale();
  const writeLength = (days: number, isAgo: boolean) => tn(isAgo ? DAYS_AGO : IN_DAYS, days);
  const eventName = ({ event, name }: Occasion) => (event === 'star' ? (name ?? '') : spoken(EVENT[event]));
  const steps = ({ ring, start, add }: StepsRound) =>
    spoken(add > 0 ? S.after : S.before, {
      length: lengthWords(Math.abs(add), ring === 'months' ? 'month' : 'day', lang),
      start: ring === 'months' ? monthAfter(start, lang, names) : dayBefore(start, lang),
    });
  const event = (text: Text, occasion: Occasion, days: number, isAgo = false) =>
    spoken(text, { event: capital(eventName(occasion)), length: lang === 'ar' ? arabicFromNow(days, isAgo) : writeLength(days, isAgo) });
  return {
    t, n, spoken, eventName, steps,
    /** On a card, with the digits of the reader. */
    writeLength,
    day: (weekday: number) => dayName(weekday, lang),
    shortDay: (weekday: number) => shortDayName(weekday, lang),
    month: (month: number) => monthName(month, lang, names),
    rank: (rank: number) => rankName(rank, lang),
    itemName: (ring: RingId, item: number) => (ring === 'week' ? dayName(item, lang) : ring === 'months' ? monthName(item, lang, names) : seasonName(item, lang)),
    /** "That is Tuesday the 14th of March." */
    about: (text: Text, day: Day, { isFull, ...values }: { isFull: boolean; event?: string }) => spoken(text, { ...dayParts(day, lang, isFull ? names : undefined), ...values }),
    question({ ask, goal, rank }: FindRound): string {
      const { weekday, date } = dayParts(goal, lang, ask === 'date' || ask === 'far' ? names : undefined);
      if (ask === 'some') return spoken(S.askSome, { weekday: dayName(weekdayOf(goal), lang) });
      if (ask === 'nth') return spoken(S.askNth, { weekday, rank: rankName(rank, lang) });
      return spoken(ask === 'day' || ask === 'date' ? S.askDay : S.askWeekday, { date });
    },
    /** "The party is in 9 days." */
    event,
    askCount: (round: CountRound) =>
      round.ask === 'until' ? spoken(S.askUntil, { event: eventName(round) }) : event(round.ask === 'ago' ? S.askAgo : S.askWhen, round, round.days, round.ask === 'ago'),
    askSteps: (round: StepsRound) => spoken(round.ring === 'months' ? S.askMonth : S.askWeek, { steps: steps(round) }),
    capital,
  };
}
export type CalendarWords = ReturnType<typeof useWords>;
