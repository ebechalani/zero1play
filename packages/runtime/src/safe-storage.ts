// The storage as the app uses it: it gets over damage, and it falls silent once everything is erased.
import type { DocStore, LostDocument, StoreName, StoreTypes, ZeroStorage } from '@zero1/core';

/**
 * One document that a browser has lost makes every list it is in fail. That must never
 * keep a child from playing, so it is removed and the rest is read once more.
 */
export function withRepair(storage: ZeroStorage, onLost: (documents: LostDocument[]) => void): ZeroStorage {
  let repairing: Promise<void> | null = null;
  const repair = () =>
    (repairing ??= storage
      .repair()
      .then(onLost)
      .finally(() => (repairing = null)));
  const reading =
    <A extends unknown[], R>(read: (...args: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      try {
        return await read(...args);
      } catch (error) {
        console.error('Something on this device could not be read.', error);
        await repair();
        return read(...args);
      }
    };

  return {
    ...storage,
    docs<K extends StoreName>(name: K): DocStore<StoreTypes[K]> {
      const docs = storage.docs(name);
      return { ...docs, get: reading(docs.get), getAll: reading(docs.getAll), findBy: reading(docs.findBy) };
    },
    kv: {
      ...storage.kv,
      async get<T>(key: string): Promise<T | undefined> {
        const read = () => storage.kv.get<T>(key);
        // A value that is gone counts as never saved. Whoever reads one has an answer to that.
        return read().catch(read).catch((error: unknown) => {
          console.error(`"${key}" could not be read.`, error);
          return undefined;
        });
      },
    },
  };
}

/**
 * Erasing shuts out everybody else. Otherwise a download or a game that is still under
 * way would leave something behind in the moment before the app starts again.
 */
export function withGate(storage: ZeroStorage): ZeroStorage {
  let shut: Promise<void> | null = null;
  const underWay = new Set<Promise<unknown>>();
  const writing =
    <A extends unknown[], R>(write: (...args: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      while (shut) await shut;
      const work = write(...args);
      underWay.add(work);
      try {
        return await work;
      } finally {
        underWay.delete(work);
      }
    };
  const { blobs, kv } = storage;

  return {
    ...storage,
    docs<K extends StoreName>(name: K): DocStore<StoreTypes[K]> {
      const docs = storage.docs(name);
      return {
        ...docs,
        put: writing(docs.put),
        putMany: writing(docs.putMany),
        delete: writing(docs.delete),
        deleteMany: writing(docs.deleteMany),
        clear: writing(docs.clear),
      };
    },
    blobs: { ...blobs, put: writing(blobs.put), delete: writing(blobs.delete) },
    kv: { ...kv, set: writing(kv.set), delete: writing(kv.delete) },
    atomic: writing(storage.atomic),
    async erase() {
      let reopen = () => {};
      shut = new Promise((resolve) => (reopen = resolve));
      try {
        await Promise.allSettled(underWay);
        // The gate stays shut afterwards. Whoever waits there belongs to an app that is about to close.
        await storage.erase();
      } catch (error) {
        shut = null;
        reopen();
        throw error;
      }
    },
  };
}
