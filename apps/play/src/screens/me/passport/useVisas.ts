import { useMemo } from 'react';
import { certificateWay, type CertificateWay, type World } from '@zero1/core';
import { useActiveProfile, useApp, usePlayLang, useProgress } from '@zero1/runtime';
import { CLASSROOM, useWorlds, worldActivities } from '../../../parts/activities.ts';

/** What the passport knows about a world. */
export interface Visa {
  world: World;
  /** Finished games, out of all games. */
  done: number;
  count: number;
  visited: boolean;
  firstVisit: string | null;
  /** Null for a world that gives none. */
  certificate: { way: CertificateWay; /** Null while it is still on its way. */ earnedAt: string | null } | null;
  sealed: boolean;
}

/** Every world of the map that somebody can visit, in its order. */
export function useVisas(): Visa[] {
  const app = useApp();
  const lang = usePlayLang();
  const worlds = useWorlds();
  const attempts = useProgress((state) => state.attempts);
  const won = useActiveProfile()?.certificates;
  return useMemo(() => {
    return worlds.flatMap(({ world, done, count }) => {
      const activities = worldActivities(app, world.id, lang);
      const ids = new Set(activities.map((activity) => activity.id));
      const visits = attempts.filter((play) => play.worldId === world.id || ids.has(play.activityId)).map((play) => play.startedAt);
      const firstVisit = visits.reduce<string | null>((first, visit) => (first === null || visit < first ? visit : first), null);
      const earnedAt = won?.find((certificate) => certificate.worldId === world.id)?.earnedAt ?? null;
      // The games of the classroom come and go with the lessons, so there is no end of it to celebrate.
      const way = world.id === CLASSROOM ? null : (certificateWay(activities) ?? (earnedAt === null ? null : 'games'));
      if (count === 0 && firstVisit === null && earnedAt === null) return [];
      return [{ world, done, count, visited: firstVisit !== null || earnedAt !== null, firstVisit, certificate: way && { way, earnedAt }, sealed: earnedAt !== null }];
    });
  }, [app, lang, worlds, attempts, won]);
}
