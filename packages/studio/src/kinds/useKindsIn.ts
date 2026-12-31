import { useMemo } from 'react';
import type { Activity } from '@zero1/core';
import { useLocale, type Phrase } from '@zero1/i18n';
import { ENGINE_NAMES } from '@zero1/player';

/** The kinds of games that occur in a list, from A to Z, to choose one of them. */
export function useKindsIn(activities: readonly Activity[]): { value: string; label: string }[] {
  const { t, lang } = useLocale();
  return useMemo(() => {
    const kinds = [...new Set(activities.map(({ engine }) => engine.id))];
    return kinds
      .map((id) => ({ value: id, label: t((ENGINE_NAMES as Partial<Record<string, Phrase>>)[id]) || id }))
      .sort((one, other) => one.label.localeCompare(other.label, lang));
  }, [activities, t, lang]);
}
