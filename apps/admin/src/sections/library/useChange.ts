import { useCallback } from 'react';
import { useLocale } from '@zero1/i18n';
import { useChangeItems } from '../../parts/useChangeItems.ts';
import { P } from './strings.ts';

/** Changes many things, says how many, and offers to take it back. True when it worked. */
export function useChange() {
  const { tn } = useLocale();
  return useChangeItems('resource', useCallback((count: number) => tn(P.changed, count), [tn]));
}
