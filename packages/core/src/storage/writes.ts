import type { DocStore, StoreName, StoreTypes, WriteOp, ZeroStorage } from './types.ts';

type Atomic = ZeroStorage['atomic'];

/* Every write is a small atomic change. So each storage has a single write path to
   get right, and putting a list of documents is all or nothing as well. */

export function docWrites<K extends StoreName>(
  store: K,
  atomic: Atomic,
): Pick<DocStore<StoreTypes[K]>, 'put' | 'putMany' | 'delete' | 'deleteMany'> {
  const put = (doc: StoreTypes[K]) => ({ store, put: doc }) as WriteOp;
  const remove = (id: string) => ({ store, delete: id }) as WriteOp;
  return {
    put: (doc) => atomic([put(doc)]),
    putMany: (docs) => atomic(docs.map((doc) => put(doc))),
    delete: (id) => atomic([remove(id)]),
    deleteMany: (ids) => atomic(ids.map((id) => remove(id))),
  };
}

export function kvWrites(atomic: Atomic): Pick<ZeroStorage['kv'], 'set' | 'delete'> {
  return {
    set: (key, value) => atomic([{ kv: key, value }]),
    delete: (key) => atomic([{ kv: key, value: undefined }]),
  };
}
