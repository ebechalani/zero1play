import { useMemo } from 'react';
import type { Activity, Attempt, SavedSession } from '@zero1/core';
import { useActiveProfile, useApp, usePlayLang, useProgress } from '@zero1/runtime';
import { useShallow } from 'zustand/shallow';
import { paths } from '../../app/paths.ts';
import { asGame, CLASSROOM, pathOf, useLibraryContent, useMade, useWorlds, worldActivities, type Made, type Playable } from '../../parts/activities.ts';

/** What a child could go on with. */
export interface CarryOn {
  what: Playable;
  /** `game`: stopped in the middle of it. `made`: new in the classroom. `path`: the next stop on a path. */
  why: 'game' | 'made' | 'path';
  /** The screen the way back leads to. */
  from?: string;
}

interface Facts {
  sessions: readonly SavedSession[];
  attempts: readonly Attempt[];
  /** The games, lessons and stories of the classroom, the newest first. */
  made: readonly Made[];
  /** Worlds in the order of the map. */
  worlds: readonly string[];
  activity(id: string): Activity | undefined;
  /** The first stop of a world that is not done yet. */
  nextIn(worldId: string): Activity | undefined;
}

/**
 * First what is new in the classroom, because somebody has made it for this child. Then the game that was
 * left in the middle, then the next stop in the world where the child played last, then in any other world.
 * Without a game from the classroom there is nothing for somebody who has not played yet.
 */
export function chooseCarryOn({ sessions, attempts, made, worlds, activity, nextIn }: Facts): CarryOn | null {
  const begun = [...sessions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).flatMap(({ activityId }) => {
    const left = activity(activityId);
    return left?.status === 'published' ? left : [];
  });
  const fresh = made.filter(({ isNew }) => isNew);
  const isFresh = (one: Activity) => fresh.some(({ id }) => id === one.id);
  const left = begun.find(isFresh) ?? (fresh.length === 0 ? begun[0] : undefined);
  // A game from a file may still name the island where somebody else had it. Here it stands in the classroom.
  const placeOf = (one: Activity) => (made.some(({ id }) => id === one.id) ? CLASSROOM : one.worldId);
  if (left) {
    const world = placeOf(left);
    return { what: asGame(left), why: 'game', from: world ? paths.world(world) : undefined };
  }
  if (fresh[0]) return { what: fresh[0], why: 'made', from: paths.world(CLASSROOM) };
  if (attempts.length === 0) return null;
  const played = attempts.flatMap(({ worldId }) => worldId ?? []).reverse();
  for (const worldId of new Set([...played, ...worlds])) {
    const next = nextIn(worldId);
    if (next) return { what: asGame(next), why: 'path', from: paths.world(worldId) };
  }
  return null;
}

/** What the active child can go on with, or null. */
export function useCarryOn(): CarryOn | null {
  const app = useApp();
  const library = useLibraryContent();
  const lang = usePlayLang();
  const worlds = useWorlds();
  const made = useMade();
  const { sessions, attempts } = useProgress(useShallow(({ sessions, attempts }) => ({ sessions, attempts })));
  const age = useActiveProfile()?.age ?? null;
  return useMemo(
    () =>
      chooseCarryOn({
        sessions,
        attempts,
        made,
        worlds: worlds.map(({ world }) => world.id),
        activity: (id) => app.workshop.activity(id) ?? library.activity(id),
        nextIn: (worldId) => pathOf(worldActivities(app, worldId, lang), attempts, age).find((stop) => stop.state === 'next')?.activity,
      }),
    [app, library, lang, worlds, made, sessions, attempts, age],
  );
}
