import { useState, type ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { Button } from '@zero1/ui';
import { S } from './strings.ts';

const FIRST = 3;

/** The first few of a long list, and a button that brings the others. */
export function useFirst<T>(all: readonly T[]): { shown: readonly T[]; button: ReactNode } {
  const { t, n } = useLocale();
  const [isLong, setIsLong] = useState(false);
  // One button for one more line would be silly.
  if (isLong || all.length <= FIRST + 1) return { shown: all, button: null };
  return {
    shown: all.slice(0, FIRST),
    button: (
      <Button variant="quiet" icon="chevron-down" onClick={() => setIsLong(true)}>
        {t(S.showAll, { count: n(all.length) })}
      </Button>
    ),
  };
}
