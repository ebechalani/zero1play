import { useMemo } from 'react';
import type { Activity, Attempt, SavedSession } from '@zero1/core';
import { useActiveProfile, useApp, usePlayLang, useProgress } from '@zero1/runtime';
import { useShallow } from 'zustand/shallow';
import { paths } from '../../app/paths.ts';
import { pathOf, useLibraryContent, useWorlds, worldActivities } from '../../parts/activities.ts';

/** What a child could go on with. */
export interface CarryOn {
  activity: Activity;
  /** `game`: stopped in the middle of it. `path`: the next stop on a path. */
  kind: 'game' | 'path';
  /** The screen the way back leads to. */
  from?: string;
}

interface Facts {
  sessions: readonly SavedSession[];
  attempts: readonly Attempt[];
  /** Worlds in the order of the map. */
  worlds: readonly string[];
  activity(id: string): Activity | undefined;
  /** The first stop of a world that is not done yet. */
  nextIn(worldId: string): Activity | undefined;
}

const backTo = (activity: Activity) => (activity.worldId ? paths.world(activity.worldId) : undefined);

/**
 * First the game that was left in the middle, then the next stop in the world where the
 * child played last, then in any other world. Nothing for somebody who has not played yet.
 */
export function chooseCarryOn({ sessions, attempts, worlds, activity, nextIn }: Facts): CarryOn | null {
  for (const session of [...sessions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))) {
    const found = activity(session.activityId);
    if (found) return { activity: found, kind: 'game', from: backTo(found) };
  }
  if (attempts.length === 0) return null;
  const played = attempts.flatMap(({ worldId }) => worldId ?? []).reverse();
  for (const worldId of new Set([...played, ...worlds])) {
    const next = nextIn(worldId);
    if (next) return { activity: next, kind: 'path', from: paths.world(worldId) };
  }
  return null;
}

/** What the active child can go on with, or null. */
export function useCarryOn(): CarryOn | null {
  const app = useApp();
  const library = useLibraryContent();
  const lang = usePlayLang();
  const worlds = useWorlds();
  const { sessions, attempts } = useProgress(useShallow(({ sessions, attempts }) => ({ sessions, attempts })));
  const age = useActiveProfile()?.age ?? null;
  return useMemo(
    () =>
      chooseCarryOn({
        sessions,
        attempts,
        worlds: worlds.map(({ world }) => world.id),
        activity: (id) => app.workshop.activity(id) ?? library.activity(id),
        nextIn: (worldId) => pathOf(worldActivities(app, worldId, lang), attempts, age).find((stop) => stop.state === 'next')?.activity,
      }),
    [app, library, lang, worlds, sessions, attempts, age],
  );
}
