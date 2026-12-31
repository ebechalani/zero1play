import { useEffect, useRef } from 'react';
import type { ItemKind } from '@zero1/core';
import type { Draft } from './useDraft.ts';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Somebody else saved a newer version while nothing was changed here. Then theirs is simply
 * shown, instead of calling the old one unsaved work and asking about a conflict later.
 * Whoever `isBusy` has begun a change that cannot be seen yet.
 */
export function useFresh<K extends ItemKind>(draft: Draft<K>, onFresh?: () => void, isBusy = false) {
  const { saved, base, data, status, inCore, isDirty, isSaving } = draft;
  const seen = useRef(saved);
  useEffect(() => {
    const before = seen.current;
    seen.current = saved;
    if (!before || !saved || saved.version === before.version || !isDirty || isBusy) return;
    // It was saved here. Whoever has gone back to the old text meanwhile wants to keep that.
    if (isSaving || saved.version === base) return;
    if (!same([data, status, inCore], [before.data, before.status, before.inCore])) return;
    draft.reset();
    onFresh?.();
  }, [saved]);
}
