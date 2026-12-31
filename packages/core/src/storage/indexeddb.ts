import { connect, FILE_DATA, FILES, KV } from './indexeddb-connection.ts';
import { plainCopy } from './plain.ts';
import {
  STORE_INDEXES,
  STORE_NAMES,
  type BlobStore,
  type DocStore,
  type LostDocument,
  type StoreName,
  type StoreTypes,
  type WriteOp,
  type ZeroStorage,
} from './types.ts';
import { docWrites, kvWrites } from './writes.ts';

export interface IndexedDbOptions {
  /** Storages with different names know nothing of each other. */
  name?: string;
}

/** Keeps everything in the browser. Rejects when the browser does not allow it. */
export async function openIndexedDbStorage({ name = 'zero1play' }: IndexedDbOptions = {}): Promise<ZeroStorage> {
  const db = connect(name);
  // Connect right away: a browser that refuses should say so here, not at the first save.
  await db.read([KV], async () => {});

  const atomic = async (ops: WriteOp[]) => {
    const changes = plainCopy(ops);
    if (changes.length === 0) return;
    const stores = new Set(changes.map((op) => ('kv' in op ? KV : op.store)));
    await db.write([...stores], (tx) =>
      Promise.all(
        // An invalid document makes `put` throw at once. In an async function that is a
        // rejection like any other, so no request is left without somebody listening.
        changes.map(async (op) => {
          if ('kv' in op) await (op.value === undefined ? tx.objectStore(KV).delete(op.kv) : tx.objectStore(KV).put(op.value, op.kv));
          else if ('put' in op) await tx.objectStore(op.store).put(op.put);
          else await tx.objectStore(op.store).delete(op.delete);
        }),
      ),
    );
  };

  function docs<K extends StoreName>(store: K): DocStore<StoreTypes[K]> {
    type Doc = StoreTypes[K];
    // Chrome rejects when a larger document is gone, but answers null when its contents were
    // damaged. A list that quietly lacks a document could cost somebody the files it mentions.
    const intact = (doc: Doc): Doc => {
      if (doc === null) throw new DOMException(`A document in "${store}" is damaged`, 'NotReadableError');
      return doc;
    };
    const getAll = async (): Promise<Doc[]> => (await db.read([store], (tx) => tx.objectStore(store).getAll())).map(intact);
    return {
      ...docWrites(store, atomic),
      get: async (id) => intact(await db.read([store], (tx) => tx.objectStore(store).get(id))),
      getAll,
      findBy: async (field, value) => {
        if (!STORE_INDEXES[store].includes(field)) return (await getAll()).filter((doc) => doc[field] === value);
        return (await db.read([store], (tx) => tx.objectStore(store).index(field).getAll(value))).map(intact);
      },
      clear: () => db.write([store], (tx) => tx.objectStore(store).clear()),
    };
  }

  const blobs: BlobStore = {
    has: async (hash) => (await db.read([FILES], (tx) => tx.objectStore(FILES).count(hash))) > 0,
    missing: async (hashes) => {
      // One request for all keys is much faster than one request per hash.
      const stored = new Set(await db.read([FILES], (tx) => tx.objectStore(FILES).getAllKeys()));
      return hashes.filter((hash) => !stored.has(hash));
    },
    get: async (hash) => {
      const file = await db.read([FILE_DATA], (tx) => tx.objectStore(FILE_DATA).get(hash)).catch(() => null);
      if (file) return { bytes: new Uint8Array(file.data), mime: file.mime };
      // Stored, but unreadable: a power cut or a full disk can cost a browser the contents of
      // a file. Taken off the list it counts as missing, so it can be downloaded again.
      if (file === null) await db.write([FILES], (tx) => tx.objectStore(FILES).delete(hash));
      return undefined;
    },
    put: async (hash, { bytes, mime }) => {
      // An ArrayBuffer and not a Blob: Safari has a history of losing those. Copied when
      // `bytes` is only a part of a larger buffer, which would be stored as a whole.
      const data = bytes.byteLength === bytes.buffer.byteLength ? bytes.buffer : bytes.slice().buffer;
      await db.write([FILES, FILE_DATA], (tx) =>
        Promise.all([tx.objectStore(FILES).put({ hash, bytes: bytes.byteLength }), tx.objectStore(FILE_DATA).put({ mime, data }, hash)]),
      );
    },
    delete: async (hashes) => {
      await db.write([FILES, FILE_DATA], (tx) =>
        Promise.all(hashes.flatMap((hash) => [tx.objectStore(FILES).delete(hash), tx.objectStore(FILE_DATA).delete(hash)])),
      );
    },
    list: () =>
      db.read([FILES, FILE_DATA], async (tx) => {
        const [files, stored] = await Promise.all([tx.objectStore(FILES).getAll(), tx.objectStore(FILE_DATA).getAllKeys()]);
        // Contents that could not be read once are no longer in `files`. They are still there and take room, so whoever tidies up has to find them.
        const known = new Set(files.map(({ hash }) => hash));
        return [...files, ...stored.flatMap((hash) => (known.has(hash) ? [] : { hash, bytes: 0 }))];
      }),
  };

  return {
    kind: 'indexeddb',
    docs,
    blobs,
    kv: {
      ...kvWrites(atomic),
      get: (key) => db.read([KV], (tx) => tx.objectStore(KV).get(key)),
    },
    atomic,
    estimate: async () => {
      const { usage = null, quota = null } = (await navigator.storage?.estimate?.()) ?? {};
      return { usage, quota };
    },
    persist: async () => (await navigator.storage?.persist?.()) ?? false,
    repair: async () => {
      const lost: LostDocument[] = [];
      for (const store of STORE_NAMES) {
        const ids = (await db.read([store], (tx) => tx.objectStore(store).getAllKeys())) as string[];
        // One by one, because the first failure ends its transaction.
        const isReadable = (id: string) => docs(store).get(id).then(() => true, () => false);
        for (const id of ids) if (!(await isReadable(id)) && !(await isReadable(id))) lost.push({ store, id });
      }
      if (lost.length === 0) return lost;
      // Were these documents the problem, or the whole storage? This throws when nothing can be read.
      await db.read([KV], (tx) => tx.objectStore(KV).count());
      await atomic(lost.map(({ store, id }) => ({ store, delete: id }) as WriteOp));
      return lost;
    },
    erase: () => {
      const stores = [...STORE_NAMES, KV, FILES, FILE_DATA];
      return db.write(stores, (tx) => Promise.all(stores.map((store) => tx.objectStore(store).clear())));
    },
    close: db.close,
  };
}
