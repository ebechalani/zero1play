import type { Lang } from '@zero1/core';

/** Lebanon writes the names of the months its own way, and mostly uses these digits. */
const LOCALES: Record<Lang, string> = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-LB-u-nu-latn' };

/** A day and a time, such as "12 Mar 2027, 14:05". */
export function momentText(timestamp: string, lang: Lang, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' }): string {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(LOCALES[lang], options).format(date);
}
