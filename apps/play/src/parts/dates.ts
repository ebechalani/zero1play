import type { Lang } from '@zero1/core';

/** Lebanon writes the names of the months its own way, and mostly uses these digits. */
const LOCALES: Record<Lang, string> = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-LB-u-nu-latn' };

/** A day, such as "12 Mar 2027". Empty for a damaged date, because a wrong one would mislead. */
export function dateText(timestamp: string, lang: Lang, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }): string {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(LOCALES[lang], options).format(date);
}
