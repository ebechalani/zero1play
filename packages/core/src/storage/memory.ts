import { plainCopy } from './plain.ts';
import { STORE_NAMES, type BlobStore, type DocStore, type StoredBlob, type StoreName } from './types.ts';
import type { StoreTypes, WriteOp, ZeroStorage } from './types.ts';
import { docWrites, kvWrites } from './writes.ts';

/** Keeps everything in memory: used for content previews, in tests, and when a browser refuses to store anything. */
export function createMemoryStorage(): ZeroStorage {
  const stores = new Map<StoreName, Map<string, { id: string }>>(STORE_NAMES.map((name) => [name, new Map()]));
  const keys = new Map<string, unknown>();
  const files = new Map<string, StoredBlob>();
  const copyFile = ({ bytes, mime }: StoredBlob): StoredBlob => ({ bytes: bytes.slice(), mime });

  const atomic = async (ops: WriteOp[]) => {
    // Everything that can go wrong comes first, before anything has been written.
    const changes = plainCopy(ops);
    if (changes.some((op) => 'put' in op && typeof op.put.id !== 'string')) throw new TypeError('A document needs an id');
    for (const op of changes) {
      if ('kv' in op) keys.set(op.kv, op.value);
      else if ('put' in op) stores.get(op.store)!.set(op.put.id, op.put);
      else stores.get(op.store)!.delete(op.delete);
    }
  };

  function docs<K extends StoreName>(name: K): DocStore<StoreTypes[K]> {
    type Doc = StoreTypes[K];
    const map = stores.get(name) as unknown as Map<string, Doc>;
    // The databases answer in the order of the ids, so this does too.
    const sorted = () => [...map.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
    return {
      ...docWrites(name, atomic),
      get: async (id) => plainCopy(map.get(id)),
      getAll: async () => plainCopy(sorted()),
      findBy: async (field, value) => plainCopy(sorted().filter((doc) => doc[field] === value)),
      clear: async () => map.clear(),
    };
  }

  const blobs: BlobStore = {
    has: async (hash) => files.has(hash),
    missing: async (hashes) => hashes.filter((hash) => !files.has(hash)),
    get: async (hash) => {
      const file = files.get(hash);
      return file && copyFile(file);
    },
    put: async (hash, blob) => void files.set(hash, copyFile(blob)),
    delete: async (hashes) => hashes.forEach((hash) => files.delete(hash)),
    list: async () => [...files].map(([hash, blob]) => ({ hash, bytes: blob.bytes.byteLength })),
  };

  return {
    kind: 'memory',
    docs,
    blobs,
    kv: {
      ...kvWrites(atomic),
      get: async <T,>(key: string) => plainCopy(keys.get(key)) as T | undefined,
    },
    atomic,
    estimate: async () => ({ usage: [...files.values()].reduce((sum, blob) => sum + blob.bytes.byteLength, 0), quota: null }),
    // Nothing here outlives the app, so there is nothing to promise.
    persist: async () => false,
    repair: async () => [],
    erase: async () => {
      for (const store of stores.values()) store.clear();
      keys.clear();
      files.clear();
    },
    close: async () => {},
  };
}
