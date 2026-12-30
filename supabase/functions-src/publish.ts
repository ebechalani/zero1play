// Edge Function: builds, signs and publishes releases. This is the only place that
// holds the signing key and may write to the public content.
//
//   npm run supabase:functions    bundles this file into supabase/functions/publish
//   supabase functions deploy publish
import { createClient } from '@supabase/supabase-js';
import { AdminError, contentPaths, createPublisher, zLocalizedText, type AdminItem, type LocalizedText, type ReleaseManifest } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';

declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (request: Request) => Promise<Response>): void };

const BUCKET = 'content';
const PAGE = 1000;
const env = (name: string): string => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`The secret ${name} is missing.`);
  return value;
};
/**
 * Supabase gives a function the keys of its project. Newer projects have several with names,
 * as JSON; older ones a single key, which Supabase will take away in 2027.
 */
const projectKey = (named: string, single: string): string => {
  const keys = JSON.parse(Deno.env.get(named) || '{}') as Record<string, string>;
  return keys.default ?? Object.values(keys)[0] ?? env(single);
};
const STATUS: Record<string, number> = { 'signed-out': 401, invalid: 422, 'not-found': 404, busy: 409 };
const readText = (value: unknown): LocalizedText => {
  const { success, data } = zLocalizedText.safeParse(value ?? {});
  if (!success) throw new AdminError('invalid', 'The title or the notes are not valid.');
  return data;
};

Deno.serve(async (request) => {
  const headers = {
    'access-control-allow-origin': Deno.env.get('ZERO1_PORTAL_ORIGIN') ?? '',
    'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
    'access-control-allow-methods': 'POST',
    vary: 'origin',
    'content-type': 'application/json',
    'cache-control': 'no-store',
  };
  const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });

  try {
    // Asks the database, with the caller's own token, whether this is an administrator.
    // The capital letter matters: written in another way, the client sends the header twice.
    const Authorization = request.headers.get('authorization') ?? '';
    const caller = createClient(env('SUPABASE_URL'), projectKey('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'), { global: { headers: { Authorization } }, auth: { persistSession: false } });
    const [{ data: isAdmin }, { data: person }] = await Promise.all([caller.rpc('is_admin'), caller.auth.getUser(Authorization.replace(/^bearer /i, ''))]);
    if (isAdmin !== true || !person.user) throw new AdminError('signed-out', 'Please sign in as an administrator.');
    const who = person.user.id;

    const service = createClient(env('SUPABASE_URL'), projectKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
    const bucket = service.storage.from(BUCKET);
    const must = <T>({ data, error }: { data: T; error: { message: string } | null }): T => {
      if (error) throw new Error(error.message);
      return data;
    };
    const releaseRow = async (number?: number): Promise<ReleaseManifest | null> => {
      const query = service.from('releases').select('manifest').order('release', { ascending: false }).limit(1);
      const rows = must(await (number === undefined ? query : query.eq('release', number))) as { manifest: ReleaseManifest }[];
      return rows[0]?.manifest ?? null;
    };

    const publisher = createPublisher({
      engines: ENGINES,
      signingKey: JSON.parse(env('ZERO1_SIGNING_KEY')) as { keyId: string; privateKey: JsonWebKey },
      store: {
        async items() {
          const items: AdminItem[] = [];
          for (let from = 0; ; from += PAGE) {
            const rows = must(await service.from('content_items').select('*').is('deleted_at', null).order('kind').order('id').range(from, from + PAGE - 1)) as {
              kind: AdminItem['kind']; id: string; version: number; status: AdminItem['status']; in_core: boolean; data: AdminItem['data']; updated_at: string; updated_by: string | null;
            }[];
            items.push(...rows.map((row) => ({ kind: row.kind, id: row.id, version: row.version, status: row.status, inCore: row.in_core, data: row.data, updatedAt: row.updated_at, updatedBy: row.updated_by ?? '' })));
            if (rows.length < PAGE) return items;
          }
        },
        latest: () => releaseRow(),
        release: (number) => releaseRow(number),
        async readFile(hash) {
          const { data } = await bucket.download(contentPaths.file(hash));
          return data ? new Uint8Array(await data.arrayBuffer()) : undefined;
        },
        async missing(hashes) {
          const known = new Set<string>();
          for (let start = 0; start < hashes.length; start += 200) {
            const rows = must(await service.from('content_files').select('hash').in('hash', hashes.slice(start, start + 200))) as { hash: string }[];
            for (const row of rows) known.add(row.hash);
          }
          return hashes.filter((hash) => !known.has(hash));
        },
        async writeFile(hash, bytes, mime) {
          const { error } = await bucket.upload(contentPaths.file(hash), new Blob([bytes], { type: mime }), { contentType: mime, cacheControl: '31536000', upsert: false });
          if (error && !/exists|duplicate/i.test(error.message)) throw new Error(error.message);
        },
        async writeChannel(channel) {
          must(await bucket.upload(contentPaths.channel(channel.channel), new Blob([JSON.stringify(channel)], { type: 'application/json' }), { contentType: 'application/json', cacheControl: '0', upsert: true }));
        },
        async record({ manifest, manifestHash, restoredFrom }) {
          const { error } = await service.from('releases').insert({
            release: manifest.release, title: manifest.title, notes: manifest.notes, manifest, manifest_hash: manifestHash, restored_from: restoredFrom, published_at: manifest.publishedAt, published_by: who,
          });
          if (error?.code === '23505') throw new AdminError('busy', 'Another release is being published right now.');
          if (error) throw new Error(error.message);
          await service.from('audit_log').insert({ user_id: who, action: restoredFrom ? 'restore-release' : 'publish', detail: `release ${manifest.release}${restoredFrom ? ` from ${restoredFrom}` : ''}` });
        },
      },
    });

    const body = (await request.json()) as { action?: string; title?: unknown; notes?: unknown; release?: unknown };
    switch (body.action) {
      case 'preview':
        return answer(200, await publisher.preview());
      case 'publish':
        return answer(200, await publisher.publish({ title: readText(body.title), notes: readText(body.notes), who }));
      case 'restore':
        return answer(200, await publisher.restore(Number(body.release), who));
      case 'try-out': {
        const result = await publisher.tryOut();
        await service.from('audit_log').insert({ user_id: who, action: 'preview' });
        return answer(200, result);
      }
      default:
        throw new AdminError('invalid', 'Unknown action.');
    }
  } catch (error) {
    if (error instanceof AdminError) return answer(STATUS[error.code] ?? 500, { error: { code: error.code, message: error.message, details: error.details } });
    console.error(error);
    return answer(500, { error: { code: 'server', message: 'Publishing failed. See the function log.' } });
  }
});
