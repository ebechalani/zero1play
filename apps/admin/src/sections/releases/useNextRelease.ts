import { useEffect, useMemo } from 'react';
import type { ReleasePreview } from '@zero1/core';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { useWorkspace } from '../../app/context.tsx';
import type { Workspace } from '../../app/workspace.ts';
import { countChanges, describeChanges, type ChangeGroup } from './changes.ts';
import { listDeleted, type DeletedItem } from './deleted.ts';
import { isKnown } from './news.ts';
import { describeTroubles, type Trouble } from './repairs.ts';

interface NextReleaseState {
  /** What would go out now. The last known one stays while a new one is on its way. */
  preview: ReleasePreview | null;
  deleted: readonly DeletedItem[];
  isChecking: boolean;
  error: unknown;
  /** The last preview that was opened in the app. */
  trial: Trial | null;
}
export interface Trial {
  channel: string;
  expiresAt: string;
  /** What was in it, to tell when it is out of date. */
  of: string;
}
interface NextRelease extends StoreApi<NextReleaseState> {
  /** Asks again when something was saved here since the last time. */
  check(): Promise<void>;
  /** Also brings what the other administrator has done. */
  refresh(): Promise<void>;
  /** The same, but only when the log tells that there is something new. */
  freshen(): Promise<void>;
}

const FRESH_MS = 10_000;
/** As many entries of the log as somebody may have written since the last time. */
const RECENT = 200;

function createNextRelease(workspace: Workspace): NextRelease {
  const store = createStore<NextReleaseState>(() => ({ preview: null, deleted: [], isChecking: false, error: null, trial: null }));
  const { setState } = store;
  let seen: unknown = null;
  let running: Promise<void> | null = null;
  let lookedAt = 0;

  const run = async (isFull: boolean) => {
    setState({ isChecking: true });
    try {
      if (isFull) await workspace.load();
      // Something may be saved while the server is still looking at the old state.
      while (seen !== workspace.getState().items) {
        const { items } = workspace.getState();
        const [preview, deleted] = await Promise.all([workspace.backend.previewRelease(), listDeleted(workspace.backend)]);
        seen = items;
        setState({ preview, deleted, error: null });
      }
    } catch (error) {
      console.error('The next release could not be looked at.', error);
      setState({ error });
    }
    setState({ isChecking: false });
  };
  const once = (isFull: boolean) => (running ??= run(isFull).finally(() => (running = null)));
  const refresh = async () => {
    await running;
    lookedAt = Date.now();
    seen = null;
    await once(true);
  };
  return {
    ...store,
    check: async () => {
      await running;
      if (seen !== workspace.getState().items) await once(false);
    },
    refresh,
    freshen: async () => {
      if (Date.now() - lookedAt < FRESH_MS) return;
      lookedAt = Date.now();
      const isUpToDate = await workspace.backend.audit(RECENT).then((entries) => isKnown(entries, workspace.getState()), () => false);
      if (!isUpToDate) await refresh();
    },
  };
}

const known = new WeakMap<Workspace, NextRelease>();
export function nextReleaseOf(workspace: Workspace): NextRelease {
  let next = known.get(workspace);
  if (!next) known.set(workspace, (next = createNextRelease(workspace)));
  return next;
}

export interface NextReleaseView extends NextReleaseState, Pick<NextRelease, 'refresh'> {
  /** The changes with their names, by kind. */
  groups: ChangeGroup[];
  count: number;
  /** What is wrong, by its cause. */
  troubles: Trouble[];
}

/** The next release, always up to date while a page shows it, or a moment after the last change. */
export function useNextRelease(isWanted = true, calmMs = 0): NextReleaseView {
  const workspace = useWorkspace();
  const next = nextReleaseOf(workspace);
  const known = useStore(next);
  const state = useStore(workspace);
  const { items } = state;

  useEffect(() => {
    if (!isWanted) return;
    // Somebody who comes back to this window may find the work of the other administrator.
    const freshen = () => void (document.visibilityState === 'visible' && next.freshen());
    freshen();
    window.addEventListener('focus', freshen);
    return () => window.removeEventListener('focus', freshen);
  }, [next, isWanted]);
  useEffect(() => {
    if (!isWanted) return;
    if (calmMs === 0) return void next.check();
    const timer = setTimeout(() => void next.check(), calmMs);
    return () => clearTimeout(timer);
  }, [next, items, isWanted, calmMs]);

  // As soon as a release goes out, what was found before says nothing about the next one.
  const { deleted } = known;
  const isOver = state.releases.some(({ release }) => known.preview && release >= known.preview.nextRelease);
  const preview = isOver ? null : known.preview;
  const troubles = useMemo(() => (preview ? describeTroubles(preview.problems, state, workspace.engines, deleted) : []), [preview, state, workspace, deleted]);
  const groups = useMemo(() => (preview ? describeChanges(preview, state, deleted, troubles) : []), [preview, state, deleted, troubles]);
  const count = useMemo(() => countChanges(groups), [groups]);
  return { ...known, preview, groups, count, troubles, refresh: next.refresh };
}
