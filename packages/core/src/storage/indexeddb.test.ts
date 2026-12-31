import 'fake-indexeddb/auto';
import { forceCloseDatabase } from 'fake-indexeddb';
import { deleteDB, openDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sha256, toBytes } from '../util/hash.ts';
import { describeStorage } from './contract.ts';
import { StorageFullError } from './errors.ts';
import { openIndexedDbStorage } from './indexeddb.ts';
import { STORE_INDEXES, STORE_NAMES, type ZeroStorage } from './types.ts';

let count = 0;
const newName = () => `storage-${++count}`;

describeStorage(
  'IndexedDB',
  async () => {
    const name = newName();
    return { open: () => openIndexedDbStorage({ name }), dispose: () => deleteDB(name) };
  },
  { survivesRestart: true },
);

describe('IndexedDB storage, inside', () => {
  let name: string;
  let storage: ZeroStorage;
  /** The connection the storage is using now. */
  let connection: () => IDBDatabase;
  beforeEach(async () => {
    name = newName();
    const open = vi.spyOn(indexedDB, 'open');
    connection = () => (open.mock.results.at(-1)!.value as IDBOpenDBRequest).result;
    storage = await openIndexedDbStorage({ name });
    await storage.kv.set('release', 1);
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await storage.close();
    await deleteDB(name);
  });

  const put = IDBObjectStore.prototype.put;
  const fail = (errorName: string) => {
    throw new DOMException('the reason', errorName);
  };

  describe('connection', () => {
    it('comes back after the browser has ended it', async () => {
      const first = connection();
      forceCloseDatabase(first as never);
      expect(await storage.kv.get('release')).toBe(1);
      expect(connection()).not.toBe(first);
    });

    it('comes back after it was closed without notice', async () => {
      connection().close();
      const answers = await Promise.all([storage.kv.get('release'), storage.docs('profiles').getAll(), storage.kv.set('release', 2)]);
      expect(answers.slice(0, 2)).toEqual([1, []]);
      expect(await storage.kv.get('release')).toBe(2);
    });

    it('does the work once more when the connection breaks in the middle of it', async () => {
      vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, ...args) {
        const request = put.apply(this, args);
        this.transaction.abort();
        return request;
      });
      await storage.atomic([{ kv: 'release', value: 2 }, { kv: 'other', value: 3 }]);
      expect([await storage.kv.get('release'), await storage.kv.get('other')]).toEqual([2, 3]);
    });

    it('steps aside for a newer version of the app, and keeps working on its database', async () => {
      const newer = await openDB(name, 99, { upgrade: (db) => void db.createObjectStore('inventions') });
      expect(await storage.kv.get('release')).toBe(1);
      await storage.kv.set('release', 2);
      expect(await newer.get('kv', 'release')).toBe(2);
      newer.close();
    });

    it('steps aside when the data is erased, and starts afresh', async () => {
      await deleteDB(name);
      expect(await storage.kv.get('release')).toBeUndefined();
      await storage.kv.set('release', 5);
      expect(await storage.kv.get('release')).toBe(5);
    });

    it('tries again when it could not connect the last time', async () => {
      forceCloseDatabase(connection() as never);
      vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => fail('SecurityError'));
      await expect(storage.kv.get('release')).rejects.toMatchObject({ name: 'SecurityError' });
      expect(await storage.kv.get('release')).toBe(1);
    });

    it('stays closed once the app has closed it', async () => {
      await storage.close();
      await expect(storage.kv.get('release')).rejects.toThrow('closed');
      await expect(storage.kv.set('release', 2)).rejects.toThrow('closed');
    });
  });

  it('brings a database of the first version up to date', async () => {
    // The stores and indexes that version 1 has put on people's devices. When this test
    // fails after a change to STORE_INDEXES, do not edit the list: add an upgrade step.
    const version1 = {
      profiles: [], attempts: ['profileId', 'activityId'], sessions: ['profileId'], activities: ['origin'], revisions: ['activityId'],
      sequences: [], missions: [], packs: [], previousPacks: [], notes: [], collections: [],
    };
    const old = newName();
    const db = await openDB(old, 1, {
      upgrade: (created) => {
        for (const [store, fields] of Object.entries(version1)) {
          const target = created.createObjectStore(store, { keyPath: 'id' });
          for (const field of fields) target.createIndex(field, field);
        }
        created.createObjectStore('kv');
        created.createObjectStore('files', { keyPath: 'hash' });
        created.createObjectStore('fileData');
      },
    });
    await db.put('kv', 'kept', 'work');
    await db.put('profiles', { id: 'maya', name: 'Maya' });
    await db.put('attempts', { id: 'a', profileId: 'maya', activityId: 'farm' });
    db.close();

    const upgraded = await openIndexedDbStorage({ name: old });
    expect(await upgraded.kv.get('work')).toBe('kept');
    expect(await upgraded.docs('profiles').getAll()).toEqual([{ id: 'maya', name: 'Maya' }]);
    expect(await upgraded.docs('attempts').findBy('profileId', 'maya')).toHaveLength(1);
    // The album came with version 2.
    await upgraded.docs('pictures').put({ id: 'p', profileId: 'maya' } as never);
    expect(await upgraded.docs('pictures').findBy('profileId', 'maya')).toHaveLength(1);
    const stores = connection().transaction(STORE_NAMES);
    for (const store of STORE_NAMES) expect([...stores.objectStore(store).indexNames]).toEqual([...STORE_INDEXES[store]].sort());
    await upgraded.close();
    await deleteDB(old);
  });

  describe('failures', () => {
    /** A put that works. Right after it, the browser finds that the disk is full. */
    function putAndFill(this: IDBObjectStore, ...args: Parameters<typeof put>) {
      const request = put.apply(this, args);
      const tx = this.transaction as unknown as { _abort(errorName: string): void };
      request.addEventListener('success', () => tx._abort('QuotaExceededError'));
      return request;
    }

    it.each([
      ['at once', [() => fail('QuotaExceededError')]],
      ['while others are still waiting', [putAndFill]],
      ['at the very end', [put, putAndFill]],
    ])('says so when there is no room left: %s', async (_when, puts) => {
      const spy = vi.spyOn(IDBObjectStore.prototype, 'put');
      for (const implementation of puts) spy.mockImplementationOnce(implementation);
      await expect(storage.atomic([{ kv: 'release', value: 2 }, { kv: 'other', value: 3 }])).rejects.toThrow(StorageFullError);
      expect([await storage.kv.get('release'), await storage.kv.get('other')]).toEqual([1, undefined]);
    });

    it('passes on every other failure, and a broken connection that stays broken', async () => {
      const spy = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => fail('DataError'));
      await expect(storage.kv.set('release', 2)).rejects.toMatchObject({ name: 'DataError' });
      expect(spy).toHaveBeenCalledTimes(1);
      spy.mockImplementation(() => fail('UnknownError'));
      await expect(storage.kv.set('release', 2)).rejects.toMatchObject({ name: 'UnknownError', message: 'the reason' });
      expect(spy).toHaveBeenCalledTimes(1 + 3);
      expect(await storage.kv.get('release')).toBe(1);
    });

    /** Makes the next request of this kind succeed with the given answer. */
    function answerOnce(target: object, method: 'get' | 'getAll', answer: unknown) {
      const methods = target as Record<string, (...args: unknown[]) => IDBRequest>;
      const original = methods[method];
      vi.spyOn(methods, method).mockImplementationOnce(function (this: unknown, ...args) {
        const request = original.apply(this, args);
        request.addEventListener('success', () => Object.defineProperty(request, 'result', { value: answer }));
        return request;
      });
    }

    it('says so when a document was damaged, which Chrome itself does not', async () => {
      const attempts = storage.docs('attempts');
      const damaged = { name: 'NotReadableError', message: expect.stringContaining('attempts') };
      answerOnce(IDBObjectStore.prototype, 'get', null);
      await expect(attempts.get('1')).rejects.toMatchObject(damaged);
      answerOnce(IDBObjectStore.prototype, 'getAll', [null]);
      await expect(attempts.getAll()).rejects.toMatchObject(damaged);
      answerOnce(IDBObjectStore.prototype, 'getAll', [null]);
      await expect(attempts.findBy('engineId', 'memory')).rejects.toMatchObject(damaged);
      answerOnce(IDBIndex.prototype, 'getAll', [null]);
      await expect(attempts.findBy('profileId', 'maya')).rejects.toMatchObject(damaged);
      expect(await attempts.getAll()).toEqual([]);
    });

    describe('repair', () => {
      const get = IDBObjectStore.prototype.get;
      const note = (id: string) => ({ id, attributes: {}, favorite: true, usedAt: null });
      /** Reading these documents fails, every time. */
      const damage = (...ids: string[]) =>
        vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementation(function (this: IDBObjectStore, id) {
          return ids.includes(id as string) ? fail('DataError') : get.call(this, id);
        });
      beforeEach(() => storage.docs('notes').putMany([note('cow'), note('hen'), note('sheep')]));

      it('removes the documents that are lost, and keeps the others', async () => {
        damage('hen');
        expect(await storage.repair()).toEqual([{ store: 'notes', id: 'hen' }]);
        expect((await storage.docs('notes').getAll()).map(({ id }) => id)).toEqual(['cow', 'sheep']);
      });

      it('gives every document a second chance', async () => {
        vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementationOnce(() => fail('NotReadableError'));
        expect(await storage.repair()).toEqual([]);
        expect(await storage.docs('notes').getAll()).toHaveLength(3);
      });

      it('removes nothing when the storage itself is the problem', async () => {
        damage('cow', 'hen', 'sheep');
        vi.spyOn(IDBObjectStore.prototype, 'count').mockImplementation(() => fail('DataError'));
        await expect(storage.repair()).rejects.toMatchObject({ name: 'DataError' });
        vi.restoreAllMocks();
        expect(await storage.docs('notes').getAll()).toHaveLength(3);
      });
    });

    it('says right at the start that the browser does not allow it', async () => {
      vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => fail('SecurityError'));
      await expect(openIndexedDbStorage({ name })).rejects.toMatchObject({ name: 'SecurityError' });
    });
  });

  describe('files', () => {
    const bytes = toBytes(new TextEncoder().encode('apple'));
    let hash: string;
    beforeEach(async () => {
      hash = await sha256(bytes);
      await storage.blobs.put(hash, { bytes, mime: 'image/png' });
    });

    it('checks hundreds of files in one transaction, and never loads their contents for it', async () => {
      const transaction = vi.spyOn(IDBDatabase.prototype, 'transaction');
      const unknown = Array.from({ length: 500 }, (_, i) => i.toString(16).padStart(64, '0'));
      expect(await storage.blobs.missing([hash, ...unknown])).toEqual(unknown);
      expect(await storage.blobs.has(hash)).toBe(true);
      expect(await storage.blobs.list()).toEqual([{ hash, bytes: 5 }]);
      expect(transaction.mock.calls.map(([stores]) => stores)).toEqual([['files'], ['files'], ['files', 'fileData']]);
    });

    it('counts a file as missing when the browser has lost its contents', async () => {
      // Chrome answers with null when the file behind a larger value was damaged.
      const db = await openDB(name);
      await db.put('fileData', null, hash);
      expect(await storage.blobs.get(hash)).toBeUndefined();
      expect(await storage.blobs.has(hash)).toBe(false);
      expect(await storage.blobs.missing([hash])).toEqual([hash]);

      await storage.blobs.put(hash, { bytes, mime: 'image/png' });
      expect((await storage.blobs.get(hash))?.bytes).toEqual(bytes);
      expect(await storage.blobs.missing([hash])).toEqual([]);
      db.close();
    });

    it('does not throw a file away that could not be read just once', async () => {
      vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementationOnce(() => fail('NotReadableError'));
      expect(await storage.blobs.get(hash)).toBeUndefined();
      expect(await storage.blobs.missing([hash])).toEqual([hash]);
      expect(await storage.blobs.get(hash)).toEqual({ bytes, mime: 'image/png' });
      // It still takes room, so whoever tidies up has to find it.
      expect(await storage.blobs.list()).toEqual([{ hash, bytes: 0 }]);
      await storage.blobs.delete([hash]);
      expect([await storage.blobs.get(hash), await storage.blobs.list()]).toEqual([undefined, []]);
    });

    it('does not mistake a storage that cannot be used for a missing file', async () => {
      vi.spyOn(indexedDB, 'open').mockImplementation(() => fail('UnknownError'));
      forceCloseDatabase(connection() as never);
      await expect(storage.blobs.get(hash)).rejects.toMatchObject({ name: 'UnknownError' });
      vi.restoreAllMocks();
      expect((await storage.blobs.get(hash))?.bytes).toEqual(bytes);
    });
  });
});
