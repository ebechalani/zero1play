import { beforeAll, describe, expect, it } from 'vitest';
import { openDatabase, type Someone } from './database.ts';

const TABLES = ['admins', 'content_items', 'content_item_versions', 'content_files', 'releases', 'audit_log'];
const HASH = 'a'.repeat(64);
const apple = { id: 'apple', name: { en: 'apple', fr: 'pomme', ar: 'تُفَّاحَة' }, category: 'fruits', tags: ['fruit'] };

let database: Awaited<ReturnType<typeof openDatabase>>;
let eddy: Someone;
let wissam: Someone;
let stranger: Someone;

beforeAll(async () => {
  database = await openDatabase();
  eddy = await database.addUser('eddy@example.test');
  wissam = await database.addUser('wissam@example.test');
  stranger = await database.addUser('stranger@example.test');
  await database.db.query(`insert into public.admins (user_id, display_name) values ($1, 'Eddy'), ($2, 'Wissam')`, [eddy.id, wissam.id]);
}, 60_000);

const save = (items: unknown[]) => ['select saved.* from jsonb_populate_recordset(null::public.content_items, public.save_content_items($1::jsonb)) saved', [JSON.stringify(items)]] as const;
const newItem = (data: Record<string, unknown>, extra = {}) => ({ kind: 'resource', id: data.id, status: 'draft', inCore: true, data, baseVersion: null, ...extra });

describe('people who are not administrators', () => {
  it.each(TABLES)('visitors cannot read or write %s', async (table) => {
    await expect(database.as('anon', (q) => q(`select * from public.${table}`))).rejects.toThrow(/permission denied/);
  });

  it('a signed-in stranger sees nothing and cannot add, edit or promote themselves', async () => {
    await database.as(eddy, (q) => q(...save([newItem({ ...apple, id: 'pear' })])));
    for (const table of TABLES) expect(await database.as(stranger, (q) => q(`select * from public.${table}`))).toEqual([]);
    await expect(database.as(stranger, (q) => q(...save([newItem({ ...apple, id: 'hack' })])))).rejects.toThrow(/row-level security/);
    await expect(database.as(stranger, (q) => q(`insert into public.admins (user_id, display_name) values ($1, 'me')`, [stranger.id]))).rejects.toThrow(/permission denied/);
    expect(await database.as(stranger, (q) => q(`update public.content_items set status = 'published' returning id`))).toEqual([]);
  });

  it('visitors cannot call the save function', async () => {
    await expect(database.as('anon', (q) => q(...save([newItem(apple)])))).rejects.toThrow(/permission denied/);
  });
});

describe('administrators', () => {
  it('create, edit and keep the full history', async () => {
    const [created] = await database.as(eddy, (q) => q<{ version: number; updated_by: string; name: string }>(...save([newItem(apple)])));
    expect(created).toMatchObject({ version: 1, updated_by: eddy.id, name: 'apple' });
    const changed = { ...apple, name: { ...apple.name, en: 'red apple' } };
    const [edited] = await database.as(wissam, (q) => q<{ version: number; updated_by: string }>(...save([newItem(changed, { status: 'published', baseVersion: 1 })])));
    expect(edited).toMatchObject({ version: 2, updated_by: wissam.id });
    const history = await database.as(eddy, (q) => q<{ version: number; data: typeof apple }>(`select version, data from public.content_item_versions where id = 'apple' order by version`));
    expect(history.map((row) => row.data.name.en)).toEqual(['apple', 'red apple']);
    const log = await database.as(eddy, (q) => q<{ action: string }>(`select action from public.audit_log where item_id = 'apple' order by id`));
    expect(log.map((row) => row.action)).toEqual(['create', 'update']);
  });

  it('two people editing the same version: the second save is a conflict and changes nothing', async () => {
    await expect(database.as(eddy, (q) => q(...save([newItem(apple, { baseVersion: 1 })])))).rejects.toThrow(/conflict/);
    await expect(database.as(eddy, (q) => q(...save([newItem({ ...apple, id: 'plum' }), newItem(apple, { baseVersion: 1 })])))).rejects.toThrow(/conflict/);
    expect(await database.as(eddy, (q) => q(`select id from public.content_items where id = 'plum'`))).toEqual([]);
  });

  it('cannot forge versions, authors or an id that differs from the data', async () => {
    await expect(database.as(eddy, (q) => q(`update public.content_items set version = 99 where id = 'apple'`))).rejects.toThrow(/permission denied/);
    await expect(database.as(eddy, (q) => q(`update public.content_items set updated_by = $1 where id = 'apple'`, [wissam.id]))).rejects.toThrow(/permission denied/);
    await expect(database.as(eddy, (q) => q(...save([newItem({ ...apple, id: 'x' }, { id: 'y' })])))).rejects.toThrow(/check constraint/);
  });

  it('removing hides an item without destroying it', async () => {
    await database.as(eddy, (q) => q(`update public.content_items set deleted_at = now() where id = 'pear'`));
    await expect(database.as(eddy, (q) => q(`delete from public.content_items where id = 'pear'`))).rejects.toThrow(/permission denied/);
    const rows = await database.as(eddy, (q) => q<{ deleted: boolean }>(`select deleted from public.content_item_versions where id = 'pear' order by version`));
    expect(rows.map((row) => row.deleted)).toEqual([false, true]);
  });

  it('cannot rewrite history, the audit log or a release', async () => {
    for (const sql of [
      `update public.content_item_versions set data = '{}'`,
      `delete from public.content_item_versions`,
      `insert into public.audit_log (action) values ('forged')`,
      `delete from public.audit_log`,
      `insert into public.releases (release, manifest_hash, manifest) values (1, '${HASH}', '{}')`,
      `insert into public.admins (user_id, display_name) values ('${stranger.id}', 'friend')`,
    ]) {
      await expect(database.as(eddy, (q) => q(sql)), sql).rejects.toThrow(/permission denied/);
    }
  });

  it('need their authenticator code once they have set one up', async () => {
    const guarded = await database.addUser('guarded@example.test');
    await database.db.query(`insert into public.admins (user_id, display_name) values ($1, 'Guarded')`, [guarded.id]);
    await database.db.query(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [guarded.id]);
    const count = (aal: string) => database.as(guarded, async (q) => (await q(`select id from public.content_items`)).length, aal);
    expect(await count('aal1')).toBe(0);
    expect(await count('aal2')).toBeGreaterThan(0);
  });
});

describe('an administrator who leaves', () => {
  it('takes nothing along: no item gets a new version, and only the name is gone', async () => {
    const leaver = await database.addUser('leaver@example.test');
    await database.db.query(`insert into public.admins (user_id, display_name) values ($1, 'Leaver')`, [leaver.id]);
    await database.as(leaver, (q) => q(...save([newItem({ ...apple, id: 'cherry' })])));
    const look = () =>
      database.as(eddy, async (q) => ({
        items: await q(`select id, version, data from public.content_items where id = 'cherry'`),
        versions: await q(`select version, data from public.content_item_versions where id = 'cherry'`),
        log: await q(`select action, detail from public.audit_log where item_id = 'cherry'`),
      }));
    const before = await look();
    expect(before.items).toHaveLength(1);

    await database.db.query('delete from auth.users where id = $1', [leaver.id]);
    expect(await look()).toEqual(before);
    expect(await database.as(eddy, (q) => q(`select updated_by from public.content_items where id = 'cherry'`))).toEqual([{ updated_by: null }]);
    expect(await database.as(eddy, (q) => q(`select user_id from public.admins where display_name = 'Leaver'`))).toEqual([]);
  });
});

describe('files', () => {
  const upload = (name: string) => [`insert into storage.objects (bucket_id, name) values ('content', $1) returning name`, [name]] as const;

  it('administrators add files under their hash and nothing else', async () => {
    expect(await database.as(eddy, (q) => q(...upload(`files/${HASH}`)))).toHaveLength(1);
    await expect(database.as(eddy, (q) => q(...upload('channels/stable.json')))).rejects.toThrow(/row-level security/);
    await expect(database.as(eddy, (q) => q(...upload('files/../secret')))).rejects.toThrow(/row-level security/);
  });

  it('nobody can swap or delete a stored file, and strangers cannot upload', async () => {
    expect(await database.as(eddy, (q) => q(`update storage.objects set name = 'files/${'b'.repeat(64)}' returning name`))).toEqual([]);
    expect(await database.as(eddy, (q) => q(`delete from storage.objects returning name`))).toEqual([]);
    await expect(database.as(stranger, (q) => q(...upload(`files/${'c'.repeat(64)}`)))).rejects.toThrow(/row-level security/);
    await expect(database.as('anon', (q) => q(...upload(`files/${'c'.repeat(64)}`)))).rejects.toThrow(/row-level security/);
  });

  it('records uploads and refuses unknown types', async () => {
    await database.as(wissam, (q) => q(`insert into public.content_files (hash, mime, bytes, name) values ('${HASH}', 'image/png', 1200, 'cat.png')`));
    const [entry] = await database.as(eddy, (q) => q<{ user_id: string; detail: string }>(`select user_id, detail from public.audit_log where action = 'upload'`));
    expect(entry).toEqual({ user_id: wissam.id, detail: 'cat.png' });
    await expect(database.as(eddy, (q) => q(`insert into public.content_files (hash, mime, bytes) values ('${'d'.repeat(64)}', 'text/html', 10)`))).rejects.toThrow(/check constraint/);
  });
});

describe('publishing', () => {
  it('only the publish function, with the service role, writes releases', async () => {
    await database.as('service', (q) => q(`insert into public.releases (release, manifest_hash, manifest, published_by) values (1, '${HASH}', '{"release":1}', $1)`, [eddy.id]));
    expect(await database.as(wissam, (q) => q<{ release: number }>('select release from public.releases'))).toEqual([{ release: 1 }]);
  });
});
