import { useMemo } from 'react';
import { useLocale } from '@zero1/i18n';
import { usePlayLang, useWorkshop } from '@zero1/runtime';
import type { ActivityGroup } from '@zero1/studio';
import { inBrowsingOrder } from '@zero1/studio/activity-filter.ts';
import { useLibraryContent } from '../../parts/activities.ts';
import { S } from './strings.ts';

/** Every game that can become a part of a lesson or a story. */
export function useGameGroups(): ActivityGroup[] {
  const { t } = useLocale();
  const library = useLibraryContent();
  const { revision } = library;
  const lang = usePlayLang();
  const own = useWorkshop((state) => state.activities);
  return useMemo(
    () => [
      { id: 'mine', label: t(S.mine), activities: own },
      {
        id: 'worlds',
        label: t(S.fromWorlds),
        activities: library
          .activities()
          .filter((activity) => activity.status === 'published')
          .sort(inBrowsingOrder(library, lang)),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
    [t, library, revision, lang, own],
  );
}
