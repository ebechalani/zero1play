import { useMemo } from 'react';
import { useLocale } from '@zero1/i18n';
import type { Line } from './line.ts';

export interface Numbers {
  /** A number of the line as the reader writes it: 0.7 in English, 0,7 in French, ٠٫٧ in Arabic numerals. */
  write(value: number): string;
  /** What somebody has typed so far. */
  spell(typed: string): string;
}

export function useNumbers(per: Line['per'] = 1): Numbers {
  const { n, lang, numerals } = useLocale();
  return useMemo(() => {
    const sign = lang === 'en' ? '.' : lang === 'ar' && numerals === 'arabic' ? '٫' : ',';
    return {
      write: (value) => (value % per === 0 ? n(value / per) : `${n(Math.floor(value / per))}${sign}${n(value % per)}`),
      spell: (typed) => [...typed].map((digit) => (digit === ',' ? sign : n(Number(digit)))).join(''),
    };
  }, [n, lang, numerals, per]);
}
