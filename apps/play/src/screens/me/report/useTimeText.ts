import { useCallback } from 'react';
import { useLocale } from '@zero1/i18n';
import { S } from './strings.ts';

const MINUTE = 60_000;

/** How long somebody played, in words: "1 h 25 min". */
export function useTimeText(): (ms: number) => string {
  const { t, n } = useLocale();
  return useCallback(
    (ms) => {
      if (ms > 0 && ms < MINUTE) return t(S.lessThanMinute);
      const minutes = Math.round(ms / MINUTE);
      const hours = Math.floor(minutes / 60);
      return hours > 0 ? t(S.hours, { h: n(hours), m: n(minutes % 60) }) : t(S.minutes, { m: n(minutes) });
    },
    [t, n],
  );
}
