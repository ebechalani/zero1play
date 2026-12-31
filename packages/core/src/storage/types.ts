import type {
  Activity,
  ActivityRevision,
  AlbumPicture,
  Attempt,
  InstalledPack,
  LocalCollection,
  Mime,
  Mission,
  Profile,
  ResourceNote,
  SavedSession,
  Sequence,
} from '../schema/index.ts';

/** Every document store on the device, with the shape of its documents. */
export interface StoreTypes {
  profiles: Profile;
  attempts: Attempt;
  sessions: SavedSession;
  activities: Activity;
  revisions: ActivityRevision;
  sequences: Sequence;
  missions: Mission;
  /** Packs in use, by pack id. */
  packs: InstalledPack;
  /** The previous version of each pack, kept for rollback. */
  previousPacks: InstalledPack;
  notes: ResourceNote;
  collections: LocalCollection;
  /** What children have painted. */
  pictures: AlbumPicture;
}
export type StoreName = keyof StoreTypes;

/** Fields that can be searched without reading every document. */
export const STORE_INDEXES: { [K in StoreName]: (keyof StoreTypes[K] & string)[] } = {
  profiles: [],
  attempts: ['profileId', 'activityId'],
  sessions: ['profileId'],
  activities: ['origin'],
  revisions: ['activityId'],
  sequences: [],
  missions: [],
  packs: [],
  previousPacks: [],
  notes: [],
  collections: [],
  pictures: ['profileId'],
};
export const STORE_NAMES = Object.keys(STORE_INDEXES) as StoreName[];

export interface DocStore<T extends { id: string }> {
  get(id: string): Promise<T | undefined>;
  getAll(): Promise<T[]>;
  /** Documents whose indexed `field` equals `value`. */
  findBy(field: keyof T & string, value: string): Promise<T[]>;
  put(doc: T): Promise<void>;
  putMany(docs: T[]): Promise<void>;
  delete(id: string): Promise<void>;
  deleteMany(ids: string[]): Promise<void>;
  clear(): Promise<void>;
}

export interface StoredBlob {
  bytes: Uint8Array<ArrayBuffer>;
  mime: Mime;
}

/** Files by content hash. Writing the same hash twice is harmless. */
export interface BlobStore {
  has(hash: string): Promise<boolean>;
  /** Which of these are not stored yet, in the given order. */
  missing(hashes: string[]): Promise<string[]>;
  get(hash: string): Promise<StoredBlob | undefined>;
  put(hash: string, blob: StoredBlob): Promise<void>;
  delete(hashes: string[]): Promise<void>;
  /** Hash and size of everything stored. */
  list(): Promise<{ hash: string; bytes: number }[]>;
}

export type WriteOp = {
  [K in StoreName]: { store: K; put: StoreTypes[K] } | { store: K; delete: string };
}[StoreName] | { kv: string; value: unknown };

/** A document that could not be read any more. */
export interface LostDocument {
  store: StoreName;
  id: string;
}

/**
 * The one storage interface of the app. Games, screens and sync only know this;
 * browsers use IndexedDB, installed apps can use SQLite and the file system.
 */
export interface ZeroStorage {
  readonly kind: 'indexeddb' | 'sqlite' | 'memory';
  docs<K extends StoreName>(name: K): DocStore<StoreTypes[K]>;
  readonly blobs: BlobStore;
  readonly kv: {
    get<T = unknown>(key: string): Promise<T | undefined>;
    set(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<void>;
  };
  /** Applies every change or none of them. Content updates depend on this. */
  atomic(ops: WriteOp[]): Promise<void>;
  estimate(): Promise<{ usage: number | null; quota: number | null }>;
  /** Asks the platform not to clear our data under storage pressure. */
  persist(): Promise<boolean>;
  /**
   * Removes documents that a browser has lost or damaged, and says which. One of them
   * makes every list of its store fail, so call this when reading a list has failed.
   */
  repair(): Promise<LostDocument[]>;
  /** Deletes everything: documents, files and settings. */
  erase(): Promise<void>;
  close(): Promise<void>;
}
