import { useMemo, useState } from 'react';
import type { DifficultyPresets } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { useItem } from '../../app/context.tsx';
import { changeOf } from '../categories/changes.ts';
import { useChanges } from '../categories/useChanges.ts';
import { withLevels } from './presets.ts';
import { S } from './strings.ts';

/** The one item in which the levels of all games are. It does not exist before something is saved. */
export const LEVELS_ID = 'presets';

export interface LevelsDraft {
  presets: DifficultyPresets;
  /** All levels of one game. Without any value it is as usual. */
  change(engineId: string, levels: DifficultyPresets[string]): void;
  isDirty: boolean;
  isSaving: boolean;
  save(): Promise<void>;
  reset(): void;
}

/** What easy, medium and hard mean, while somebody is changing it. Only the games that were changed here are saved, so nobody writes over the work of somebody else. */
export function useLevels(): LevelsDraft {
  const t = useT();
  const { run, isBusy } = useChanges();
  const saved = useItem('difficulty', LEVELS_ID)?.data.presets;
  const [mine, setMine] = useState<DifficultyPresets>({});
  const presets = useMemo(() => withLevels(saved, mine), [saved, mine]);
  const save = async () => {
    const changes = saved
      ? { change: [changeOf({ kind: 'difficulty', id: LEVELS_ID }, (data) => ({ ...data, presets: withLevels(data.presets, mine) }), 'published')] }
      : { create: [{ kind: 'difficulty' as const, data: { id: LEVELS_ID, presets } }] };
    if (await run(changes, t(S.levelsSaved))) setMine({});
  };
  return {
    presets,
    change: (engineId, levels) => setMine((before) => ({ ...before, [engineId]: levels })),
    isDirty: JSON.stringify(presets) !== JSON.stringify(withLevels(saved)),
    isSaving: isBusy,
    save,
    reset: () => setMine({}),
  };
}
