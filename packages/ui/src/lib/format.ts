import type { Lang, Numerals } from '@zero1/core';

const UNITS = ['kilobyte', 'megabyte', 'gigabyte'] as const;

/** A file size people can read: "3.4 MB", "3,4 Mo". The smallest file counts as 1 kB. */
export function formatBytes(bytes: number, lang: Lang, numerals: Numerals = 'western'): string {
  const size = bytes > 0 ? Math.max(1, bytes / 1024) : 0;
  const step = Math.min(UNITS.length - 1, Math.floor(Math.log(Math.max(size, 1)) / Math.log(1024)));
  const value = size / 1024 ** step;
  return new Intl.NumberFormat(lang, {
    style: 'unit',
    unit: UNITS[step],
    unitDisplay: 'short',
    maximumFractionDigits: value < 10 && step > 0 ? 1 : 0,
    numberingSystem: lang === 'ar' && numerals === 'arabic' ? 'arab' : 'latn',
  }).format(value);
}
