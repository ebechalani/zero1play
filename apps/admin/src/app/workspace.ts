// Everything the administrators edit, loaded once and kept in step with every save.
import {
  AdminError,
  ITEM_SCHEMAS,
  prepareUpload,
  zCatalog,
  type Activity,
  type AdminBackend,
  type AdminItem,
  type Catalog,
  type DifficultyItem,
  type EngineRegistry,
  type FileRef,
  type ItemData,
  type ItemKind,
  type Library,
  type Mission,
  type PublishedRelease,
  type Resource,
  type SaveInput,
  type Sequence,
} from '@zero1/core';
import { createStore, type StoreApi } from 'zustand/vanilla';

type ItemMap = ReadonlyMap<string, AdminItem>;

export interface WorkspaceState {
  items: ReadonlyMap<ItemKind, ItemMap>;
  /** Newest first. */
  releases: readonly PublishedRelease[];
}

export interface Workspace extends StoreApi<WorkspaceState> {
  readonly backend: AdminBackend;
  readonly engines: EngineRegistry;
  /** The content as the studio and the picture picker see it. Drafts are part of it. */
  readonly library: Library;
  /** Everything, or only the items of one kind, which is much quicker. */
  load(kind?: ItemKind): Promise<void>;
  loadReleases(): Promise<void>;
  item<K extends ItemKind>(kind: K, id: string): AdminItem<K> | undefined;
  all<K extends ItemKind>(kind: K): AdminItem<K>[];
  save<K extends ItemKind>(input: SaveInput<K>): Promise<AdminItem<K>>;
  /** All or nothing. */
  saveMany(inputs: SaveInput[]): Promise<AdminItem[]>;
  /**
   * Saves changes one after the other, so that somebody quick never gets in their own way.
   * `make` builds them from the items as they are by then. It is asked again when somebody
   * else was faster, so that the same change goes on top of their version.
   */
  change(make: () => SaveInput[]): Promise<AdminItem[]>;
  remove(items: readonly { kind: ItemKind; id: string }[]): Promise<void>;
  /** Brings back an earlier version, also of something that was deleted. */
  restore(kind: ItemKind, id: string, version: number): Promise<AdminItem>;
  /** Judges and cleans a file, then stores it. `removed` names what was taken out of a drawing. */
  upload(bytes: Uint8Array<ArrayBuffer>, name: string): Promise<{ file: FileRef; removed: string[] }>;
}

const CATALOG_KINDS = {
  world: 'worlds', category: 'categories', attribute: 'attributes', tag: 'tags', skill: 'skills', theme: 'themes',
  template: 'templates', curriculum: 'curriculum', reward: 'rewards', collection: 'collections', translation: 'translations',
} as const satisfies Partial<Record<ItemKind, keyof Catalog>>;
const NO_ITEMS: ItemMap = new Map();

/** Something saved by an older version of the portal gets the fields that are new since then. What cannot be read stays as it is, and the releases page tells. */
function upToDate<K extends ItemKind>(item: AdminItem<K>): AdminItem<K> {
  const { success, data } = ITEM_SCHEMAS[item.kind].safeParse(item.data);
  return success ? { ...item, data: data as ItemData<K> } : item;
}

export function createWorkspace(backend: AdminBackend, engines: EngineRegistry): Workspace {
  const store = createStore<WorkspaceState>(() => ({ items: new Map(), releases: [] }));
  const { getState, setState } = store;
  const ofKind = (kind: ItemKind) => getState().items.get(kind) ?? NO_ITEMS;

  /** Puts new versions in place, and takes out what was removed. */
  const update = (changed: readonly AdminItem[], removed: readonly { kind: ItemKind; id: string }[] = []) => {
    const items = new Map(getState().items);
    const touched = new Set([...changed, ...removed].map(({ kind }) => kind));
    for (const kind of touched) {
      const next = new Map(items.get(kind));
      for (const item of changed) if (item.kind === kind) next.set(item.id, item);
      for (const item of removed) if (item.kind === kind) next.delete(item.id);
      items.set(kind, next);
    }
    setState({ items });
  };

  let lastChange: Promise<unknown> = Promise.resolve();
  const workspace: Workspace = {
    ...store,
    backend,
    engines,
    library: libraryOf(store, backend),
    async load(wanted) {
      const before = getState().items;
      const [all, releases] = wanted ? [(await backend.list(wanted)) as AdminItem[]] : await Promise.all([backend.listAll(), backend.releases()]);
      const items = new Map<ItemKind, Map<string, AdminItem>>();
      const put = (item: AdminItem) => items.set(item.kind, (items.get(item.kind) ?? new Map<string, AdminItem>()).set(item.id, item));
      for (const item of all) {
        const known = ofKind(item.kind).get(item.id);
        // What is still the same stays the same object, so nothing on the page is drawn again for it.
        put(known?.version === item.version && known.updatedAt === item.updatedAt ? known : upToDate(item));
      }
      // What was saved or deleted while the list was on its way is newer than the list.
      for (const [kind, now] of getState().items) {
        const old = before.get(kind) ?? NO_ITEMS;
        if (now === old || (wanted && kind !== wanted)) continue;
        const loaded = (id: string) => items.get(kind)?.get(id)?.version ?? 0;
        for (const [id, item] of now) if (item.version !== old.get(id)?.version && item.version > loaded(id)) put(item);
        for (const [id, { version }] of old) if (!now.has(id) && loaded(id) <= version) items.get(kind)?.delete(id);
      }
      const kinds = wanted ? [wanted] : [...items.keys()];
      const next: [ItemKind, ItemMap][] = kinds.map((kind) => {
        const [now, loaded] = [ofKind(kind), items.get(kind) ?? NO_ITEMS];
        return [kind, now.size === loaded.size && [...loaded].every(([id, item]) => now.get(id) === item) ? now : loaded];
      });
      setState(wanted ? { items: new Map([...getState().items, ...next]) } : { items: new Map(next), releases });
    },
    loadReleases: async () => setState({ releases: await backend.releases() }),
    item: <K extends ItemKind>(kind: K, id: string) => ofKind(kind).get(id) as AdminItem<K> | undefined,
    all: <K extends ItemKind>(kind: K) => [...ofKind(kind).values()] as AdminItem<K>[],
    async save(input) {
      const item = await backend.save(input);
      update([item]);
      return item;
    },
    async saveMany(inputs) {
      const items = inputs.length > 0 ? await backend.saveMany(inputs) : [];
      update(items);
      return items;
    },
    change(make) {
      const saved = lastChange.then(async () => {
        try {
          return await workspace.saveMany(make());
        } catch (error) {
          if (!(error instanceof AdminError) || error.code !== 'conflict') throw error;
          await workspace.load();
          return workspace.saveMany(make());
        }
      });
      lastChange = saved.catch(() => {});
      return saved;
    },
    async remove(items) {
      // One after the other: whatever was removed before a failure is shown as removed.
      for (const { kind, id } of items) {
        try {
          await backend.remove(kind, id);
        } catch (error) {
          // Somebody else was faster. It is gone, as it should be.
          if (!(error instanceof AdminError) || error.code !== 'not-found') throw error;
        }
        update([], [{ kind, id }]);
      }
    },
    async restore(kind, id, version) {
      const item = upToDate(await backend.restore(kind, id, version));
      update([item]);
      return item;
    },
    async upload(bytes, name) {
      const prepared = await prepareUpload(bytes, name);
      return { file: await backend.uploadFile(prepared.bytes, prepared.file.mime, name), removed: prepared.removed };
    },
  };
  return workspace;
}

/** The items as a `Library`. Lists are rebuilt only when one of their items has changed. */
function libraryOf({ getState, subscribe }: StoreApi<WorkspaceState>, backend: AdminBackend): Library {
  const kept = new Map<string, { from: readonly unknown[]; value: unknown }>();
  const keep = <T>(key: string, from: readonly unknown[], make: () => T): T => {
    const before = kept.get(key);
    if (before && before.from.every((part, i) => part === from[i])) return before.value as T;
    const value = make();
    kept.set(key, { from, value });
    return value;
  };
  const items = (kind: ItemKind) => getState().items.get(kind) ?? NO_ITEMS;
  /** The state of an item lives beside its data. An item that did not change stays the same object, so its card is not drawn again. */
  const withState = new WeakMap<AdminItem, unknown>();
  const entry = <T>(item: AdminItem): T => {
    if (!withState.has(item)) withState.set(item, { ...item.data, status: item.status, version: item.version });
    return withState.get(item) as T;
  };
  const list = <T extends { id: string }>(kind: ItemKind) => keep(kind, [items(kind)], () => new Map([...items(kind).values()].map((item) => [item.id, entry<T>(item)])));
  const byOrder = (a: { id: string; order?: number }, b: { id: string; order?: number }) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id);

  let revision = 0;
  subscribe(() => revision++);
  return {
    get revision() {
      return revision;
    },
    get catalog() {
      const kinds = [...Object.keys(CATALOG_KINDS), 'difficulty'] as ItemKind[];
      return keep('catalog', kinds.map(items), (): Catalog => {
        const lists = Object.entries(CATALOG_KINDS).map(([kind, key]) => [key, [...items(kind as ItemKind).values()].map((item) => item.data).sort(byOrder)]);
        const difficulty = ([...items('difficulty').values()][0]?.data as DifficultyItem | undefined)?.presets ?? {};
        // Something half finished must not take the whole portal down.
        const parsed = zCatalog.safeParse({ ...Object.fromEntries(lists), difficulty });
        return parsed.success ? parsed.data : ({ ...Object.fromEntries(lists), difficulty } as Catalog);
      });
    },
    resources: () => keep('resources', [items('resource')], () => [...list<Resource>('resource').values()]),
    resource: (id) => list<Resource>('resource').get(id),
    activities: () => keep('activities', [items('activity')], () => [...list<Activity>('activity').values()]),
    activity: (id) => list<Activity>('activity').get(id),
    sequences: () => keep('sequences', [items('sequence')], () => [...list<Sequence>('sequence').values()]),
    missions: () => keep('missions', [items('mission')], () => [...list<Mission>('mission').values()]),
    fileUrl: async (file) => backend.fileUrl(file),
    fileUrlNow: (file) => backend.fileUrl(file),
    async fileBytes(file) {
      const response = await fetch(backend.fileUrl(file));
      return response.ok ? { mime: file.mime, bytes: new Uint8Array(await response.arrayBuffer()) } : undefined;
    },
    subscribe,
  };
}

/** What a list or a message calls an item. */
export function nameOf(kind: ItemKind, data: ItemData): ItemName {
  if ('title' in data) return data.title;
  if ('name' in data) return data.name;
  return kind === 'translation' && 'text' in data ? data.text : { en: data.id };
}
type ItemName = Extract<ItemData, { name: unknown }>['name'];
