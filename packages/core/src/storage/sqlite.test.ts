import { mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mime } from '../schema/index.ts';
import { sha256, toBytes } from '../util/hash.ts';
import { describeStorage } from './contract.ts';
import { StorageFullError } from './errors.ts';
import type { FileDriver } from './folder-blobs.ts';
import { createSqliteStorage, type SqlDriver } from './sqlite.ts';
import { STORE_INDEXES, STORE_NAMES } from './types.ts';

const tick = () => new Promise((resolve) => setImmediate(resolve));

/**
 * Behaves like the connection pool of the Tauri plugin: every call may use another
 * connection, and calls made at the same time may overtake each other.
 */
function openPool(file: string) {
  const connections = Array.from({ length: 3 }, () => new DatabaseSync(file, { timeout: 5000 }));
  let calls = 0;
  const next = async () => {
    const call = calls++;
    for (let i = (call * 7) % 4; i > 0; i--) await tick();
    return connections[call % connections.length];
  };
  const db: SqlDriver = {
    execute: async (sql, params) => void (await next()).prepare(sql).run(...params),
    select: async <T>(sql: string, params: string[]) => (await next()).prepare(sql).all(...params) as T[],
  };
  return { db, connections };
}

function openFolder(folder: string): FileDriver {
  const at = (name: string) => join(folder, name);
  return {
    write: async (name, bytes) => {
      await writeFile(at(`${name}.part`), bytes);
      await rename(at(`${name}.part`), at(name));
    },
    read: async (name) => new Uint8Array(await readFile(at(name))),
    remove: (name) => rm(at(name)),
    list: async () => Promise.all((await readdir(folder)).map(async (name) => ({ name, bytes: (await stat(at(name))).size }))),
  };
}

async function createFixture() {
  const root = await mkdtemp(join(tmpdir(), 'zero1-storage-'));
  const folder = join(root, 'files');
  await mkdir(folder);
  const pool = openPool(join(root, 'zero1.db'));
  const files = openFolder(folder);
  return {
    ...pool,
    files,
    folder,
    open: () => createSqliteStorage({ db: pool.db, files }),
    dispose: async () => {
      pool.connections.forEach((connection) => connection.close());
      await rm(root, { recursive: true });
    },
  };
}

describeStorage('SQLite', createFixture, { survivesRestart: true });

describe('SQLite storage, inside', () => {
  let fixture: Awaited<ReturnType<typeof createFixture>>;
  beforeEach(async () => {
    fixture = await createFixture();
  });
  afterEach(() => fixture.dispose());

  /** All rows, read past the storage. */
  const rows = () => fixture.connections[0].prepare('SELECT store, id, json FROM docs ORDER BY store, id').all().map((row) => Object.values(row));
  const note = (id: string) => ({ id, attributes: {}, favorite: true, usedAt: null });

  it('makes every atomic change a single statement', async () => {
    const storage = await fixture.open();
    const execute = vi.spyOn(fixture.db, 'execute');
    await storage.atomic([
      { store: 'notes', put: note('cow') },
      { store: 'notes', put: note('hen') },
      { store: 'collections', delete: 'farm' },
      { kv: 'release', value: null },
    ]);
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0][1]).toHaveLength(1);
  });

  it('takes everything back when the database fails half-way through', async () => {
    const storage = await fixture.open();
    await storage.kv.set('release', 1);
    fixture.connections[0].exec(`CREATE TRIGGER broken BEFORE INSERT ON docs WHEN NEW.id = 'hen' BEGIN SELECT RAISE(ABORT, 'broken'); END`);
    const change = storage.atomic([{ kv: 'release', value: 2 }, { store: 'notes', put: note('cow') }, { store: 'notes', put: note('hen') }]);
    await expect(change).rejects.toThrow('broken');
    expect(rows()).toEqual([['kv', 'release', '1']]);
  });

  it('tells a stored null from a deletion, and removes deleted rows at the next start', async () => {
    const storage = await fixture.open();
    await storage.docs('notes').put(note('cow'));
    await storage.atomic([{ store: 'notes', delete: 'cow' }, { kv: 'nothing', value: null }, { kv: 'gone', value: undefined }]);
    expect(rows()).toEqual([['kv', 'gone', null], ['kv', 'nothing', 'null'], ['notes', 'cow', null]]);

    const next = await fixture.open();
    expect(rows()).toEqual([['kv', 'nothing', 'null']]);
    expect(await next.kv.get('nothing')).toBeNull();
  });

  it('repairs a table with a damaged document', async () => {
    const storage = await fixture.open();
    await storage.docs('notes').putMany([note('cow'), note('hen')]);
    await storage.kv.set('release', 1);
    fixture.connections[0].exec(`UPDATE docs SET json = '{"id":"he' WHERE id = 'hen'`);
    await expect(storage.docs('notes').getAll()).rejects.toThrow();

    expect(await storage.repair()).toEqual([{ store: 'notes', id: 'hen' }]);
    expect(await storage.docs('notes').getAll()).toEqual([note('cow')]);
    expect(await storage.kv.get('release')).toBe(1);
  });

  it('knows how much space it takes', async () => {
    const storage = await fixture.open();
    const before = (await storage.estimate()).usage!;
    const bytes = new Uint8Array(100_000);
    await storage.blobs.put(await sha256(bytes), { bytes, mime: 'audio/wav' });
    await storage.kv.set('text', 'x'.repeat(50_000));
    expect((await storage.estimate()).usage! - before).toBeGreaterThan(140_000);
  });

  it('writes ahead, and finds every indexed field through its index', async () => {
    const storage = await fixture.open();
    expect(fixture.connections[1].prepare('PRAGMA journal_mode').get()).toEqual({ journal_mode: 'wal' });

    const select = vi.spyOn(fixture.db, 'select');
    for (const store of STORE_NAMES) {
      for (const field of STORE_INDEXES[store]) {
        await storage.docs(store).findBy(field as 'id', 'x');
        const [sql, params] = select.mock.lastCall!;
        const plan = fixture.connections[0].prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params);
        expect(plan.map((step) => step.detail)).toEqual([`SEARCH docs USING INDEX docs_${store}_${field} (<expr>=?)`]);
      }
    }
  });

  it('says so when the database is full, and keeps what was there', async () => {
    const storage = await fixture.open();
    await storage.kv.set('small', 'kept');
    for (const connection of fixture.connections) connection.exec('PRAGMA max_page_count = 60');
    await expect(storage.kv.set('big', 'x'.repeat(1_000_000))).rejects.toThrow(StorageFullError);
    expect(await storage.kv.get('small')).toBe('kept');
    expect(await storage.kv.get('big')).toBeUndefined();
    await storage.kv.set('small', 'still works');
    expect(await storage.kv.get('small')).toBe('still works');
  });

  it('passes on every other failure as an error, and carries on with the next call', async () => {
    const storage = await fixture.open();
    // The Tauri plugin rejects with plain text.
    vi.spyOn(fixture.db, 'execute').mockRejectedValueOnce('error returned from database: (code: 5) database is locked');
    const failing = storage.kv.set('a', 1);
    const next = storage.kv.set('b', 2);
    await expect(failing).rejects.toThrow(Error);
    await expect(failing).rejects.toThrow('database is locked');
    await next;
    expect(await storage.kv.get('b')).toBe(2);

    vi.spyOn(fixture.db, 'select').mockRejectedValueOnce(new Error('disk I/O error'));
    await expect(storage.docs('notes').getAll()).rejects.toThrow('disk I/O error');
  });

  describe('files', () => {
    const file = async (content: string, mime: Mime = 'image/png') => {
      const bytes = toBytes(new TextEncoder().encode(content));
      return { hash: await sha256(bytes), bytes, mime };
    };

    it('names them after their contents and type', async () => {
      const storage = await fixture.open();
      const [apple, voice] = [await file('apple', 'image/svg+xml'), await file('voice', 'audio/webm')];
      await storage.blobs.put(apple.hash, apple);
      await storage.blobs.put(voice.hash, voice);
      expect((await readdir(fixture.folder)).sort()).toEqual([`${apple.hash}.svg`, `${voice.hash}.weba`].sort());
    });

    it('keeps only the newest type of the same contents', async () => {
      const storage = await fixture.open();
      const apple = await file('apple', 'image/png');
      await storage.blobs.put(apple.hash, apple);
      await storage.blobs.put(apple.hash, { ...apple, mime: 'image/webp' });
      expect(await readdir(fixture.folder)).toEqual([`${apple.hash}.webp`]);
      expect((await storage.blobs.get(apple.hash))?.mime).toBe('image/webp');
    });

    it('looks into the folder once, never reads a file to list it, and ignores what is not ours', async () => {
      const apple = await file('apple');
      await fixture.files.write(`${apple.hash}.png`, apple.bytes);
      for (const name of ['desktop.ini', `${apple.hash}.exe`, `${'b'.repeat(64)}.png.part`]) await writeFile(join(fixture.folder, name), 'x');
      const list = vi.spyOn(fixture.files, 'list');
      const read = vi.spyOn(fixture.files, 'read');

      const storage = await fixture.open();
      expect(await storage.blobs.list()).toEqual([{ hash: apple.hash, bytes: 5 }]);
      expect(await storage.blobs.missing([apple.hash, 'b'.repeat(64)])).toEqual(['b'.repeat(64)]);
      expect(await storage.blobs.has(apple.hash)).toBe(true);
      expect(list).toHaveBeenCalledTimes(1);
      expect(read).not.toHaveBeenCalled();
    });

    it('works on one file step by step, and on different files side by side', async () => {
      const storage = await fixture.open();
      const [apple, pear] = [await file('apple'), await file('pear')];
      const running: string[] = [];
      let most = 0;
      const { write } = fixture.files;
      vi.spyOn(fixture.files, 'write').mockImplementation(async (name, bytes) => {
        expect(running).not.toContain(name);
        most = Math.max(most, running.push(name));
        await write(name, bytes);
        running.splice(running.indexOf(name), 1);
      });
      const twice = [storage.blobs.put(apple.hash, apple), storage.blobs.put(apple.hash, apple), storage.blobs.put(pear.hash, pear)];
      const removed = storage.blobs.delete([apple.hash]);
      expect(await storage.blobs.get(apple.hash)).toBeUndefined();
      await Promise.all([...twice, removed]);
      expect(most).toBe(2);
      expect(await storage.blobs.list()).toEqual([{ hash: pear.hash, bytes: 4 }]);
    });

    it('treats a damaged file as missing, also after a restart, until it is stored again', async () => {
      const storage = await fixture.open();
      const apple = await file('apple');
      await storage.blobs.put(apple.hash, apple);
      await writeFile(join(fixture.folder, `${apple.hash}.png`), new Uint8Array(5));
      expect(await storage.blobs.get(apple.hash)).toBeUndefined();
      expect(await storage.blobs.missing([apple.hash])).toEqual([apple.hash]);
      expect(await (await fixture.open()).blobs.missing([apple.hash])).toEqual([apple.hash]);
      await storage.blobs.put(apple.hash, apple);
      expect((await storage.blobs.get(apple.hash))?.bytes).toEqual(apple.bytes);
    });

    it('treats a file that somebody removed as missing', async () => {
      const storage = await fixture.open();
      const [apple, pear, plum] = [await file('apple'), await file('pear'), await file('plum')];
      for (const fruit of [apple, pear, plum]) await storage.blobs.put(fruit.hash, fruit);
      await rm(join(fixture.folder, `${apple.hash}.png`));
      await rm(join(fixture.folder, `${pear.hash}.png`));
      expect(await storage.blobs.get(apple.hash)).toBeUndefined();
      await storage.blobs.delete([pear.hash]);
      expect(await storage.blobs.list()).toEqual([{ hash: plum.hash, bytes: 4 }]);
    });

    it('does not mistake a failure for a missing file', async () => {
      const storage = await fixture.open();
      const apple = await file('apple');
      await storage.blobs.put(apple.hash, apple);
      const busy = 'The process cannot access the file because it is being used by another process. (os error 32)';
      vi.spyOn(fixture.files, 'read').mockRejectedValueOnce(busy);
      vi.spyOn(fixture.files, 'remove').mockRejectedValueOnce(busy);
      const reading = storage.blobs.get(apple.hash);
      await expect(reading).rejects.toBeInstanceOf(Error);
      await expect(reading).rejects.toThrow('os error 32');
      await expect(storage.blobs.delete([apple.hash])).rejects.toThrow('os error 32');
      expect((await storage.blobs.get(apple.hash))?.bytes).toEqual(apple.bytes);

      vi.spyOn(fixture.files, 'list').mockRejectedValueOnce('denied');
      const restarted = await fixture.open();
      await expect(restarted.blobs.list()).rejects.toThrow('denied');
      expect(await restarted.blobs.list()).toHaveLength(1);
    });

    it('says so when the disk is full, in any language', async () => {
      const storage = await fixture.open();
      const apple = await file('apple');
      for (const reason of [
        'failed to write bytes to file at path: C:\\x with error: Espace insuffisant sur le disque. (os error 112)',
        'failed to write bytes to file at path: /x with error: No space left on device (os error 28)',
        Object.assign(new Error('ENOSPC: no space left on device, write'), { code: 'ENOSPC' }),
      ]) {
        vi.spyOn(fixture.files, 'write').mockRejectedValueOnce(reason);
        await expect(storage.blobs.put(apple.hash, apple)).rejects.toThrow(StorageFullError);
      }
      expect(await storage.blobs.has(apple.hash)).toBe(false);
    });

    it('never lets anything but a hash become a file name', async () => {
      const storage = await fixture.open();
      const write = vi.spyOn(fixture.files, 'write');
      for (const hash of ['../../settings', '', 'A'.repeat(64)]) {
        await expect(storage.blobs.put(hash, await file('apple'))).rejects.toThrow(TypeError);
      }
      expect(write).not.toHaveBeenCalled();
    });
  });
});
