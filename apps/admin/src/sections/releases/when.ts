import type { Lang } from '@zero1/core';
import { momentText } from '../../parts/dates.ts';

const DAY_MS = 86_400_000;
const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
const daysTo = (timestamp: string, now: Date) => Math.round((midnight(new Date(timestamp)) - midnight(now)) / DAY_MS);

/** "Today", "Yesterday", or the day itself. */
export function dayText(timestamp: string, lang: Lang, now = new Date()): string {
  const days = daysTo(timestamp, now);
  if (days !== 0 && days !== -1) return momentText(timestamp, lang, { dateStyle: 'medium' });
  const word = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(days, 'day');
  return word.charAt(0).toLocaleUpperCase(lang) + word.slice(1);
}

export const timeText = (timestamp: string, lang: Lang): string => momentText(timestamp, lang, { timeStyle: 'short' });

/** "Today, 14:05". */
export const whenText = (timestamp: string, lang: Lang, now?: Date): string => `${dayText(timestamp, lang, now)}${lang === 'ar' ? '،' : ','} ${timeText(timestamp, lang)}`;

/** As in a list of letters: "14:05", "Yesterday", "24 Dec". */
export function shortWhenText(timestamp: string, lang: Lang, now = new Date()): string {
  const days = daysTo(timestamp, now);
  return days === 0 ? timeText(timestamp, lang) : days === -1 ? dayText(timestamp, lang, now) : momentText(timestamp, lang, { day: 'numeric', month: 'short' });
}
