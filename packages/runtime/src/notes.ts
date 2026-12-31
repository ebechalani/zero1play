// What a teacher adds to the shared library on this device: favourites, own names
// and facts, own collections. The library itself is never changed.
import { newId, nowIso, type LocalCollection, type ResourceNote, type ZeroStorage } from '@zero1/core';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { createTurns } from './turns.ts';

export interface NotesState {
  notes: ReadonlyMap<string, ResourceNote>;
  collections: LocalCollection[];
}

export interface NotesStore extends StoreApi<NotesState> {
  /** Names and attributes are added to the known ones, everything else replaces what was there. */
  annotate(resourceId: string, change: Partial<Omit<ResourceNote, 'id'>>): Promise<void>;
  toggleFavorite(resourceId: string): Promise<void>;
  /** Remembers what was used last, for the "Recent" shelf. Never rejects: that is not worth interrupting anybody. */
  touch(resourceIds: string[]): Promise<void>;
  saveCollection(collection: Partial<LocalCollection> & Pick<LocalCollection, 'name' | 'resourceIds'>): Promise<LocalCollection>;
  removeCollection(id: string): Promise<void>;
  /** Shows what another window of the app has changed. */
  refresh(): Promise<void>;
}

/** Does somebody call or describe a picture differently now? Favourites and dates do not count. */
export function hasOtherFacts(notes: NotesState['notes'], before: NotesState['notes']): boolean {
  const facts = (note?: ResourceNote) => JSON.stringify([note?.name ?? {}, note?.attributes ?? {}]);
  return [...notes.values()].some((note) => note !== before.get(note.id) && facts(note) !== facts(before.get(note.id)));
}

export async function createNotes(storage: ZeroStorage): Promise<NotesStore> {
  const read = async (): Promise<NotesState> => {
    const [notes, collections] = await Promise.all([storage.docs('notes').getAll(), storage.docs('collections').getAll()]);
    return { notes: new Map(notes.map((note) => [note.id, note])), collections };
  };
  // One change after the other, so each one starts from what the one before has saved.
  const { take: inTurn, write } = await createTurns(storage, 'notes', async () => store.setState(await read()));
  const first = await read();
  const store = createStore<NotesState>(() => first);

  const change = (ids: string[], changeOne: (note: ResourceNote) => ResourceNote) =>
    inTurn(async () => {
      const before = store.getState().notes;
      const changed = ids.map((id) => changeOne(before.get(id) ?? { id, attributes: {}, favorite: false, usedAt: null }));
      if (changed.length === 0) return;
      // Shown at once and saved behind it; a failed save puts the old state back.
      store.setState({ notes: new Map([...before, ...changed.map((note) => [note.id, note] as const)]) });
      try {
        await write(changed.map((note) => ({ store: 'notes', put: note })));
      } catch (error) {
        store.setState({ notes: before });
        throw error;
      }
    });

  const api: Omit<NotesStore, keyof StoreApi<NotesState>> = {
    annotate: (id, { name, attributes, ...others }) =>
      change([id], (note) => ({
        ...note,
        ...others,
        ...(name || note.name ? { name: { ...note.name, ...name } } : {}),
        attributes: { ...note.attributes, ...attributes },
      })),
    toggleFavorite: (id) => change([id], (note) => ({ ...note, favorite: !note.favorite })),
    async touch(ids) {
      const usedAt = nowIso();
      await change([...new Set(ids)], (note) => ({ ...note, usedAt })).catch((error: unknown) => {
        console.warn('It could not be remembered which pictures were used.', error);
      });
    },
    saveCollection: (input) =>
      inTurn(async () => {
        const collection: LocalCollection = { color: '#14B8A6', ...input, id: input.id ?? newId('set'), name: input.name.trim().slice(0, 60), updatedAt: nowIso() };
        await write([{ store: 'collections', put: collection }]);
        store.setState((state) => ({ collections: [...state.collections.filter((entry) => entry.id !== collection.id), collection] }));
        return collection;
      }),
    removeCollection: (id) =>
      inTurn(async () => {
        await write([{ store: 'collections', delete: id }]);
        store.setState((state) => ({ collections: state.collections.filter((entry) => entry.id !== id) }));
      }),
    refresh: () => inTurn(async () => {}),
  };
  return Object.assign(store, api);
}
