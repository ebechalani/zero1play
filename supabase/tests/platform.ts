// A small stand-in for a Supabase project: a real Postgres with our migrations, and just
// enough of the web services around it for the portal and the publishing function. It
// answers like Supabase where we depend on it, and refuses what we do not use.
import { createHmac, randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { openDatabase, type Someone } from './database.ts';

export const TOTP_CODE = '123456';
/** No answer has more rows than this. Whoever forgets it loses the rest without a warning. */
const MAX_ROWS = 1000;
/** Functions that answer with one value. */
const SCALARS = ['is_admin', 'save_content_items'];
const KEYS = { publishable: 'sb_publishable_test', secret: 'sb_secret_test' };

interface Account extends Someone {
  password: string;
}
type Caller = { who: Someone | 'anon' | 'service'; aal: string };
class Refused extends Error {
  readonly status: number;
  readonly body: unknown;
  constructor(status: number, body: unknown) {
    super(JSON.stringify(body));
    this.status = status;
    this.body = body;
  }
}

const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const sign = (text: string) => createHmac('sha256', 'only for tests').update(text).digest('base64url');
const makeToken = (claims: Record<string, unknown>) => {
  const text = `${part({ alg: 'HS256', typ: 'JWT' })}.${part(claims)}`;
  return `${text}.${sign(text)}`;
};
const readToken = (token: string): Record<string, string> => {
  const [head, claims, signature] = token.split('.');
  if (sign(`${head}.${claims}`) !== signature) throw new Refused(401, { code: 'PGRST301', message: 'JWT invalid' });
  return JSON.parse(Buffer.from(claims, 'base64url').toString());
};

const word = (name: string) => {
  if (!/^[a-z_]+$/.test(name)) throw new Refused(400, { message: `Unexpected name ${name}` });
  return `"${name}"`;
};

/** Filters, and order and range, of an address as SQL. */
function conditions(query: URLSearchParams, params: unknown[]) {
  const where: string[] = [];
  let order = '';
  let limit = MAX_ROWS;
  let offset = 0;
  for (const [name, value] of query) {
    if (name === 'select' || name === 'columns') continue;
    if (name === 'order') order = ` order by ${value.split(',').map((item) => item.split('.')).map(([column, way]) => `${word(column)} ${way === 'desc' ? 'desc' : 'asc'}`).join(', ')}`;
    else if (name === 'limit') limit = Math.min(limit, Number(value));
    else if (name === 'offset') offset = Number(value);
    else if (value === 'is.null') where.push(`${word(name)} is null`);
    else if (value === 'not.is.null') where.push(`${word(name)} is not null`);
    else if (value.startsWith('eq.')) where.push(`${word(name)}::text = $${params.push(value.slice(3))}`);
    else if (value.startsWith('in.(')) where.push(`${word(name)} = any($${params.push(value.slice(4, -1).split(',').map((item) => item.replace(/^"|"$/g, '')))})`);
    else throw new Refused(400, { message: `Unexpected filter ${name}=${value}` });
  }
  return { where: where.length > 0 ? ` where ${where.join(' and ')}` : '', page: `${order} limit ${limit} offset ${offset}` };
}
const columns = (query: URLSearchParams) => {
  const wanted = query.get('select') ?? '*';
  return wanted === '*' ? '*' : wanted.split(',').map((name) => word(name.trim())).join(', ');
};

export async function openPlatform(functionSecrets: Record<string, string>) {
  const { db, addUser, as } = await openDatabase({ strict: true });
  const accounts: Account[] = [];
  const files = new Map<string, { bytes: Buffer; mime: string; cache: string }>();
  let publish: ((request: Request) => Promise<Response>) | undefined;

  const sessionOf = (account: Account, aal: string) => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const claims = { sub: account.id, email: account.email, role: 'authenticated', aal, exp, session_id: randomUUID(), amr: [{ method: 'password', timestamp: exp }] };
    return { access_token: makeToken(claims), refresh_token: `${account.id} ${aal}`, token_type: 'bearer', expires_in: 3600, expires_at: exp };
  };
  const factorsOf = async (id: string) => (await db.query<{ id: string; status: string }>('select id, status from auth.mfa_factors where user_id = $1', [id])).rows;
  const userOf = async (account: Account) => ({
    id: account.id, email: account.email, role: 'authenticated', aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z',
    factors: (await factorsOf(account.id)).map((factor) => ({ ...factor, factor_type: 'totp' })),
  });

  const callerOf = (request: IncomingMessage): Caller => {
    const token = (request.headers.authorization ?? '').replace(/^bearer /i, '');
    const key = String(request.headers.apikey ?? '');
    if (key && !Object.values(KEYS).includes(key)) throw new Refused(401, { message: 'Invalid API key' });
    // Like the real one: a new key is not a token, and counts only when nobody is signed in.
    if (!token || token === key) return { who: key === KEYS.secret ? 'service' : 'anon', aal: 'aal1' };
    const { sub, email, aal } = readToken(token);
    return { who: { id: sub, email }, aal };
  };
  const accountOf = (caller: Caller) => {
    const account = typeof caller.who === 'object' && accounts.find(({ id }) => id === (caller.who as Someone).id);
    if (!account) throw new Refused(401, { code: 'no_authorization', message: 'This endpoint requires a valid Bearer token' });
    return account;
  };

  /** auth/v1 */
  const auth = async (method: string, path: string, query: URLSearchParams, body: Record<string, string>, caller: Caller) => {
    if (path === 'token' && query.get('grant_type') === 'password') {
      const account = accounts.find(({ email, password }) => email === body.email && password === body.password);
      if (!account) throw new Refused(400, { code: 'invalid_credentials', message: 'Invalid login credentials' });
      return { ...sessionOf(account, 'aal1'), user: await userOf(account) };
    }
    if (path === 'token') {
      const [id, aal] = body.refresh_token.split(' ');
      const account = accounts.find((one) => one.id === id)!;
      const isProven = (await factorsOf(id)).some(({ status }) => status === 'verified');
      return { ...sessionOf(account, isProven ? aal : 'aal1'), user: await userOf(account) };
    }
    if (path === 'logout') return null;
    const account = accountOf(caller);
    if (path === 'user' && method === 'GET') return userOf(account);
    if (path === 'user' && method === 'PUT') {
      if (body.password.length < 12) throw new Refused(422, { code: 'weak_password', message: 'Password should be at least 12 characters.' });
      account.password = body.password;
      return userOf(account);
    }
    if (path === 'factors') {
      const { rows } = await db.query<{ id: string }>(`insert into auth.mfa_factors (user_id, status) values ($1, 'unverified') returning id`, [account.id]);
      return { id: rows[0].id, type: 'totp', friendly_name: body.friendly_name, totp: { qr_code: '<svg xmlns="http://www.w3.org/2000/svg"><path fill="#000" d="M0 0h1v1z"/></svg>', secret: 'JBSWY3DPEHPK3PXP', uri: 'otpauth://totp/x' } };
    }
    const [, id, action] = /^factors\/([\w-]+)(?:\/(\w+))?$/.exec(path) ?? [];
    if (action === 'challenge') return { id: randomUUID(), type: 'totp', expires_at: 9999999999 };
    if (action === 'verify') {
      if (body.code !== TOTP_CODE) throw new Refused(422, { code: 'mfa_verification_failed', message: 'Invalid TOTP code entered' });
      await db.query(`update auth.mfa_factors set status = 'verified' where id = $1`, [id]);
      return { ...sessionOf(account, 'aal2'), user: await userOf(account) };
    }
    if (id && method === 'DELETE') {
      const [factor] = (await factorsOf(account.id)).filter((one) => one.id === id);
      if (factor.status === 'verified' && caller.aal !== 'aal2') throw new Refused(422, { code: 'insufficient_aal', message: 'AAL2 required to unenroll verified factor' });
      await db.query('delete from auth.mfa_factors where id = $1', [id]);
      return { id };
    }
    throw new Refused(404, { message: `auth/${path} is not part of this stand-in` });
  };

  /** rest/v1 */
  const rest = (method: string, path: string, query: URLSearchParams, body: Record<string, unknown>, caller: Caller, headers: IncomingMessage['headers']) =>
    as(
      caller.who,
      async (run) => {
        const params: unknown[] = [];
        let sql: string;
        let isScalar = false;
        if (path.startsWith('rpc/')) {
          const name = path.slice(4);
          const args = Object.entries(body ?? {}).map(([key, value]) => `${word(key)} => $${params.push(JSON.stringify(value))}::jsonb`);
          isScalar = SCALARS.includes(name);
          sql = isScalar ? `select public.${word(name)}(${args}) as value` : `select * from public.${word(name)}(${args}) limit ${MAX_ROWS}`;
        } else {
          const table = `public.${word(path)}`;
          if (method === 'GET') {
            const { where, page } = conditions(query, params);
            sql = `select ${columns(query)} from ${table}${where}${page}`;
          } else {
            // Undefined values are not sent at all, so only the columns that were given count.
            const entries = Object.entries(body).map(([key, value]) => [word(key), `$${params.push(value !== null && typeof value === 'object' ? JSON.stringify(value) : value)}`]);
            const wantsRows = String(headers.prefer ?? '').includes('return=representation');
            const back = wantsRows ? ` returning ${columns(query)}` : '';
            sql = method === 'POST' ? `insert into ${table} (${entries.map(([key]) => key)}) values (${entries.map(([, value]) => value)})${back}` : `update ${table} set ${entries.map(([key, value]) => `${key} = ${value}`)}${conditions(query, params).where}${back}`;
            if (!wantsRows) return void (await run(sql, params));
            sql = `with changed as (${sql}) select * from changed`;
          }
        }
        const [{ rows }] = await run<{ rows: unknown[] }>(sql.startsWith('with') ? sql.replace('select * from changed', `select coalesce(json_agg(changed), '[]') as rows from changed`) : `select coalesce(json_agg(t), '[]') as rows from (${sql}) t`, params);
        if (isScalar) return (rows[0] as { value: unknown }).value;
        if (!String(headers.accept).includes('pgrst.object')) return rows;
        if (rows.length !== 1) throw new Refused(406, { code: 'PGRST116', message: 'Cannot coerce the result to a single JSON object' });
        return rows[0];
      },
      caller.aal,
    );

  /** storage/v1 */
  const storage = async (method: string, path: string, body: Buffer, caller: Caller, headers: IncomingMessage['headers']) => {
    const [, isPublic, name] = /^object\/(public\/)?content\/(.+)$/.exec(path) ?? [];
    if (!name) throw new Refused(404, { message: `storage/${path} is not part of this stand-in` });
    if (method === 'GET') {
      const file = files.get(name);
      if (!file || (!isPublic && caller.who === 'anon')) throw new Refused(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
      return file;
    }
    const upsert = headers['x-upsert'] === 'true';
    const [{ allowed_mime_types: allowed, file_size_limit: limit }] = (await db.query<{ allowed_mime_types: string[]; file_size_limit: number }>(`select * from storage.buckets where id = 'content'`)).rows;
    const { bytes, mime, cache } = readForm(body, headers);
    if (!allowed.includes(mime)) throw new Refused(415, { statusCode: '415', error: 'invalid_mime_type', message: `mime type ${mime} is not supported` });
    if (bytes.length > limit) throw new Refused(413, { statusCode: '413', error: 'Payload too large', message: 'The object exceeded the maximum allowed size' });
    await as(
      caller.who,
      (run) => run(`insert into storage.objects (bucket_id, name) values ('content', $1)${upsert ? ' on conflict (bucket_id, name) do update set name = excluded.name' : ''}`, [name]),
      caller.aal,
    ).catch((error: { code?: string; message: string }) => {
      if (error.code === '23505') throw new Refused(400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' });
      throw new Refused(400, { statusCode: '403', error: 'Unauthorized', message: error.message });
    });
    files.set(name, { bytes, mime, cache });
    return { Key: `content/${name}`, path: name, Id: randomUUID() };
  };

  const server = createServer(async (request, response) => {
    const url = new URL(request.url!, 'http://platform');
    const [, service, path] = /^\/(auth|rest|storage|functions)\/v1\/(.+)$/.exec(url.pathname) ?? [];
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    const raw = Buffer.concat(chunks);
    try {
      let answer: unknown;
      if (service === 'functions') {
        const { host: _, connection: __, 'content-length': ___, ...headers } = request.headers;
        const result = await publish!(new Request(`http://platform${request.url}`, { method: request.method, headers: headers as Record<string, string>, body: raw.length > 0 ? raw : undefined }));
        response.writeHead(result.status, Object.fromEntries(result.headers));
        return void response.end(Buffer.from(await result.arrayBuffer()));
      }
      const caller = callerOf(request);
      if (service === 'storage') {
        answer = await storage(request.method!, decodeURIComponent(path), raw, caller, request.headers);
        if (request.method === 'GET') {
          const { bytes, mime, cache } = answer as { bytes: Buffer; mime: string; cache: string };
          response.writeHead(200, { 'content-type': mime, 'cache-control': cache });
          return void response.end(bytes);
        }
      } else {
        const body = raw.length > 0 ? JSON.parse(raw.toString()) : {};
        if (service === 'auth') answer = await auth(request.method!, path, url.searchParams, body, caller);
        else if (service === 'rest') answer = await rest(request.method!, path, url.searchParams, body, caller, request.headers);
        else throw new Refused(404, { message: 'Not found' });
      }
      response.writeHead(answer === undefined || answer === null ? 204 : 200, { 'content-type': 'application/json' });
      response.end(answer === undefined || answer === null ? undefined : JSON.stringify(answer));
    } catch (error) {
      const { status, body } = error instanceof Refused ? error : asPostgrest(error as { code?: string; message: string });
      // With this header the auth client looks for the code of an error in `code`.
      response.writeHead(status, { 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' });
      response.end(JSON.stringify(body));
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  // The function runs in Deno on Supabase. It only uses these two parts of it.
  const secrets: Record<string, string> = {
    SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: KEYS.publishable }),
    SUPABASE_SECRET_KEYS: JSON.stringify({ default: KEYS.secret }),
    ...functionSecrets,
  };
  Object.assign(globalThis, { Deno: { env: { get: (name: string) => secrets[name] }, serve: (handler: typeof publish) => (publish = handler) } });

  return {
    url,
    publishableKey: KEYS.publishable,
    db,
    files,
    async addAccount(email: string, password: string, adminName?: string): Promise<Account> {
      const account = { ...(await addUser(email)), password };
      accounts.push(account);
      if (adminName) await db.query('insert into public.admins (user_id, display_name) values ($1, $2)', [account.id, adminName]);
      return account;
    },
    close: async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await db.close();
    },
  };
}

/** Database errors with the status that PostgREST gives them. */
function asPostgrest({ code = 'XX000', message }: { code?: string; message: string }) {
  const status = code === '42501' ? 403 : code === '23505' ? 409 : code.startsWith('22') || code.startsWith('23') ? 400 : 500;
  return { status, body: { code, message, details: null, hint: null } };
}

/** Uploads arrive as a form with the file and how long it may be cached. */
function readForm(body: Buffer, headers: IncomingMessage['headers']): { bytes: Buffer; mime: string; cache: string } {
  const type = String(headers['content-type']);
  const boundary = /boundary=(.+)$/.exec(type)?.[1];
  if (!boundary) return { bytes: body, mime: type, cache: String(headers['cache-control'] ?? '') };
  let bytes = Buffer.alloc(0);
  let mime = '';
  let cache = '';
  for (let at = body.indexOf(`--${boundary}\r\n`); at >= 0; ) {
    const start = at + boundary.length + 4;
    const next = body.indexOf(`\r\n--${boundary}`, start);
    const split = body.indexOf('\r\n\r\n', start);
    const head = body.subarray(start, split).toString();
    const content = body.subarray(split + 4, next);
    if (/name="cacheControl"/.test(head)) cache = `max-age=${content}`;
    if (/filename=/.test(head)) {
      bytes = Buffer.from(content);
      mime = /content-type: (.+)/i.exec(head)?.[1].trim() ?? '';
    }
    at = body.subarray(next + 2, next + 4 + boundary.length + 2).toString().endsWith('--') ? -1 : next + 2;
  }
  return { bytes, mime, cache };
}
