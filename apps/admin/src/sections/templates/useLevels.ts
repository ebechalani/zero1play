import { useMemo, useState } from 'react';
import type { DifficultyPresets } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { useItem, useWorkspace } from '../../app/context.tsx';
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
  const workspace = useWorkspace();
  const { run, isBusy } = useChanges();
  const saved = useItem('difficulty', LEVELS_ID)?.data.presets;
  const [mine, setMine] = useState<DifficultyPresets>({});
  const presets = useMemo(() => withLevels(saved, mine), [saved, mine]);
  const save = async () => {
    // Somebody else may have been the first one to change a level.
    const make = () =>
      workspace.item('difficulty', LEVELS_ID)
        ? { change: [changeOf({ kind: 'difficulty', id: LEVELS_ID }, (data) => ({ ...data, presets: withLevels(data.presets, mine) }), 'published')] }
        : { create: [{ kind: 'difficulty' as const, data: { id: LEVELS_ID, presets } }] };
    // What was changed while it was being saved stays, and waits for the next time.
    if (await run({ kinds: ['difficulty'], make }, t(S.levelsSaved))) setMine((now) => Object.fromEntries(Object.entries(now).filter(([id, levels]) => levels !== mine[id])));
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
