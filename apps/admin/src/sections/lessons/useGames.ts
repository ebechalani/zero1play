import { useMemo } from 'react';
import type { Activity } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { ActivityGroup } from '@zero1/studio';
import { inBrowsingOrder } from '@zero1/studio/activity-filter.ts';
import { useItems } from '../../app/context.tsx';
import { S } from './strings.ts';

/** Every game that can be put into a lesson, a story or a pack. Hidden ones are no longer offered. */
export function useGames(): ActivityGroup[] {
  const { t, lang } = useLocale();
  const library = useLibrary();
  const items = useItems('activity');
  const { worlds } = library.catalog;
  return useMemo(() => {
    const activities: Activity[] = items.filter(({ status }) => status !== 'hidden').map(({ data }) => data);
    return [{ id: 'all', label: t(S.allGames), activities: activities.sort(inBrowsingOrder(library, lang)) }];
    // Of the library only the order of the worlds matters here.
  }, [items, worlds, t, lang]);
}
