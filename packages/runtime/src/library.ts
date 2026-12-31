import {
  applyNotes,
  CORE_PACK_ID,
  EMPTY_CATALOG,
  type Activity,
  type Catalog,
  type FileRef,
  type InstalledPack,
  type Library,
  type Mission,
  type Resource,
  type ResourceNote,
  type Sequence,
  type ZeroStorage,
} from '@zero1/core';
import type { StarterFiles } from './starter.ts';

export interface AppLibrary extends Library {
  /** Rebuilds the library from what is installed and what the teacher added. */
  setContent(packs: InstalledPack[], notes: ReadonlyMap<string, ResourceNote>): void;
  /** Which installed packs contain an activity. */
  packsOf(activityId: string): string[];
  /** Which of these files are not on this device, by hash. */
  missingFiles(files: readonly FileRef[]): Promise<Set<string>>;
  /** Gives back the addresses of those files that were deleted. An address keeps its whole file in memory. */
  letGo(hashes: Iterable<string>): Promise<void>;
}

type Versioned = { id: string; version: number };

/** Packs are self-contained, so they overlap. The newest version of each item wins, and the core pack wins a tie. */
function newest<T extends Versioned>(lists: T[][]): Map<string, T> {
  const items = new Map<string, T>();
  for (const list of lists) {
    for (const item of list) {
      const known = items.get(item.id);
      if (!known || item.version > known.version) items.set(item.id, item);
    }
  }
  return items;
}

/** Lists of a catalogue are joined by id. Earlier catalogues win. */
function joinCatalogs(catalogs: Catalog[]): Catalog {
  if (catalogs.length <= 1) return catalogs[0] ?? EMPTY_CATALOG;
  const joined: Record<string, unknown> = {};
  for (const key of Object.keys(EMPTY_CATALOG) as (keyof Catalog)[]) {
    if (key === 'difficulty') {
      joined[key] = Object.assign({}, ...catalogs.map((catalog) => catalog.difficulty).reverse());
      continue;
    }
    const items = catalogs.flatMap((catalog) => catalog[key] as { id: string }[]);
    joined[key] = items.filter((item, index) => items.findIndex((other) => other.id === item.id) === index);
  }
  return joined as Catalog;
}

export function createAppLibrary(storage: ZeroStorage, starter: StarterFiles | null): AppLibrary {
  let resources = new Map<string, Resource>();
  let activities = new Map<string, Activity>();
  let sequences: Sequence[] = [];
  let missions: Mission[] = [];
  let catalog = EMPTY_CATALOG;
  let origins = new Map<string, string[]>();
  let resourceList: Resource[] = [];
  let activityList: Activity[] = [];
  let revision = 0;
  const listeners = new Set<() => void>();

  // Addresses of stored files. They stay valid until the file is deleted, because content
  // addressed by its hash never changes.
  const urls = new Map<string, string>();
  const loading = new Map<string, Promise<string>>();

  return {
    get catalog() {
      return catalog;
    },
    get revision() {
      return revision;
    },
    resources: () => resourceList,
    resource: (id) => resources.get(id),
    activities: () => activityList,
    activity: (id) => activities.get(id),
    sequences: () => sequences,
    missions: () => missions,
    packsOf: (id) => origins.get(id) ?? [],
    fileUrlNow: (file) => (starter?.has(file.hash) ? starter.url(file.hash) : urls.get(file.hash)),
    async fileUrl(file) {
      if (starter?.has(file.hash)) return starter.url(file.hash);
      const known = urls.get(file.hash) ?? loading.get(file.hash);
      if (known) return known;
      const work = storage.blobs.get(file.hash).then((blob) => {
        if (!blob) throw new Error(`The file ${file.hash.slice(0, 12)} is not on this device.`);
        const url = URL.createObjectURL(new Blob([blob.bytes], { type: blob.mime }));
        urls.set(file.hash, url);
        return url;
      });
      loading.set(file.hash, work);
      try {
        return await work;
      } finally {
        loading.delete(file.hash);
      }
    },
    fileBytes: async ({ hash }) => (await storage.blobs.get(hash)) ?? (await starter?.read(hash)),
    async missingFiles(files) {
      const missing = await storage.blobs.missing([...new Set(files.map(({ hash }) => hash))]);
      return new Set(missing.filter((hash) => !starter?.has(hash)));
    },
    async letGo(hashes) {
      for (const hash of await storage.blobs.missing([...hashes].filter((hash) => urls.has(hash)))) {
        URL.revokeObjectURL(urls.get(hash)!);
        urls.delete(hash);
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setContent(packs, notes) {
      const ordered = [...packs].sort((a, b) => Number(b.id === CORE_PACK_ID) - Number(a.id === CORE_PACK_ID) || a.id.localeCompare(b.id));
      const manifests = ordered.map((pack) => pack.manifest);
      resources = newest(manifests.map((manifest) => manifest.resources));
      for (const [id, note] of notes) {
        const resource = resources.get(id);
        if (resource) resources.set(id, applyNotes(resource, note));
      }
      activities = newest(manifests.map((manifest) => manifest.activities));
      sequences = [...newest(manifests.map((manifest) => manifest.sequences)).values()];
      missions = [...newest(manifests.map((manifest) => manifest.missions)).values()];
      catalog = joinCatalogs(manifests.flatMap((manifest) => manifest.catalog ?? []));
      origins = new Map();
      for (const manifest of manifests) for (const { id } of manifest.activities) origins.set(id, [...(origins.get(id) ?? []), manifest.id]);
      resourceList = [...resources.values()];
      activityList = [...activities.values()];
      revision += 1;
      for (const listener of Array.from(listeners)) listener();
    },
  };
}
