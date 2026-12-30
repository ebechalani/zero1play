import { useCallback } from 'react';
import { useT } from '@zero1/i18n';
import { S as C } from '../categories/strings.ts';
import type { Entry } from './tree.ts';

export function useNameOf(): (entry: Entry) => string {
  const t = useT();
  return useCallback(({ data }) => t(data.title) || t(C.noName), [t]);
}
