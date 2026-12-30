import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import {
  AdminError,
  ITEM_KINDS,
  prepareUpload,
  sniffMime,
  zLocalizedText,
  type AdminUser,
  type FileRef,
  type ItemKind,
  type PublishedRelease,
  type SaveInput,
} from '@zero1/core';
import { createAuth } from './auth.ts';
import type { ContentDatabase } from './database.ts';
import type { ContentFiles } from './files.ts';
import { cookie, readBody, readJson, sendError, sendJson } from './http.ts';
import { createLocalPublisher } from './publishing.ts';

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const SESSION_COOKIE = 'zero1_admin';
/**
 * How this computer is called by itself and in its own network. A page on the internet can let
 * its own name lead here and then act as if it were the portal, but its requests carry that name.
 */
const OWN_NAME = /^(localhost|\d{1,3}(\.\d{1,3}){3}|\[[\da-f:.]+\])(:\d+)?$/i;

export interface ServerOptions {
  database: ContentDatabase;
  files: ContentFiles;
  signingKey: { keyId: string; privateKey: JsonWebKey };
  /** Send the session cookie over HTTPS only. Off for http://localhost. */
  secureCookies?: boolean;
}

export function createContentServer({ database, files, signingKey, secureCookies = false }: ServerOptions) {
  const auth = createAuth(database);
  const publisher = createLocalPublisher(database, files, signingKey);

  // Two releases at the same moment would get the same number.
  let publishing = false;
  const alone = async <T>(work: () => Promise<T>): Promise<T> => {
    if (publishing) throw new AdminError('busy', 'Another release is being published right now.');
    publishing = true;
    try {
      return await work();
    } finally {
      publishing = false;
    }
  };

  const releases = (): PublishedRelease[] =>
    database.releases.list().map((row, index) => ({
      release: row.manifest.release,
      publishedAt: row.manifest.publishedAt,
      publishedBy: row.publishedBy,
      title: row.manifest.title,
      notes: row.manifest.notes,
      packs: row.manifest.packs,
      restoredFrom: row.restoredFrom,
      current: index === 0,
    }));

  const storeFile = async (original: Uint8Array<ArrayBuffer>, name: string, user: AdminUser): Promise<FileRef> => {
    const { file, bytes } = await prepareUpload(original, name);
    await files.write(file.hash, bytes);
    database.files.add(file, user.name);
    return file;
  };

  const kindOf = (text: string): ItemKind => {
    if (!ITEM_KINDS.includes(text as ItemKind)) throw new AdminError('not-found', 'This kind of content does not exist.');
    return text as ItemKind;
  };

  const adminApi = async (request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> => {
    const { method = 'GET' } = request;
    if (!OWN_NAME.test(request.headers.host ?? '')) throw new AdminError('signed-out', 'This address does not belong to the portal.');
    const [area = '', ...rest] = url.pathname.slice('/api/admin/'.length).split('/').map(decodeURIComponent);
    const route = `${method} ${area}`;
    // A page on another site can neither send this header nor read the cookie.
    if (method !== 'GET' && request.headers['x-zero1-admin'] !== '1') throw new AdminError('signed-out', 'This request did not come from the portal.');

    const token = cookie(request, SESSION_COOKIE);
    const setCookie = (value: string, maxAge: number) =>
      ({ 'set-cookie': `${SESSION_COOKIE}=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secureCookies ? '; Secure' : ''}` });

    if (route === 'GET session') return sendJson(response, 200, { user: auth.user(token) });
    if (route === 'POST session') {
      const body = (await readJson(request, 10_000)) as { email?: unknown; password?: unknown } | null;
      if (typeof body?.email !== 'string' || typeof body.password !== 'string') throw new AdminError('invalid', 'Enter an e-mail address and a password.');
      const session = await auth.signIn(body.email.trim(), body.password, request.socket.remoteAddress ?? '');
      return sendJson(response, 200, { status: 'ok', user: session.user }, setCookie(session.token, session.maxAge));
    }

    const user = auth.user(token);
    if (!user) throw new AdminError('signed-out', 'Please sign in.');

    if (route === 'DELETE session') {
      auth.signOut(token);
      database.log(user.name, 'sign-out');
      return sendJson(response, 200, {}, setCookie('', 0));
    }
    if (area === 'items') {
      const [kind, id, action] = rest;
      if (method === 'GET' && !kind) return sendJson(response, 200, database.items.list());
      if (method === 'GET' && !id) return sendJson(response, 200, database.items.list(kindOf(kind)));
      if (method === 'POST' && !kind) {
        const inputs = await readJson(request);
        if (!Array.isArray(inputs) || inputs.length > 2000) throw new AdminError('invalid', 'Expected a list of items.');
        for (const input of inputs as SaveInput[]) {
          kindOf(String(input?.kind));
          if (typeof input.id !== 'string' || !['draft', 'published', 'hidden'].includes(input.status)) throw new AdminError('invalid', 'An item is incomplete.');
        }
        return sendJson(response, 200, database.items.saveMany(inputs as SaveInput[], user.name));
      }
      if (method === 'DELETE' && id) {
        database.items.remove(kindOf(kind), id, user.name);
        return sendJson(response, 200, {});
      }
      if (method === 'GET' && action === 'history') return sendJson(response, 200, database.items.history(kindOf(kind), id));
      if (method === 'POST' && action === 'restore') {
        const { version } = (await readJson(request, 1000)) as { version: number };
        return sendJson(response, 200, database.items.restore(kindOf(kind), id, Number(version), user.name));
      }
    }
    if (route === 'GET removed') return sendJson(response, 200, database.items.removed());
    if (route === 'POST files') {
      const name = decodeURIComponent(String(request.headers['x-file-name'] ?? 'file'));
      return sendJson(response, 200, await storeFile(await readBody(request, MAX_FILE_BYTES), name, user));
    }
    if (route === 'GET release-preview') return sendJson(response, 200, await publisher.preview());
    if (route === 'POST preview') {
      const result = await alone(() => publisher.tryOut());
      await files.removeOldPreviews();
      database.log(user.name, 'preview');
      return sendJson(response, 200, result);
    }
    if (route === 'GET releases') return sendJson(response, 200, releases());
    if (route === 'POST releases') {
      const [number, action] = rest;
      if (action === 'restore') await alone(() => publisher.restore(Number(number), user.name));
      else {
        const body = (await readJson(request, 100_000)) as { title?: unknown; notes?: unknown };
        const title = zLocalizedText.safeParse(body?.title ?? {});
        const notes = zLocalizedText.safeParse(body?.notes ?? {});
        if (!title.success || !notes.success) throw new AdminError('invalid', 'The title or the notes are not valid.');
        await alone(() => publisher.publish({ title: title.data, notes: notes.data, who: user.name }));
      }
      return sendJson(response, 200, releases()[0]);
    }
    if (route === 'GET audit') return sendJson(response, 200, database.audit(Number(url.searchParams.get('limit') ?? 200) || 200));
    if (route === 'GET storage') return sendJson(response, 200, database.files.stats());
    throw new AdminError('not-found', 'This address does not exist.');
  };

  /** What the apps download. Public, read-only, without cookies, and the same as the production bucket. */
  const content = async (request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> => {
    const shared = {
      'access-control-allow-origin': '*',
      'cross-origin-resource-policy': 'cross-origin',
      'x-content-type-options': 'nosniff',
      // Nothing in here may ever run, even when somebody opens a file directly.
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    };
    if (request.method === 'OPTIONS') {
      response.writeHead(204, { ...shared, 'access-control-allow-methods': 'GET, HEAD', 'access-control-allow-headers': '*', 'access-control-max-age': '86400' });
      response.end();
      return;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') throw new AdminError('not-found', 'Content can only be read.');
    const [folder, name = ''] = url.pathname.slice('/content/'.length).split('/');
    const send = (body: Uint8Array | string, headers: Record<string, string>) => {
      response.writeHead(200, { ...shared, ...headers, 'content-length': String(Buffer.byteLength(body)) });
      response.end(request.method === 'HEAD' ? undefined : body);
    };
    if (folder === 'channels' && name.endsWith('.json')) {
      const channel = await files.readChannel(name.slice(0, -'.json'.length));
      if (channel) return send(channel, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' });
    }
    if (folder === 'files') {
      const bytes = await files.read(name);
      if (bytes) return send(bytes, { 'content-type': sniffMime(bytes) ?? 'application/json; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' });
    }
    response.writeHead(404, { ...shared, 'content-type': 'application/json' });
    response.end('{}');
  };

  return createServer((request, response) => {
    const handle = async () => {
      const url = new URL(request.url ?? '/', 'http://localhost');
      if (url.pathname.startsWith('/content/')) return content(request, response, url);
      if (url.pathname.startsWith('/api/admin/')) return adminApi(request, response, url);
      if (url.pathname === '/health') return sendJson(response, 200, { ok: true, release: database.releases.list()[0]?.manifest.release ?? null });
      throw new AdminError('not-found', 'This address does not exist.');
    };
    handle().catch((error: unknown) => sendError(response, error));
  });
}
