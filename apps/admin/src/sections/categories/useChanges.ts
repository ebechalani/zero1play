import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useToast } from '@zero1/ui';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { useTellLost } from '../../parts/useTellLost.ts';
import { S as L } from '../library/strings.ts';
import { applyChanges, undoChanges, type Changes, type Done, type Plan } from './changes.ts';

interface More {
  /** Was saved just before, and goes back together with the rest. */
  together?: { before: AdminItem; after: AdminItem };
  /** Only when the page that made the change is still open. */
  onUndone?(): void;
  /** Texts of somebody else that were written over without having been read. */
  lost?(done: Done): readonly string[];
}

/** Null when there is nothing to say. */
type Message = string | ((done: Done) => string | null);

/** Changes several items at once, says so, and offers to take it back. */
export function useChanges(): { run(changes: Changes | Plan, message: Message, more?: More): Promise<boolean>; isBusy: boolean } {
  const { t } = useLocale();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const tellLost = useTellLost();
  const [isBusy, setIsBusy] = useState(false);
  const isOpen = useRef(true);
  useEffect(() => {
    isOpen.current = true;
    return () => void (isOpen.current = false);
  }, []);
  const run = useCallback(
    async (changes: Changes | Plan, message: Message, { together, onUndone, lost }: More = {}) => {
      setIsBusy(true);
      const done = await attempt(() => applyChanges(workspace, changes));
      setIsBusy(false);
      if (!done) return false;
      const all = together ? { ...done, before: [together.before, ...done.before], after: [together.after, ...done.after] } : done;
      const undo = async () => {
        const undone = await attempt(() => undoChanges(workspace, all));
        if (!undone) return;
        if (isOpen.current) onUndone?.();
        toast.info(t(undone.isComplete ? L.undone : L.undonePartly));
      };
      const said = typeof message === 'string' ? message : message(done);
      const texts = lost?.(done) ?? [];
      if (texts.length > 0) tellLost(texts, () => void undo());
      else if (said) toast.success(said, { action: { label: t(L.undo), onAction: () => void undo() }, duration: 12_000 });
      return true;
    },
    [t, workspace, attempt, toast, tellLost],
  );
  return { run, isBusy };
}
