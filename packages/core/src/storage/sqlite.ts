import { toStorageError } from './errors.ts';
import { createFolderBlobs, type FileDriver } from './folder-blobs.ts';
import { plainCopy } from './plain.ts';
import { createQueue } from './queue.ts';
import {
  STORE_INDEXES,
  STORE_NAMES,
  type DocStore,
  type LostDocument,
  type StoreName,
  type StoreTypes,
  type WriteOp,
  type ZeroStorage,
} from './types.ts';
import { docWrites, kvWrites } from './writes.ts';

/**
 * An SQLite database, 3.38 or newer. Each call is one statement whose `?` stand for
 * the parameters in order. Calls may use different connections to the same database.
 */
export interface SqlDriver {
  execute(sql: string, params: string[]): Promise<void>;
  select<T>(sql: string, params: string[]): Promise<T[]>;
}

/** Settings share the table of the documents, so that one statement can change both. */
const KV = 'kv';

/**
 * SQLite only uses an index when a query repeats the text of it. That is why names
 * from STORE_INDEXES are part of the statements; everything else is a parameter.
 */
const fieldValue = (field: string) => `json_extract(json, '$.${field}')`;

/*
 * A row whose json is NULL has been deleted. That is how a deletion fits into the
 * same statement as the other changes; the rows are removed at the next start.
 */
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS docs (store TEXT NOT NULL, id TEXT NOT NULL, json TEXT, PRIMARY KEY (store, id))',
  'CREATE INDEX IF NOT EXISTS docs_deleted ON docs (id) WHERE json IS NULL',
  ...STORE_NAMES.flatMap((store) =>
    STORE_INDEXES[store].map(
      (field) => `CREATE INDEX IF NOT EXISTS docs_${store}_${field} ON docs (${fieldValue(field)}, id) WHERE store = '${store}'`,
    ),
  ),
];
const PURGE = 'DELETE FROM docs WHERE json IS NULL';

/** Takes a list of [store, id, json or null]. `WHERE true` tells the parser that ON CONFLICT belongs to INSERT. */
const APPLY = `
  INSERT INTO docs (store, id, json)
  SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]') FROM json_each(?) WHERE true
  ON CONFLICT (store, id) DO UPDATE SET json = excluded.json`;

interface Row {
  json: string;
}

/** Keeps documents in SQLite and files in a folder: used by installed apps. */
export async function createSqliteStorage({ db, files }: { db: SqlDriver; files: FileDriver }): Promise<ZeroStorage> {
  // With several connections, a call could overtake the one before it, and an older
  // save could end up on top of a newer one. So the calls wait for each other.
  const inOrder = createQueue();
  const run = <T>(work: () => Promise<T>): Promise<T> =>
    inOrder('db', work).catch((error: unknown) => {
      throw toStorageError(error);
    });
  const execute = (sql: string, params: string[] = []) => run(() => db.execute(sql, params));
  const select = <T>(sql: string, params: string[] = []) => run(() => db.select<T>(sql, params));
  const selectDocs = async <T>(where: string, params: string[]) => {
    const rows = await select<Row>(`SELECT json FROM docs WHERE ${where} AND json IS NOT NULL ORDER BY id`, params);
    return rows.map((row) => JSON.parse(row.json) as T);
  };

  // Saving is faster with a write-ahead log, and never keeps another connection from reading.
  await select('PRAGMA journal_mode = WAL');
  for (const statement of SCHEMA) await execute(statement);
  await execute(PURGE);

  const atomic = async (ops: WriteOp[]) => {
    // The last change to a document wins, so the earlier ones need not be written.
    const rows = new Map<string, [store: string, id: string, json: string | null]>();
    const set = (store: string, id: string, value?: unknown) => rows.set(`${store}/${id}`, [store, id, JSON.stringify(value) ?? null]);
    for (const op of plainCopy(ops)) {
      if ('kv' in op) set(KV, op.kv, op.value);
      else if ('put' in op) set(op.store, op.put.id, op.put);
      else set(op.store, op.delete);
    }
    if (rows.size > 0) await execute(APPLY, [JSON.stringify([...rows.values()])]);
  };

  function docs<K extends StoreName>(store: K): DocStore<StoreTypes[K]> {
    type Doc = StoreTypes[K];
    const getAll = () => selectDocs<Doc>('store = ?', [store]);
    return {
      ...docWrites(store, atomic),
      get: async (id) => (await selectDocs<Doc>('store = ? AND id = ?', [store, id]))[0],
      getAll,
      findBy: async (field, value) => {
        if (STORE_INDEXES[store].includes(field)) return selectDocs<Doc>(`store = '${store}' AND ${fieldValue(field)} = ?`, [value]);
        return (await getAll()).filter((doc) => doc[field] === value);
      },
      clear: () => execute('DELETE FROM docs WHERE store = ?', [store]),
    };
  }

  const blobs = createFolderBlobs(files);

  return {
    kind: 'sqlite',
    docs,
    blobs,
    kv: {
      ...kvWrites(atomic),
      get: async <T,>(key: string) => (await selectDocs<T>('store = ? AND id = ?', [KV, key]))[0],
    },
    atomic,
    estimate: async () => {
      const [database] = await select<{ bytes: number }>('SELECT page_count * page_size AS bytes FROM pragma_page_count, pragma_page_size');
      const stored = await blobs.list();
      return { usage: stored.reduce((sum, file) => sum + file.bytes, database.bytes), quota: null };
    },
    // The system never clears the data folder of an installed app.
    persist: async () => true,
    repair: async () => {
      const damaged = 'json IS NOT NULL AND NOT json_valid(json)';
      const lost = await select<LostDocument>(`SELECT store, id FROM docs WHERE ${damaged} ORDER BY store, id`);
      if (lost.length > 0) await execute(`DELETE FROM docs WHERE ${damaged}`);
      return lost.filter(({ store }) => STORE_NAMES.includes(store)).map(({ store, id }) => ({ store, id }));
    },
    erase: async () => {
      await execute('DELETE FROM docs');
      await blobs.delete((await blobs.list()).map(({ hash }) => hash));
    },
    // The connections belong to whoever made the driver. Here it is enough that every call has finished.
    close: () => run(async () => {}),
  };
}
