// Pictures that an activity uses and a device may lack, because their rights do not let them travel in files.
import { PICTURE_KINDS, resourceFiles, type InstalledPack, type Resource, type ResourceKind, type StoredBlob } from '@zero1/core';
import type { AppLibrary } from './library.ts';

export interface PackPointer {
  id: string;
  version: number;
}

/** A resource whose pictures or sounds are not on this device. */
export type MissingResource = Resource & {
  /** The pack that brings it. Null when the file did not say. */
  pack: PackPointer | null;
};

/** Finds the installed pack that has a resource, so that somebody who receives an activity without the picture knows what to install. */
export function packFinder(installed: readonly InstalledPack[]): (resource: Resource) => PackPointer | undefined {
  return ({ id, version }) => {
    const holders = installed.flatMap(({ manifest }) => {
      const item = manifest.resources.find((resource) => resource.id === id);
      return item ? [{ pack: { id: manifest.id, version: manifest.version }, isSame: item.version === version }] : [];
    });
    return (holders.find(({ isSame }) => isSame) ?? holders[0])?.pack;
  };
}

const KINDS_WITH_PICTURE: readonly ResourceKind[] = [...PICTURE_KINDS, 'background'];
/** Everything that is published as a picture has one. A copy without has lost it, because it could not be made safe. */
const hasPicture = ({ kind, image, rig }: Resource) => Boolean(image ?? rig) || !KINDS_WITH_PICTURE.includes(kind);

/**
 * Looks for copies of resources whose files are neither here nor among those that have
 * just `arrived`, and puts this device's own version in their place. Activities and stories
 * that need no change stay the same object. What this device does not have either is `missing`.
 */
export async function fillGaps<T extends { snapshots: Resource[] }>(
  items: readonly T[],
  library: AppLibrary,
  arrived: ReadonlyMap<string, StoredBlob> = new Map(),
): Promise<{ items: T[]; missing: Resource[] }> {
  const copies = items.flatMap(({ snapshots }) => snapshots);
  const own = copies.flatMap(({ id }) => library.resource(id) ?? []);
  const absent = await library.missingFiles([...copies, ...own].flatMap(resourceFiles));
  const isWhole = (resource: Resource) => hasPicture(resource) && resourceFiles(resource).every(({ hash }) => !absent.has(hash) || arrived.has(hash));

  const missing = new Map<string, Resource>();
  const fill = (copy: Resource): Resource => {
    if (isWhole(copy)) return copy;
    const mine = library.resource(copy.id);
    if (mine && isWhole(mine)) return mine;
    missing.set(copy.id, copy);
    return copy;
  };
  const filled = items.map((item) => {
    const snapshots = item.snapshots.map(fill);
    return snapshots.every((resource, index) => resource === item.snapshots[index]) ? item : { ...item, snapshots };
  });
  return { items: filled, missing: [...missing.values()] };
}
