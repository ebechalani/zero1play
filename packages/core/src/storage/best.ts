import { toStorageError } from './errors.ts';
import { openIndexedDbStorage, type IndexedDbOptions } from './indexeddb.ts';
import { createMemoryStorage } from './memory.ts';
import type { ZeroStorage } from './types.ts';

export interface OpenedStorage {
  storage: ZeroStorage;
  /** False when everything is forgotten as soon as the app closes. Tell people that their work will not be kept. */
  durable: boolean;
  /** Why nothing can be kept. A StorageFullError means that freeing some space helps. */
  reason?: Error;
}

/**
 * The best storage this browser offers. Never rejects: without IndexedDB, for example
 * in a private window, children can still play, but nothing is kept.
 */
export async function openBestStorage(options?: IndexedDbOptions): Promise<OpenedStorage> {
  try {
    const storage = await openIndexedDbStorage(options);
    // Not awaited, because Firefox asks the person and the app should not wait for an
    // answer. A refusal changes nothing: the work is kept, only with less of a promise.
    storage.persist().catch(() => {});
    return { storage, durable: true };
  } catch (error) {
    return { storage: createMemoryStorage(), durable: false, reason: toStorageError(error) };
  }
}
