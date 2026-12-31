import { createClient, FunctionsFetchError, FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';
import {
  AdminError,
  contentPaths,
  pickText,
  prepareUpload,
  type AccountSecurity,
  type AdminBackend,
  type AdminErrorCode,
  type AdminItem,
  type AdminUser,
  type AuditEntry,
  type ItemKind,
  type ReleaseManifest,
  type SaveInput,
} from '@zero1/core';

const BUCKET = 'content';
const PAGE = 1000;

/** Whoever has no answer by then will not get one. It must not hold up what is saved after it. Files and releases may take long. */
const ANSWER_LIMIT_MS = 60_000;
const inTime: typeof fetch = (input, init) => {
  const isQuick = !/\/(storage|functions)\/v1\//.test(input instanceof Request ? input.url : String(input));
  return fetch(input, isQuick ? { ...init, signal: init?.signal ?? AbortSignal.timeout(ANSWER_LIMIT_MS) } : init);
};

interface ItemRow {
  kind: ItemKind;
  id: string;
  version: number;
  status: AdminItem['status'];
  in_core: boolean;
  data: AdminItem['data'];
  name: string;
  updated_at: string;
  updated_by: string | null;
  deleted_at: string | null;
}

/** Database errors in the words of the portal. */
function toAdminError(error: { message: string; code?: string }): AdminError {
  const code: AdminErrorCode =
    error.code === '40001' ? 'conflict'
    : error.code === '42501' || error.code === 'PGRST301' ? 'signed-out'
    : error.code === '23514' || error.code === '22023' ? 'invalid'
    : /failed to fetch|network|timed? ?out/i.test(error.message) ? 'offline'
    : 'server';
  return new AdminError(code, error.message);
}

/** Problems with somebody's own account. The words of the server are kept where they say what to change. */
function toAuthError(error: { message: string; code?: string; status?: number }): AdminError {
  const code: AdminErrorCode =
    error.status === 429 ? 'too-many-attempts'
    : ['mfa_verification_failed', 'mfa_verification_rejected', 'mfa_challenge_expired'].includes(error.code ?? '') ? 'wrong-credentials'
    : ['weak_password', 'same_password', 'validation_failed'].includes(error.code ?? '') ? 'invalid'
    : ['reauthentication_needed', 'insufficient_aal', 'session_not_found', 'session_expired', 'no_authorization'].includes(error.code ?? '') ? 'signed-out'
    : /fetch|network|timed? ?out/i.test(error.message) ? 'offline'
    : 'server';
  return new AdminError(code, error.message);
}

/** Talks to a Supabase project. Every right is checked by the database, not here. */
export function createSupabaseBackend(url: string, publishableKey: string, client: SupabaseClient = createClient(url, publishableKey, { global: { fetch: inTime } })): AdminBackend {
  let names = new Map<string, string>();
  const nameOf = (id: string | null) => (id && names.get(id)) || 'Zero1';

  const ok = <T>({ data, error }: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> => {
    if (error) throw toAdminError(error);
    return data as NonNullable<T>;
  };
  /** Reads all rows, because one answer holds a thousand at most. */
  const pages = async <T>(query: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> => {
    const rows: T[] = [];
    for (let from = 0; ; from += PAGE) {
      const page = ok(await query(from, from + PAGE - 1)) as T[];
      rows.push(...page);
      if (page.length < PAGE) return rows;
    }
  };
  const toItem = (row: ItemRow): AdminItem => ({
    kind: row.kind, id: row.id, version: row.version, status: row.status, inCore: row.in_core, data: row.data, updatedAt: row.updated_at, updatedBy: nameOf(row.updated_by),
  });

  /** The signed-in administrator, or null. An account without admin rights counts as nobody. */
  const adminUser = async (): Promise<AdminUser | null> => {
    const { data } = await client.auth.getUser();
    if (!data.user) return null;
    if (ok(await client.rpc('is_admin')) !== true) return null;
    const admins = ok(await client.from('admins').select('user_id, display_name')) as { user_id: string; display_name: string }[];
    names = new Map(admins.map((admin) => [admin.user_id, admin.display_name]));
    return { id: data.user.id, email: data.user.email ?? '', name: nameOf(data.user.id) };
  };
  const finishSignIn = async () => {
    const user = await adminUser();
    if (!user) {
      await client.auth.signOut();
      throw new AdminError('wrong-credentials', 'This account is not an administrator.');
    }
    return { status: 'ok' as const, user };
  };

  const publishFunction = async <T>(body: Record<string, unknown>): Promise<T> => {
    const { data, error } = await client.functions.invoke('publish', { body });
    if (!error) return data as T;
    if (error instanceof FunctionsHttpError) {
      const answer = (await error.context.json().catch(() => null)) as { error?: { code: AdminErrorCode; message: string; details?: string[] } } | null;
      if (answer?.error) throw new AdminError(answer.error.code, answer.error.message, answer.error.details);
    }
    throw new AdminError(error instanceof FunctionsFetchError ? 'offline' : 'server', error.message);
  };

  const save = async (inputs: SaveInput[]): Promise<AdminItem[]> => (ok(await client.rpc('save_content_items', { items: inputs })) as ItemRow[]).map(toItem);
  const liveItems = (kind?: ItemKind) =>
    pages<ItemRow>((from, to) => {
      const query = client.from('content_items').select('*').is('deleted_at', null);
      return (kind ? query.eq('kind', kind) : query).order('kind').order('id').range(from, to);
    });

  /** The database hides everything from somebody who may not come in any more. So nothing at all may mean that. */
  const seen = async <T>(rows: T[]): Promise<T[]> => {
    if (rows.length === 0 && ok(await client.rpc('is_admin')) !== true) throw new AdminError('signed-out', 'This session does not count any more.');
    return rows;
  };

  const factorsOf = async (status: 'verified' | 'unverified') => {
    const { data, error } = await client.auth.mfa.listFactors();
    if (error) throw toAuthError(error);
    return data.all.filter((factor) => factor.factor_type === 'totp' && factor.status === status);
  };
  const forget = async (factorId: string) => {
    const { error } = await client.auth.mfa.unenroll({ factorId });
    if (error) throw toAuthError(error);
  };
  const security: AccountSecurity = {
    hasAuthenticator: async () => (await factorsOf('verified')).length > 0,
    async startAuthenticator() {
      // What somebody began and did not finish would be in the way.
      for (const { id } of await factorsOf('unverified')) await forget(id);
      const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Zero1 Play', issuer: 'Zero1 Play' });
      if (error) throw toAuthError(error);
      const drawing = data.totp.qr_code.slice(data.totp.qr_code.indexOf('<'));
      return { id: data.id, qrCode: `data:image/svg+xml,${encodeURIComponent(drawing)}`, secret: data.totp.secret };
    },
    async confirmAuthenticator(factorId, code) {
      const { error } = await client.auth.mfa.challengeAndVerify({ factorId, code });
      if (error) throw toAuthError(error);
    },
    async removeAuthenticator() {
      for (const { id } of await factorsOf('verified')) await forget(id);
      // The session still says that a code was entered. A new one tells the truth.
      await client.auth.refreshSession();
    },
    async changePassword(password) {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw toAuthError(error);
    },
  };

  /** Where the apps download from as well. */
  const publicFiles = `${url.replace(/\/$/, '')}/storage/v1/object/public/${BUCKET}`;
  const backend: AdminBackend = {
    kind: 'supabase',
    security,
    currentUser: adminUser,
    async signIn(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) {
        if (error.status === 429) throw new AdminError('too-many-attempts', 'Too many attempts. Please wait a moment.');
        if (error.status === 400) throw new AdminError('wrong-credentials', 'The e-mail address or the password is not correct.');
        throw toAdminError(error);
      }
      const level = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (level.data?.nextLevel === 'aal2' && level.data.currentLevel !== 'aal2') return { status: 'code-needed' };
      return finishSignIn();
    },
    async submitCode(code) {
      const factors = await client.auth.mfa.listFactors();
      const factor = factors.data?.totp[0];
      if (!factor) throw new AdminError('invalid', 'This account has no authenticator app.');
      const { error } = await client.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
      if (error) throw new AdminError('wrong-credentials', 'This code is not correct.');
      return finishSignIn();
    },
    async signOut() {
      await client.auth.signOut();
    },
    list: async (kind) => (await seen(await liveItems(kind))).map(toItem) as never,
    listAll: async () => (await seen(await liveItems())).map(toItem),
    save: async (input) => (await save([input]))[0] as never,
    saveMany: save,
    async remove(kind, id) {
      const rows = ok(await client.from('content_items').update({ deleted_at: new Date().toISOString() }).eq('kind', kind).eq('id', id).is('deleted_at', null).select('id')) as unknown[];
      if ((await seen(rows)).length === 0) throw new AdminError('not-found', `"${id}" does not exist.`);
    },
    async removed() {
      const rows = await pages<ItemRow>((from, to) => client.from('content_items').select('*').not('deleted_at', 'is', null).order('deleted_at', { ascending: false }).range(from, to));
      return rows.map((row) => ({ kind: row.kind, id: row.id, name: row.name, removedAt: row.deleted_at! }));
    },
    async history(kind, id) {
      const rows = ok(await client.from('content_item_versions').select('*').eq('kind', kind).eq('id', id).order('version', { ascending: false }).limit(200)) as {
        version: number; status: AdminItem['status']; saved_at: string; saved_by: string | null; data: unknown;
      }[];
      return rows.map((row) => ({ version: row.version, status: row.status, savedAt: row.saved_at, savedBy: nameOf(row.saved_by), data: row.data }));
    },
    async restore(kind, id, version) {
      const [old, current] = await Promise.all([
        client.from('content_item_versions').select('*').eq('kind', kind).eq('id', id).eq('version', version).single(),
        client.from('content_items').select('version').eq('kind', kind).eq('id', id).single(),
      ]);
      const row = ok(old) as ItemRow;
      return (await save([{ kind, id, data: row.data, status: row.status, inCore: row.in_core, baseVersion: (ok(current) as { version: number }).version } as SaveInput]))[0];
    },
    async uploadFile(original, _mime, name) {
      const { file, bytes } = await prepareUpload(original, name);
      const path = contentPaths.file(file.hash);
      const { error } = await client.storage.from(BUCKET).upload(path, new Blob([bytes], { type: file.mime }), { contentType: file.mime, cacheControl: '31536000', upsert: false });
      // The same file may have been uploaded before. Its name is its content, so that is fine.
      if (error && !/exists|duplicate/i.test(error.message)) throw toAdminError(error);
      const record = await client.from('content_files').insert({ hash: file.hash, mime: file.mime, bytes: file.bytes, name: file.name, width: file.width, height: file.height, duration_ms: file.durationMs });
      if (record.error && record.error.code !== '23505') throw toAdminError(record.error);
      return file;
    },
    fileUrl: (file) => `${publicFiles}/${contentPaths.file(file.hash)}`,
    previewRelease: () => publishFunction({ action: 'preview' }),
    publish: async (input) => {
      await publishFunction({ action: 'publish', ...input });
      return (await backend.releases())[0];
    },
    restoreRelease: async (release) => {
      await publishFunction({ action: 'restore', release });
      return (await backend.releases())[0];
    },
    createPreview: () => publishFunction({ action: 'try-out' }),
    async releases() {
      const rows = ok(await client.from('releases').select('*').order('release', { ascending: false }).limit(PAGE)) as {
        release: number; manifest: ReleaseManifest; restored_from: number | null; published_at: string; published_by: string | null;
      }[];
      return rows.map((row, index) => ({
        release: row.release,
        publishedAt: row.published_at,
        publishedBy: nameOf(row.published_by),
        title: row.manifest.title,
        notes: row.manifest.notes,
        packs: row.manifest.packs,
        restoredFrom: row.restored_from,
        current: index === 0,
      }));
    },
    async audit(limit) {
      const rows = ok(await client.from('audit_log').select('*').order('id', { ascending: false }).limit(limit)) as {
        id: number; at: string; user_id: string | null; action: AuditEntry['action']; kind: string | null; item_id: string | null; detail: string | null;
      }[];
      return rows.map((row) => ({ id: String(row.id), at: row.at, who: nameOf(row.user_id), action: row.action, kind: row.kind ?? undefined, itemId: row.item_id ?? undefined, detail: row.detail ?? undefined }));
    },
    async storage() {
      const rows = await pages<{ mime: string; bytes: number }>((from, to) => client.from('content_files').select('mime, bytes').order('hash').range(from, to));
      const byType: Record<string, { files: number; bytes: number }> = {};
      for (const row of rows) {
        const entry = (byType[row.mime] ??= { files: 0, bytes: 0 });
        entry.files += 1;
        entry.bytes += Number(row.bytes);
      }
      return { files: rows.length, bytes: rows.reduce((sum, row) => sum + Number(row.bytes), 0), byType };
    },
  };
  return backend;
}

export const releaseTitle = (release: { title: ReleaseManifest['title']; release: number }) => pickText(release.title, 'en') || `Release ${release.release}`;
