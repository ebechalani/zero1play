// What is told about the pictures: a sentence, and in real life a year.
import type { Phrase } from '@zero1/i18n';
import { useLocale } from '@zero1/i18n';
import { HISTORY_LINES, type HistoryLine } from './history.ts';
import { STORY_LINES, type StoryLine } from './lines.ts';
import { YEARS } from './strings.ts';
import { HISTORIES, type History, type HistoryId, type StoryId } from './tales.ts';

export function lineOf(id: StoryId | HistoryId, picture: number): Phrase {
  const key = `${id}-${picture}`;
  return key in HISTORY_LINES ? HISTORY_LINES[key as HistoryLine] : STORY_LINES[key as StoryLine];
}

/** The years of all pictures, as they are written. A story that somebody made up has none. */
export function useYears(id: StoryId | HistoryId): string[] {
  const { t, n } = useLocale();
  const history: History | undefined = HISTORIES.find((history) => history.id === id);
  return (history?.years ?? []).map((year, picture) => {
    if (year === null) return t(YEARS.longAgo);
    const written = year < 0 ? t(YEARS.before, { year: n(-year) }) : n(year);
    return history?.about?.includes(picture) ? t(YEARS.about, { year: written }) : written;
  });
}
