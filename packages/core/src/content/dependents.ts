import type { InstalledPack, PackManifest } from '../schema/index.ts';
import type { ZeroStorage } from '../storage/types.ts';
import type { PackDependents } from './types.ts';

/** Finds saved work that uses something which only this pack brings. */
export async function findDependents(storage: ZeroStorage, packId: string, installed: InstalledPack[]): Promise<PackDependents> {
  /** Ids that disappear together with the pack. */
  const onlyThere = (list: (manifest: PackManifest) => { id: string }[]) => {
    const elsewhere = new Set(installed.flatMap(({ id, manifest }) => (id === packId ? [] : list(manifest).map((item) => item.id))));
    const there = installed.flatMap(({ id, manifest }) => (id === packId ? list(manifest).map((item) => item.id) : []));
    return new Set(there.filter((id) => !elsewhere.has(id)));
  };
  const resources = onlyThere((manifest) => manifest.resources);
  const lost = onlyThere((manifest) => manifest.activities);
  const [saved, lessons] = await Promise.all([storage.docs('activities').getAll(), storage.docs('sequences').getAll()]);
  const activities = saved.filter(({ scene, config, snapshots }) => mentions([scene, config, snapshots.map(({ id }) => id)], resources));
  for (const { id } of activities) lost.add(id);
  return { activities, sequences: lessons.filter(({ steps }) => steps.some(({ activityId }) => lost.has(activityId))) };
}

/** The form of a configuration is only known to its engine. That it names resources by their id is true for all of them. */
function mentions(content: unknown, ids: ReadonlySet<string>): boolean {
  if (typeof content === 'string') return ids.has(content);
  return content !== null && typeof content === 'object' && Object.values(content).some((item) => mentions(item, ids));
}
