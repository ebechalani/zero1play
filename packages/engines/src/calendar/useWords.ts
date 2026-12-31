import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { weekdayOf, type Day } from './dates.ts';
import type { FindRound, Occasion, RingId, StepsRound } from './rounds.ts';
import { DAYS_AGO, EVENT, IN_DAYS, S } from './strings.ts';
import { dayName, dayParts, lengthWords, monthAfter, monthName, rankName, seasonName, shortDayName, type MonthNames } from './words.ts';

/** The first word of a sentence. */
const capital = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);
type Texts = (typeof S)[keyof typeof S];

/** Everything that is said and written about days and months. What is spoken keeps its vowel marks. */
export function useWords(lang: StageEnv['lang'], names: MonthNames) {
  const { t, spoken, tn, n } = useLocale();
  const length = (days: number) => (days === 1 || lang !== 'ar' ? undefined : lengthWords(days, 'day', 'ar'));
  const when = (days: number, isAgo: boolean) => {
    const words = length(days);
    return words ? `${isAgo ? 'قَبْلَ' : 'بَعْدَ'} ${words}` : tn(isAgo ? DAYS_AGO : IN_DAYS, days, { count: days });
  };
  const eventName = ({ event, name }: Occasion) => (event === 'star' ? (name ?? '') : spoken(EVENT[event]));
  const start = ({ ring, start }: StepsRound) => (ring === 'months' ? monthAfter(start, lang, names) : dayParts({ page: 0, day: 1 }, lang) && dayAfter(start));
  const dayAfter = (weekday: number) => (lang === 'ar' ? `${dayName(weekday, 'ar')}\u0650` : dayName(weekday, lang));
  const steps = (round: StepsRound) =>
    spoken(round.add > 0 ? S.after : S.before, { length: lengthWords(Math.abs(round.add), round.ring === 'months' ? 'month' : 'day', lang), start: start(round) });
  return {
    t, n, spoken, capital, eventName,
    day: (weekday: number) => dayName(weekday, lang),
    shortDay: (weekday: number) => shortDayName(weekday, lang),
    month: (month: number) => monthName(month, lang, names),
    rank: (rank: number) => rankName(rank, lang),
    /** On the card, with a large number. */
    writeLength: (days: number, isAgo: boolean) => tn(isAgo ? DAYS_AGO : IN_DAYS, days),
    itemName: (ring: RingId, item: number) => (ring === 'week' ? dayName(item, lang) : ring === 'months' ? monthName(item, lang, names) : seasonName(item, lang)),
    /** "That is Tuesday the 14th of March." */
    about: (text: Texts, day: Day, hasMonth: boolean, values: Record<string, string> = {}) => spoken(text, { ...dayParts(day, lang, hasMonth ? names : undefined), ...values }),
    question({ ask, goal, rank }: FindRound): string {
      const { weekday, date } = dayParts(goal, lang, ask === 'date' || ask === 'far' ? names : undefined);
      if (ask === 'some') return spoken(S.askSome, { weekday: dayName(weekdayOf(goal), lang) });
      if (ask === 'nth') return spoken(S.askNth, { weekday, rank: rankName(rank, lang) });
      return spoken(ask === 'day' || ask === 'date' ? S.askDay : S.askWeekday, { date });
    },
    /** "The party is in 9 days." */
    event: (text: Texts, occasion: Occasion, days: number, isAgo = false) => spoken(text, { event: capital(eventName(occasion)), length: when(days, isAgo) }),
    steps,
    askSteps: (round: StepsRound) => spoken(round.ring === 'months' ? S.askMonth : S.askWeek, { steps: steps(round) }),
  };
}
export type CalendarWords = ReturnType<typeof useWords>;

/** Says something on the board, at once. */
export const useSpeaker = (api: StageApi) => (text: string) => void api.say(text);
