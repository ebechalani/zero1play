import { useEffect, useRef, useState } from 'react';
import type { AdminItem, ItemData, ItemKind } from '@zero1/core';
import type { Draft } from '../../parts/useDraft.ts';
import type { Change } from './changes.ts';
import { useChanges } from './useChanges.ts';

type Homes = ReadonlyMap<string, string | null>;

interface Moving<K extends ItemKind> {
  has(data: ItemData<K>, part: string): boolean;
  /** What becomes of the things in the parts that are gone. */
  changes(homes: Homes): Change[];
  message(count: number): string;
}

/**
 * Parts that were taken away while things still belonged to them. The things follow as soon as the item is saved,
 * not before: whoever leaves without saving has changed nothing. Returns how to tell where they go.
 */
export function useRehome<K extends ItemKind>(draft: Draft<K>, { has, changes, message }: Moving<K>): (part: string, home: string | null) => void {
  const { run } = useChanges();
  const { saved, reset } = draft;
  const [homes, setHomes] = useState<Homes>(new Map());
  const before = useRef(saved);
  useEffect(() => {
    const old = before.current;
    before.current = saved;
    const gone = [...homes].filter(([part]) => saved && !has(saved.data, part));
    if (!saved || !old || gone.length === 0) return;
    setHomes(new Map());
    // A home may have been taken away after it was chosen.
    const last = (home: string | null): string | null => (home !== null && homes.has(home) && !has(saved.data, home) ? last(homes.get(home)!) : home);
    const change = changes(new Map(gone.map(([part, home]) => [part, last(home)])));
    if (change.length > 0) void run({ change }, message(change.length), { together: { before: old as AdminItem, after: saved as AdminItem }, onUndone: reset });
  }, [saved?.version]);
  return (part, home) => setHomes((now) => new Map(now).set(part, home));
}
