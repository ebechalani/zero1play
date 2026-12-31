import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '@zero1/i18n';
import { moved } from '@zero1/studio';
import { useWorkspace } from '../../app/context.tsx';
import { useChanges } from '../categories/useChanges.ts';
import { S } from './strings.ts';
import { sorting, withNewest, type Entry } from './tree.ts';

/** Several steps with the arrow keys are one new order. */
const PAUSE = 700;

/** Entries in the order that somebody gives them. As in `useOrder`, it is saved as soon as nobody moves anything for a moment. */
export function useEntryOrder(entries: readonly Entry[]): { ordered: readonly Entry[]; move(from: number, to: number): void } {
  const t = useT();
  const workspace = useWorkspace();
  const { run } = useChanges();
  const [wanted, setWanted] = useState<{ ids: readonly string[]; isSaved: boolean } | null>(null);
  // The tree with the saved order comes a moment later. Nothing jumps back until then.
  const [known, setKnown] = useState(entries);
  if (entries !== known) {
    setKnown(entries);
    if (wanted?.isSaved) setWanted(null);
  }
  const ordered = useMemo(() => {
    const place = ({ id }: Entry) => (wanted!.ids.includes(id) ? wanted!.ids.indexOf(id) : wanted!.ids.length);
    return wanted ? [...entries].sort((a, b) => place(a) - place(b)) : entries;
  }, [entries, wanted]);

  const waiting = useRef<{ timer: ReturnType<typeof setTimeout>; save(): void } | null>(null);
  useEffect(
    () => () => {
      if (!waiting.current) return;
      clearTimeout(waiting.current.timer);
      waiting.current.save();
    },
    [],
  );
  const move = (from: number, to: number) => {
    const ids = moved(ordered, from, to).map(({ id }) => id);
    const parentId = ordered[from].parent?.id ?? null;
    setWanted({ ids, isSaved: false });
    if (waiting.current) clearTimeout(waiting.current.timer);
    const save = async () => {
      waiting.current = null;
      // Whoever has moved it there and back again has changed nothing.
      const isSaved = await run(withNewest(workspace, (items) => sorting(items, parentId, ids)), ({ after }) => (after.length > 0 ? t(S.orderSaved) : null));
      setWanted((now) => (now?.ids !== ids ? now : isSaved ? { ids, isSaved } : null));
    };
    waiting.current = { timer: setTimeout(() => void save(), PAUSE), save: () => void save() };
  };
  return { ordered, move };
}
