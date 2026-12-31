import { openDB, type IDBPDatabase, type IDBPTransaction } from 'idb';
import { toStorageError } from './errors.ts';
import { STORE_INDEXES, STORE_NAMES } from './types.ts';

export const KV = 'kv';
/** The list of files: `{ hash, bytes }`, where `bytes` is the size. */
export const FILES = 'files';
/** Their contents by hash: `{ mime, data }`. Apart, so that going through the list never loads them. */
export const FILE_DATA = 'fileData';

type Database = IDBPDatabase<unknown>;
type Transaction<Mode extends IDBTransactionMode> = IDBPTransaction<unknown, string[], Mode>;
type Upgrade = (db: Database, tx: Transaction<'versionchange'>) => void;

const createMissingStores: Upgrade = (db, tx) => {
  const has = (name: string) => db.objectStoreNames.contains(name);
  for (const name of STORE_NAMES) {
    const store = has(name) ? tx.objectStore(name) : db.createObjectStore(name, { keyPath: 'id' });
    for (const field of STORE_INDEXES[name]) if (!store.indexNames.contains(field)) store.createIndex(field, field);
  }
  if (!has(KV)) db.createObjectStore(KV);
  if (!has(FILES)) db.createObjectStore(FILES, { keyPath: 'hash' });
  if (!has(FILE_DATA)) db.createObjectStore(FILE_DATA);
};

/**
 * What each version of the database changed, oldest first. The number of steps is
 * the version. Released steps have already run on people's devices, so they are
 * never edited: a change is a new step at the end. After adding a store or an index
 * to STORE_INDEXES, that step is `createMissingStores` once more.
 *
 * Steps only ever add. An older version of the app, in another tab or after a
 * rollback, keeps working on a database that a newer one has upgraded.
 */
const UPGRADES: Upgrade[] = [
  createMissingStores,
  // The album of the children: `pictures`.
  createMissingStores,
];

async function openDatabase(name: string, onLost: () => void): Promise<Database> {
  const open = (version?: number) =>
    openDB(name, version, {
      upgrade: (db, oldVersion, _newVersion, tx) => UPGRADES.slice(oldVersion).forEach((step) => step(db, tx)),
      // Another tab wants to upgrade or delete the database. Let it, and connect again when needed.
      blocking: (_currentVersion, _blockedVersion, event) => {
        (event.target as IDBDatabase).close();
        onLost();
      },
      terminated: onLost,
    });
  try {
    return await open(UPGRADES.length);
  } catch (error) {
    // Upgraded by a newer version of the app: take the database as it is.
    if (nameOf(error) === 'VersionError') return open();
    throw error;
  }
}

/** Everything `work` changes in a transaction is kept, or nothing is. */
async function runTransaction<Mode extends 'readonly' | 'readwrite', T>(
  db: Database,
  stores: string[],
  mode: Mode,
  work: (tx: Transaction<Mode>) => Promise<T>,
): Promise<T> {
  // Browsers may call a change finished before it has reached the disk. When we tell
  // a teacher that the work is saved, it has to survive a power cut.
  const tx = db.transaction(stores, mode, { durability: 'strict' });
  // A failure is reported below. Without this it would be reported a second time, as unhandled.
  tx.done.catch(() => {});
  try {
    const result = await work(tx);
    // A reader already has its answer. A writer only knows now whether everything was kept.
    if (mode === 'readwrite') await tx.done;
    return result;
  } catch (error) {
    // The transaction knows the reason, for example a full disk, when its requests only know that they were aborted.
    const reason = tx.error ?? error;
    try {
      tx.abort();
    } catch {
      // It has already ended.
    }
    throw reason;
  }
}

/**
 * What browsers say when the connection broke, for example because the system
 * reclaimed memory while the app was in the background.
 */
const CONNECTION_LOST = ['InvalidStateError', 'UnknownError', 'AbortError'];
/** Chrome also ends the first new connection when somebody has just erased the data of the site. */
const ATTEMPTS = 3;

const nameOf = (error: unknown) => (error instanceof Error ? error.name : '');

export interface Connection {
  read<T>(stores: string[], work: (tx: Transaction<'readonly'>) => Promise<T>): Promise<T>;
  write(stores: string[], work: (tx: Transaction<'readwrite'>) => Promise<unknown>): Promise<void>;
  close(): Promise<void>;
}

/** A connection that comes back: when the browser closes it, the next call opens a new one. */
export function connect(name: string): Connection {
  let current: Promise<Database> | undefined;
  let closed = false;

  const forget = (connection: Promise<Database>) => {
    if (current === connection) current = undefined;
  };

  function database(): Promise<Database> {
    if (closed) return Promise.reject(new Error('This storage has been closed'));
    if (current) return current;
    const connection = openDatabase(name, () => forget(connection));
    connection.catch(() => forget(connection));
    current = connection;
    return connection;
  }

  async function transact<Mode extends 'readonly' | 'readwrite', T>(
    stores: string[],
    mode: Mode,
    work: (tx: Transaction<Mode>) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      const connection = database();
      try {
        return await runTransaction(await connection, stores, mode, work);
      } catch (error) {
        if (attempt === ATTEMPTS || !CONNECTION_LOST.includes(nameOf(error))) throw toStorageError(error);
        // Nothing was kept, so the same work can safely be done again on a new connection.
        forget(connection);
        connection.then((db) => db.close(), () => {});
      }
    }
  }

  return {
    read: (stores, work) => transact(stores, 'readonly', work),
    write: async (stores, work) => void (await transact(stores, 'readwrite', work)),
    close: async () => {
      closed = true;
      const db = await current?.catch(() => undefined);
      db?.close();
    },
  };
}
