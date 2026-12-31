import { DatabaseSync } from 'node:sqlite';
import {
  AdminError,
  ITEM_SCHEMAS,
  pickText,
  type AdminItem,
  type AuditEntry,
  type FileRef,
  type ItemKind,
  type ItemRevision,
  type LocalizedText,
  type ReleaseManifest,
  type SaveInput,
  type StorageStats,
} from '@zero1/core';

/* The same model as the Supabase migrations: one row per item, every version kept,
   deletions reversible, releases and the log append-only. */
const SCHEMA = `
create table if not exists admins (
  id text primary key, email text not null unique collate nocase, name text not null, password text not null, created_at text not null
) strict;
create table if not exists sessions (
  token_hash text primary key, admin_id text not null references admins (id) on delete cascade, expires_at integer not null
) strict;
create table if not exists items (
  kind text not null, id text not null, version integer not null, status text not null, in_core integer not null,
  data text not null, updated_at text not null, updated_by text not null, deleted_at text, primary key (kind, id)
) strict;
create table if not exists item_versions (
  kind text not null, id text not null, version integer not null, status text not null, in_core integer not null,
  data text not null, saved_at text not null, saved_by text not null, primary key (kind, id, version)
) strict;
create table if not exists files (
  hash text primary key, mime text not null, bytes integer not null, name text, width real, height real, duration_ms real,
  created_at text not null, created_by text not null
) strict;
create table if not exists releases (
  release integer primary key, manifest_hash text not null, manifest text not null, restored_from integer,
  published_at text not null, published_by text not null
) strict;
create table if not exists audit (
  id integer primary key autoincrement, at text not null, who text not null, action text not null, kind text, item_id text, detail text
) strict;
`;

interface ItemRow {
  kind: ItemKind;
  id: string;
  version: number;
  status: AdminItem['status'];
  in_core: number;
  data: string;
  updated_at: string;
  updated_by: string;
}

const toItem = (row: ItemRow): AdminItem => ({
  kind: row.kind,
  id: row.id,
  version: row.version,
  status: row.status,
  inCore: row.in_core === 1,
  data: JSON.parse(row.data),
  updatedAt: row.updated_at,
  updatedBy: row.updated_by,
});

export interface AdminRow {
  id: string;
  email: string;
  name: string;
  password: string;
}

export interface ReleaseRow {
  manifest: ReleaseManifest;
  manifestHash: string;
  restoredFrom: number | null;
  publishedBy: string;
}

export function openDatabase(path: string, now: () => string = () => new Date().toISOString()) {
  const db = new DatabaseSync(path);
  db.exec('pragma journal_mode = wal; pragma foreign_keys = on; pragma busy_timeout = 5000;');
  db.exec(SCHEMA);
  const statements = new Map<string, ReturnType<DatabaseSync['prepare']>>();
  const sql = (text: string) => {
    let statement = statements.get(text);
    if (!statement) statements.set(text, (statement = db.prepare(text)));
    return statement;
  };
  const all = <T>(text: string, ...values: (string | number | null)[]) => sql(text).all(...values) as T[];
  const one = <T>(text: string, ...values: (string | number | null)[]) => sql(text).get(...values) as T | undefined;
  const run = (text: string, ...values: (string | number | null)[]) => sql(text).run(...values);

  function transaction<T>(work: () => T): T {
    db.exec('begin immediate');
    try {
      const result = work();
      db.exec('commit');
      return result;
    } catch (error) {
      db.exec('rollback');
      throw error;
    }
  }

  const log = (who: string, action: AuditEntry['action'], kind: string | null = null, itemId: string | null = null, detail: string | null = null) =>
    run('insert into audit (at, who, action, kind, item_id, detail) values (?, ?, ?, ?, ?, ?)', now(), who, action, kind, itemId, detail);

  const itemRow = (kind: ItemKind, id: string) => one<ItemRow & { deleted_at: string | null }>('select * from items where kind = ? and id = ?', kind, id);

  /** Writes one item and its history. Runs inside a transaction. */
  const write = (input: SaveInput, who: string, action?: AuditEntry['action']): AdminItem => {
    const parsed = ITEM_SCHEMAS[input.kind].safeParse(input.data);
    if (!parsed.success) {
      const details = parsed.error.issues.slice(0, 20).map((issue) => `${issue.path.join('.')}: ${issue.message}`);
      throw new AdminError('invalid', `"${input.id}" is not valid.`, details);
    }
    if ((parsed.data as { id: string }).id !== input.id) throw new AdminError('invalid', 'The id of the content does not match.');
    const before = itemRow(input.kind, input.id);
    // What was deleted does not exist for anybody. Whoever still has it open is told so, and its id can be used again.
    const known = before && !before.deleted_at ? before.version : null;
    if (known !== input.baseVersion) throw new AdminError('conflict', `"${input.id}" was changed by somebody else in the meantime.`);
    const version = (before?.version ?? 0) + 1;
    const at = now();
    const data = JSON.stringify(parsed.data);
    run(
      `insert into items (kind, id, version, status, in_core, data, updated_at, updated_by, deleted_at) values (?, ?, ?, ?, ?, ?, ?, ?, null)
       on conflict (kind, id) do update set version = excluded.version, status = excluded.status, in_core = excluded.in_core, data = excluded.data,
         updated_at = excluded.updated_at, updated_by = excluded.updated_by, deleted_at = null`,
      input.kind, input.id, version, input.status, Number(input.inCore), data, at, who,
    );
    run('insert into item_versions values (?, ?, ?, ?, ?, ?, ?, ?)', input.kind, input.id, version, input.status, Number(input.inCore), data, at, who);
    log(who, action ?? (!before ? 'create' : before.deleted_at ? 'restore' : 'update'), input.kind, input.id, `version ${version}`);
    return toItem(itemRow(input.kind, input.id)!);
  };

  return {
    close: () => db.close(),
    log,

    admins: {
      byEmail: (email: string) => one<AdminRow>('select * from admins where email = ?', email),
      count: () => one<{ n: number }>('select count(*) as n from admins')!.n,
      add: (admin: AdminRow) => run('insert into admins (id, email, name, password, created_at) values (?, ?, ?, ?, ?)', admin.id, admin.email, admin.name, admin.password, now()),
      setPassword: (id: string, password: string) =>
        transaction(() => {
          run('update admins set password = ? where id = ?', password, id);
          run('delete from sessions where admin_id = ?', id);
        }),
    },
    sessions: {
      add(tokenHash: string, adminId: string, expiresAt: number) {
        run('delete from sessions where expires_at < ?', Date.now());
        run('insert into sessions values (?, ?, ?)', tokenHash, adminId, expiresAt);
      },
      admin: (tokenHash: string) =>
        one<AdminRow>('select a.* from sessions s join admins a on a.id = s.admin_id where s.token_hash = ? and s.expires_at > ?', tokenHash, Date.now()),
      remove: (tokenHash: string) => run('delete from sessions where token_hash = ?', tokenHash),
    },

    items: {
      list: (kind?: ItemKind) =>
        (kind
          ? all<ItemRow>('select * from items where kind = ? and deleted_at is null order by id', kind)
          : all<ItemRow>('select * from items where deleted_at is null order by kind, id')
        ).map(toItem),
      count: () => one<{ n: number }>('select count(*) as n from items')!.n,
      saveMany: (inputs: SaveInput[], who: string) => transaction(() => inputs.map((input) => write(input, who))),
      remove: (kind: ItemKind, id: string, who: string) =>
        transaction(() => {
          if (run('update items set deleted_at = ? where kind = ? and id = ? and deleted_at is null', now(), kind, id).changes === 0) {
            throw new AdminError('not-found', `"${id}" does not exist.`);
          }
          log(who, 'remove', kind, id);
        }),
      removed: () =>
        all<ItemRow & { deleted_at: string }>('select * from items where deleted_at is not null order by deleted_at desc').map((row) => {
          const data = JSON.parse(row.data) as { name?: LocalizedText; title?: LocalizedText };
          return { kind: row.kind, id: row.id, name: pickText(data.name ?? data.title, 'en') || row.id, removedAt: row.deleted_at };
        }),
      history: (kind: ItemKind, id: string): ItemRevision[] =>
        all<{ version: number; status: AdminItem['status']; saved_at: string; saved_by: string; data: string }>(
          'select * from item_versions where kind = ? and id = ? order by version desc limit 200', kind, id,
        ).map((row) => ({ version: row.version, status: row.status, savedAt: row.saved_at, savedBy: row.saved_by, data: JSON.parse(row.data) })),
      restore: (kind: ItemKind, id: string, version: number, who: string) =>
        transaction(() => {
          const old = one<ItemRow>('select * from item_versions where kind = ? and id = ? and version = ?', kind, id, version);
          const current = itemRow(kind, id);
          if (!old || !current) throw new AdminError('not-found', 'This version does not exist.');
          return write({ kind, id, data: JSON.parse(old.data), status: old.status, inCore: old.in_core === 1, baseVersion: current.deleted_at ? null : current.version } as SaveInput, who, 'restore');
        }),
    },

    files: {
      has: (hash: string) => one('select 1 as found from files where hash = ?', hash) !== undefined,
      add(file: FileRef, who: string) {
        const { changes } = run(
          'insert into files values (?, ?, ?, ?, ?, ?, ?, ?, ?) on conflict do nothing',
          file.hash, file.mime, file.bytes, file.name ?? null, file.width ?? null, file.height ?? null, file.durationMs ?? null, now(), who,
        );
        if (changes > 0) log(who, 'upload', null, file.hash, file.name ?? file.mime);
      },
      mime: (hash: string) => one<{ mime: string }>('select mime from files where hash = ?', hash)?.mime,
      stats(): StorageStats {
        const rows = all<{ mime: string; files: number; bytes: number }>('select mime, count(*) as files, sum(bytes) as bytes from files group by mime');
        return {
          files: rows.reduce((sum, row) => sum + row.files, 0),
          bytes: rows.reduce((sum, row) => sum + row.bytes, 0),
          byType: Object.fromEntries(rows.map((row) => [row.mime, { files: row.files, bytes: row.bytes }])),
        };
      },
    },

    releases: {
      list: () =>
        all<{ manifest: string; manifest_hash: string; restored_from: number | null; published_by: string }>('select * from releases order by release desc').map(
          (row): ReleaseRow => ({ manifest: JSON.parse(row.manifest), manifestHash: row.manifest_hash, restoredFrom: row.restored_from, publishedBy: row.published_by }),
        ),
      add: (row: ReleaseRow) =>
        run('insert into releases values (?, ?, ?, ?, ?, ?)', row.manifest.release, row.manifestHash, JSON.stringify(row.manifest), row.restoredFrom, row.manifest.publishedAt, row.publishedBy),
    },

    audit: (limit: number): AuditEntry[] =>
      all<{ id: number; at: string; who: string; action: AuditEntry['action']; kind: string | null; item_id: string | null; detail: string | null }>(
        'select * from audit order by id desc limit ?', Math.min(1000, Math.max(1, Math.trunc(limit))),
      ).map((row) => ({ id: String(row.id), at: row.at, who: row.who, action: row.action, kind: row.kind ?? undefined, itemId: row.item_id ?? undefined, detail: row.detail ?? undefined })),
  };
}
export type ContentDatabase = ReturnType<typeof openDatabase>;
