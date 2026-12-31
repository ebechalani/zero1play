import { useEffect, useRef, useState } from 'react';
import type { AdminItem, ItemData, ItemKind, Resource } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useWorkspace } from '../../app/context.tsx';
import type { Draft } from '../../parts/useDraft.ts';
import { changeOf, type Done } from './changes.ts';
import { P } from './strings.ts';
import { useChanges } from './useChanges.ts';

type Homes = ReadonlyMap<string, string | null>;

interface Moving<K extends ItemKind> {
  has(data: ItemData<K>, part: string): boolean;
  /** The part to which a thing belongs. */
  partOf(thing: Resource): string | null | undefined;
  put(thing: Resource, home: string | null): Resource;
}

/**
 * Parts that were taken away while things still belonged to them. The things follow as soon as the item is saved,
 * not before: whoever leaves without saving has changed nothing. Returns how to tell where they go. A part that looks
 * empty has to be told as well, because somebody else may be putting something into it right now.
 */
export function useRehome<K extends ItemKind>(draft: Draft<K>, { has, partOf, put }: Moving<K>): (part: string, home: string | null) => void {
  const { tn } = useLocale();
  const workspace = useWorkspace();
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
    const next: Homes = new Map(gone.map(([part, home]) => [part, last(home)]));
    const move = (thing: Resource) => {
      const home = next.get(partOf(thing) ?? '');
      return home === undefined ? thing : put(thing, home);
    };
    const make = () => ({ change: workspace.all('resource').filter(({ data }) => move(data) !== data).map((thing) => changeOf(thing, move)) });
    const message = ({ after }: Done) => (after.length > 0 ? tn(P.changed, after.length) : null);
    void run({ kinds: ['resource'], make }, message, { together: { before: old as AdminItem, after: saved as AdminItem }, onUndone: reset });
  }, [saved?.version]);
  return (part, home) => setHomes((now) => new Map(now).set(part, home));
}
