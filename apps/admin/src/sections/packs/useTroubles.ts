import { useEffect, useMemo, useState } from 'react';
import type { AdminItem } from '@zero1/core';
import { useStore } from 'zustand';
import { useWorkspace } from '../../app/context.tsx';
import type { Draft } from '../../parts/useDraft.ts';
import type { PackContent } from '../activities/inspector/index.ts';
import { listDeleted, type DeletedItem } from '../releases/deleted.ts';
import { describeTroubles, type Trouble } from '../releases/repairs.ts';

/** What is wrong with a pack that somebody is editing, told by its causes. */
export function useTroubles({ id, data, status, saved }: Draft<'pack'>, content: PackContent | undefined): Trouble[] {
  const workspace = useWorkspace();
  const items = useStore(workspace, (state) => state.items);
  const problems = content?.problems;
  const [deleted, setDeleted] = useState<readonly DeletedItem[]>([]);
  // Only when something is wrong it matters whether that can be brought back.
  const isAsked = (problems?.length ?? 0) > 0;
  useEffect(() => {
    if (!isAsked) return;
    let isWanted = true;
    listDeleted(workspace.backend).then(
      (list) => isWanted && setDeleted(list),
      (error) => console.error('What was deleted is not known.', error),
    );
    return () => void (isWanted = false);
  }, [isAsked, workspace, items]);
  return useMemo(() => {
    if (!problems || problems.length === 0) return [];
    // The pack as it is here, and not as it is saved.
    const self = { kind: 'pack', version: 1, inCore: false, updatedAt: '', updatedBy: '', ...saved, id, data, status: status === 'draft' ? 'published' : status } as AdminItem;
    const state = { items: new Map(items).set('pack', new Map(items.get('pack')).set(id, self)) };
    // That it is empty, or lists something hidden, is said where the content is.
    return describeTroubles(problems, state, workspace.engines, deleted).filter((trouble) => !(trouble.type === 'other' && trouble.item?.id === id));
  }, [problems, items, deleted, id, data, status, saved, workspace]);
}
