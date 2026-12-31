import { AdminError, contentPaths, type AdminBackend, type AdminErrorCode } from '@zero1/core';

/** Whoever has no answer by then will not get one. It must not hold up what is saved after it. */
const ANSWER_LIMIT_MS = 60_000;

/** Talks to the local content server. Used when no Supabase project is configured. */
export function createDemoBackend(baseUrl = ''): AdminBackend {
  const call = async <T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> => {
    const isFile = body instanceof Uint8Array;
    // Files and releases may take long.
    const isQuick = method === 'GET' || path.startsWith('items');
    let response: Response;
    try {
      response = await fetch(`${baseUrl}/api/admin/${path}`, {
        method,
        credentials: 'same-origin',
        headers: { 'x-zero1-admin': '1', ...(body !== undefined && !isFile ? { 'content-type': 'application/json' } : {}), ...headers },
        body: body === undefined ? undefined : isFile ? (body as Uint8Array<ArrayBuffer>) : JSON.stringify(body),
        signal: isQuick ? AbortSignal.timeout(ANSWER_LIMIT_MS) : undefined,
      });
    } catch {
      throw new AdminError('offline', 'The content server cannot be reached.');
    }
    const answer = (await response.json().catch(() => null)) as { error?: { code: AdminErrorCode; message: string; details?: string[] } } | null;
    if (response.ok) return answer as T;
    // The development proxy answers without a body when the server is not running.
    if (!answer?.error) throw new AdminError('offline', 'The content server cannot be reached.');
    throw new AdminError(answer.error.code, answer.error.message, answer.error.details);
  };
  const itemPath = (kind: string, id: string) => `items/${kind}/${encodeURIComponent(id)}`;

  return {
    kind: 'demo',
    currentUser: async () => (await call<{ user: Awaited<ReturnType<AdminBackend['currentUser']>> }>('GET', 'session')).user,
    signIn: (email, password) => call('POST', 'session', { email, password }),
    submitCode: () => Promise.reject(new AdminError('invalid', 'The demo server does not use codes.')),
    signOut: () => call('DELETE', 'session'),
    list: (kind) => call('GET', `items/${kind}`),
    listAll: () => call('GET', 'items'),
    save: async (input) => (await call<never[]>('POST', 'items', [input]))[0],
    saveMany: (inputs) => call('POST', 'items', inputs),
    remove: (kind, id) => call('DELETE', itemPath(kind, id)),
    removed: () => call('GET', 'removed'),
    history: (kind, id) => call('GET', `${itemPath(kind, id)}/history`),
    restore: (kind, id, version) => call('POST', `${itemPath(kind, id)}/restore`, { version }),
    uploadFile: (bytes, _mime, name) => call('POST', 'files', bytes, { 'x-file-name': encodeURIComponent(name.slice(0, 200)) }),
    fileUrl: (file) => `${baseUrl}/content/${contentPaths.file(file.hash)}`,
    previewRelease: () => call('GET', 'release-preview'),
    publish: (input) => call('POST', 'releases', input),
    releases: () => call('GET', 'releases'),
    restoreRelease: (release) => call('POST', `releases/${release}/restore`),
    createPreview: () => call('POST', 'preview'),
    audit: (limit) => call('GET', `audit?limit=${limit}`),
    storage: () => call('GET', 'storage'),
  };
}
