import type { Activity, Catalog, FileRef, Library, Mission, Resource } from '@zero1/core';
import { addressOf, DEMO_CATALOG, DEMO_IDS, resourceFor } from './demoContent.ts';

export interface DemoLibraryOptions {
  catalog?: Catalog;
  activities?: Activity[];
  missions?: Mission[];
}

/** A resource kept in memory, with the few things a test wants to change while it runs. */
export interface DemoLibrary extends Library {
  /** Adds a resource or replaces the one with the same id. Everything that shows it renders again. */
  put(resource: Resource): void;
  remove(id: string): void;
}

/**
 * Content for demos and tests. Ids are enough for pictures that the workbench
 * serves at `/art/objects/<id>.svg` and `/art/backgrounds/<id>.svg`. Complete
 * resources can be mixed in, for example with files from `demoFile(url)`.
 */
export function createDemoLibrary(items: readonly (string | Resource)[] = DEMO_IDS, { catalog = DEMO_CATALOG, activities = [], missions = [] }: DemoLibraryOptions = {}): DemoLibrary {
  const resources = new Map(items.map((item) => (typeof item === 'string' ? resourceFor(item) : item)).map((resource) => [resource.id, resource]));
  const listeners = new Set<() => void>();
  let revision = 1;
  const changed = () => {
    revision++;
    for (const listener of listeners) listener();
  };
  const fileUrl = async (file: FileRef) => {
    const url = addressOf(file);
    if (!url) throw new Error('This demo file does not exist.');
    return url;
  };
  return {
    catalog,
    get revision() {
      return revision;
    },
    resources: () => [...resources.values()],
    resource: (id) => resources.get(id),
    activities: () => activities,
    activity: (id) => activities.find((activity) => activity.id === id),
    sequences: () => [],
    missions: () => missions,
    fileUrl,
    fileUrlNow: addressOf,
    async fileBytes(file) {
      const response = await fetch(await fileUrl(file));
      return { mime: file.mime, bytes: new Uint8Array(await response.arrayBuffer()) };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    put(resource) {
      resources.set(resource.id, resource);
      changed();
    },
    remove(id) {
      resources.delete(id);
      changed();
    },
  };
}
