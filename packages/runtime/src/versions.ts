// Earlier states of a teacher's activity, to come back to.
import type { Activity, ActivityRevision, WriteOp, ZeroStorage } from '@zero1/core';

/** Versions kept per activity. */
const MAX_VERSIONS = 20;
/** The studio saves after every change. States closer together than this are steps on the way to a version, not versions. */
const VERSION_EVERY_MS = 10 * 60_000;

/** In both directions, because the clock of a device can be wrong and corrected. */
const areClose = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) < VERSION_EVERY_MS;

export interface Versions {
  /** Newest first. */
  of(activityId: string): Promise<ActivityRevision[]>;
  /**
   * What has to be written so that a state can be brought back after the next save.
   * Nothing when it was only a step. The first state, and one with a label, always counts.
   */
  keep(before: Activity, now: string, options?: { label?: string; always?: boolean }): Promise<WriteOp[]>;
}

export function createVersions(storage: ZeroStorage): Versions {
  /** When a version was made last, by activity. After a restart, the time of its state has to do. */
  const lastMade = new Map<string, string>();
  const of = async (activityId: string) =>
    (await storage.docs('revisions').findBy('activityId', activityId)).sort((a, b) => b.activity.version - a.activity.version);

  return {
    of,
    async keep(before, now, { label = '', always = label !== '' } = {}) {
      const { id } = before;
      const isStep = () => !always && lastMade.has(id) && areClose(now, before.updatedAt) && areClose(now, lastMade.get(id)!);
      if (isStep()) return [];
      const older = await of(id);
      if (!lastMade.has(id) && older.length > 0) {
        lastMade.set(id, older[0].savedAt);
        if (isStep()) return [];
      }
      lastMade.set(id, now);
      return [
        { store: 'revisions', put: { id: `${id}:${before.version}`, activityId: id, savedAt: before.updatedAt, label, activity: before } },
        ...older.slice(MAX_VERSIONS - 1).map((revision): WriteOp => ({ store: 'revisions', delete: revision.id })),
      ];
    },
  };
}
