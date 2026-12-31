// Drives the real server over HTTP through the same client the portal uses.
import { mkdtemp, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { sha256, zActivity, zResource, type AdminBackend, type FileRef, type SaveInput } from '@zero1/core';
import { createDemoBackend } from '../../../apps/admin/src/backend/demo.ts';
import { hashPassword } from './auth.ts';
import { createContentServer } from './server.ts';
import { openWorkspace, type Workspace } from './workspace.ts';

const time = '2026-01-01T00:00:00.000Z';
const svg = (color: string) => new TextEncoder().encode(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 30"><circle cx="20" cy="15" r="9" fill="${color}"/></svg>`);
const name = (word: string) => ({ en: word, fr: word, ar: word });

let folder: string;
let workspace: Workspace;
let server: ReturnType<typeof createContentServer>;
let base: string;
const plainFetch = globalThis.fetch;

/** A browser profile: keeps its cookie. */
function person(): AdminBackend {
  let cookie = '';
  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const response = await plainFetch(input, { ...init, headers: { ...(init.headers as object), cookie } });
    for (const set of response.headers.getSetCookie()) cookie = set.split(';')[0];
    return response;
  });
  const own = globalThis.fetch;
  const backend = createDemoBackend(base);
  // Every call uses the cookie of this person, also when several take turns.
  return new Proxy(backend, {
    get: (target, key: keyof AdminBackend) => {
      const value = target[key];
      return typeof value === 'function'
        ? (...args: unknown[]) => {
            vi.stubGlobal('fetch', own);
            return (value as (...all: unknown[]) => unknown)(...args);
          }
        : value;
    },
  });
}
const signedIn = async (email = 'one@example.test') => {
  const someone = person();
  expect(await someone.signIn(email, 'correct horse')).toMatchObject({ status: 'ok' });
  return someone;
};
const raw = (path: string, init?: RequestInit) => plainFetch(base + path, init);

const picture = (id: string, image: FileRef, extra: Partial<SaveInput> = {}): SaveInput => ({
  kind: 'resource', id, status: 'published', inCore: true, baseVersion: null,
  data: zResource.parse({ id, version: 1, kind: 'object', name: name(id), category: 'toys', image, createdAt: time, updatedAt: time }), ...extra,
});
const memory = (id: string, items: string[]): SaveInput => ({
  kind: 'activity', id, status: 'published', inCore: true, baseVersion: null,
  data: zActivity.parse({ schema: 1, id, version: 1, engine: { id: 'memory', version: '1.0.0' }, title: name(id), config: { items, levels: { 1: { pairs: 2 } } }, createdAt: time, updatedAt: time }),
});

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'zero1-server-'));
  workspace = await openWorkspace(folder);
  const password = await hashPassword('correct horse');
  workspace.database.admins.add({ id: 'a1', email: 'one@example.test', name: 'One', password });
  workspace.database.admins.add({ id: 'a2', email: 'two@example.test', name: 'Two', password });
  server = createContentServer({ database: workspace.database, files: workspace.files, signingKey: workspace.key });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  workspace.database.close();
  await rm(folder, { recursive: true, force: true });
});
afterEach(() => vi.unstubAllGlobals());

describe('who may come in', () => {
  it('answers nothing private to strangers', async () => {
    for (const path of ['items', 'items/resource', 'removed', 'releases', 'release-preview', 'audit', 'storage']) expect((await raw(`/api/admin/${path}`)).status, path).toBe(401);
    expect(await person().currentUser()).toBeNull();
  });
  it('signs in, stays signed in, and signs out', async () => {
    const someone = await signedIn();
    expect(await someone.currentUser()).toEqual({ id: 'a1', email: 'one@example.test', name: 'One' });
    await someone.signOut();
    expect(await someone.currentUser()).toBeNull();
    await expect(someone.listAll()).rejects.toMatchObject({ code: 'signed-out' });
  });
  it('keeps the session out of reach of scripts and other sites', async () => {
    const response = await raw('/api/admin/session', { method: 'POST', headers: { 'x-zero1-admin': '1' }, body: JSON.stringify({ email: 'one@example.test', password: 'correct horse' }) });
    const cookie = response.headers.get('set-cookie')!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(await response.text()).not.toContain('scrypt');
    // A form on another site can send a cookie in old browsers, but not this header.
    const forged = await raw('/api/admin/releases', { method: 'POST', headers: { cookie: cookie.split(';')[0] }, body: '{}' });
    expect(forged.status).toBe(401);
  });
  it('does not listen to a site that lets its own name lead to this computer', async () => {
    const ask = (host: string) =>
      new Promise<number | undefined>((resolve, reject) => {
        const body = JSON.stringify({ email: 'one@example.test', password: 'correct horse' });
        const headers = { host, 'x-zero1-admin': '1', 'content-length': Buffer.byteLength(body) };
        const asked = request(`${base}/api/admin/session`, { method: 'POST', headers }, (response) => resolve(response.resume().statusCode));
        asked.on('error', reject).end(body);
      });
    for (const host of ['evil.example', 'evil.example:4010', 'localhost.evil.example', '127.0.0.1.evil.example']) expect(await ask(host), host).toBe(401);
    // A tablet in the same network uses the number of the computer.
    for (const host of ['localhost:4010', '127.0.0.1:4010', '192.168.1.20:5174', '[::1]:4010']) expect(await ask(host), host).toBe(200);
  });
  it('slows down guessing, and says the same for a wrong address and a wrong password', async () => {
    const guesser = person();
    const tries: string[] = [];
    for (let i = 0; i < 6; i++) await guesser.signIn('nobody@example.test', `guess ${i}`).catch((error) => tries.push(error.code));
    expect(tries).toEqual([...Array<string>(5).fill('wrong-credentials'), 'too-many-attempts']);
    workspace.database.sessions.remove('none');
  });
});

describe('from upload to the children', () => {
  // The guessing above has blocked this address for a while, like a real attacker would be.
  beforeAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    server = createContentServer({ database: workspace.database, files: workspace.files, signingKey: workspace.key });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  it('stores pictures under their hash, cleaned and measured', async () => {
    const one = await signedIn();
    const file = await one.uploadFile(svg('red'), 'image/svg+xml', 'كرة حمراء.svg');
    expect(file).toMatchObject({ mime: 'image/svg+xml', name: 'كرة حمراء.svg', width: 40, height: 30 });
    const response = await raw(`/content/files/${file.hash}`);
    expect(response.headers.get('content-type')).toBe('image/svg+xml');
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(response.headers.get('cache-control')).toContain('immutable');
    expect(response.headers.get('content-security-policy')).toContain('sandbox');
    expect(await sha256(new Uint8Array(await response.arrayBuffer()))).toBe(file.hash);
    expect(await one.uploadFile(svg('red'), 'image/svg+xml', 'again.svg')).toMatchObject({ hash: file.hash });
    expect((await one.storage()).files).toBe(1);
  });
  it('refuses what only pretends to be a picture, and removes scripts', async () => {
    const one = await signedIn();
    const text = (content: string) => new TextEncoder().encode(content);
    await expect(one.uploadFile(text('<html><script>alert(1)</script></html>'), 'image/png', 'cat.png')).rejects.toMatchObject({ code: 'invalid' });
    const file = await one.uploadFile(text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9" onload="alert(1)"><script>alert(2)</script><circle r="3"/></svg>'), 'image/svg+xml', 'x.svg');
    const clean = await (await raw(`/content/files/${file.hash}`)).text();
    expect(clean).toContain('circle');
    expect(clean).not.toMatch(/script|onload|alert/);
  });
  it('never opens files outside its folder', async () => {
    for (const path of ['/content/files/..%2f..%2fsigning-key.json', '/content/files/../../signing-key.json', '/content/channels/..%2f..%2fsigning-key.json', '/content/files/', '/content/files/%2e%2e']) {
      const response = await raw(path);
      expect(response.status, path).toBe(404);
      expect(await response.text()).not.toContain('privateKey');
    }
  });
  it('saves with versions, notices conflicts, keeps history and brings things back', async () => {
    const [one, two] = [await signedIn(), await signedIn('two@example.test')];
    const image = await one.uploadFile(svg('blue'), 'image/svg+xml', 'blue.svg');
    const saved = await one.save(picture('ball', image));
    expect(saved).toMatchObject({ version: 1, updatedBy: 'One' });
    const renamed = { ...picture('ball', image), data: { ...saved.data, name: name('blue ball') }, baseVersion: 1 } as SaveInput;
    expect(await two.save(renamed)).toMatchObject({ version: 2, updatedBy: 'Two' });
    await expect(one.save({ ...renamed, baseVersion: 1 })).rejects.toMatchObject({ code: 'conflict' });
    await expect(one.save(picture('ball', image))).rejects.toMatchObject({ code: 'conflict' });
    expect((await one.history('resource', 'ball')).map((entry) => [entry.version, entry.savedBy])).toEqual([[2, 'Two'], [1, 'One']]);
    expect(await one.restore('resource', 'ball', 1)).toMatchObject({ version: 3, data: { name: name('ball') } });

    await one.remove('resource', 'ball');
    expect(await one.list('resource')).toEqual([]);
    expect(await one.removed()).toMatchObject([{ id: 'ball', name: 'ball' }]);
    expect(await one.restore('resource', 'ball', 3)).toMatchObject({ version: 4 });
    expect(await one.list('resource')).toHaveLength(1);
  });
  it('treats what was deleted as gone: saving it is a conflict, and something new can have its id', async () => {
    const [one, two] = [await signedIn(), await signedIn('two@example.test')];
    const pets = { kind: 'tag', id: 'pets', data: { id: 'pets', name: name('pets') }, status: 'published', inCore: true, baseVersion: null } as SaveInput;
    await one.save(pets);
    await two.remove('tag', 'pets');
    await expect(one.save({ ...pets, baseVersion: 1 })).rejects.toMatchObject({ code: 'conflict' });
    expect(await one.list('tag')).toEqual([]);
    const { version } = await one.save(pets);
    expect(version).toBeGreaterThan(1);
    await expect(two.save(pets)).rejects.toMatchObject({ code: 'conflict' });
    await one.remove('tag', 'pets');
  });
  it('does not let anybody wait for ever, except for files', async () => {
    const one = await signedIn();
    // A minute has passed without an answer.
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort(new DOMException('signal timed out', 'TimeoutError')));
    await expect(one.saveMany([])).rejects.toMatchObject({ code: 'offline' });
    await expect(one.listAll()).rejects.toMatchObject({ code: 'offline' });
    expect(await one.uploadFile(svg('blue'), 'image/svg+xml', 'blue.svg')).toMatchObject({ mime: 'image/svg+xml' });
    vi.restoreAllMocks();
  });
  it('saves many things at once, or nothing at all', async () => {
    const one = await signedIn();
    const image = await one.uploadFile(svg('green'), 'image/svg+xml', 'green.svg');
    const broken = { ...picture('broken', image), data: { id: 'broken' } } as unknown as SaveInput;
    await expect(one.saveMany([picture('kite', image), broken])).rejects.toMatchObject({ code: 'invalid' });
    expect((await one.list('resource')).map((item) => item.id)).toEqual(['ball']);
    expect(await one.saveMany([picture('kite', image)])).toHaveLength(1);
  });
  it('publishes, announces the release to the apps, and can go back', async () => {
    const one = await signedIn();
    expect((await raw('/content/channels/stable.json')).status).toBe(404);
    await one.save(memory('toys', ['ball', 'kite']));
    expect(await one.previewRelease()).toMatchObject({ nextRelease: 1, problems: [] });
    expect(await one.publish({ title: name('First toys'), notes: {} })).toMatchObject({ release: 1, publishedBy: 'One', current: true });

    const channel = await (await raw('/content/channels/stable.json')).json();
    const release = await (await raw(`/content/files/${channel.manifest.hash}`)).json();
    const manifest = await (await raw(`/content/files/${release.packs[0].manifest.hash}`)).json();
    expect(manifest.activities.map((entry: { id: string }) => entry.id)).toEqual(['toys']);
    for (const file of manifest.files) expect((await raw(`/content/files/${file.hash}`)).status).toBe(200);

    await one.remove('activity', 'toys');
    expect(await one.publish({ title: name('Without toys'), notes: {} })).toMatchObject({ release: 2 });
    expect(await one.restoreRelease(1)).toMatchObject({ release: 3, restoredFrom: 1, title: name('First toys') });
    expect((await one.releases()).map((entry) => [entry.release, entry.current])).toEqual([[3, true], [2, false], [1, false]]);
    expect((await one.audit(50)).map((entry) => entry.action)).toEqual(expect.arrayContaining(['sign-in', 'upload', 'create', 'publish', 'restore-release']));
  });
  it('offers a preview under a secret name and forgets it after a day', async () => {
    const one = await signedIn();
    const { channel } = await one.createPreview();
    expect((await raw(`/content/channels/${channel}.json`)).status).toBe(200);
    const old = join(folder, 'public', 'channels', 'preview-old.json');
    await writeFile(old, '{}');
    await utimes(old, new Date(0), new Date(0));
    await one.createPreview();
    expect(await readdir(join(folder, 'public', 'channels'))).not.toContain('preview-old.json');
    expect((await one.releases())[0].release).toBe(3);
  });
  it('explains mistakes instead of failing', async () => {
    const one = await signedIn();
    await expect(one.list('nonsense' as never)).rejects.toMatchObject({ code: 'not-found' });
    await expect(one.restoreRelease(99)).rejects.toMatchObject({ code: 'not-found' });
    await expect(one.restore('resource', 'ball', 99)).rejects.toMatchObject({ code: 'not-found' });
    await expect(one.remove('resource', 'nothing')).rejects.toMatchObject({ code: 'not-found' });
    const nameless = { ...picture('ball', await one.uploadFile(svg('red'), 'image/svg+xml', 'red.svg')), data: { id: 'ball' }, baseVersion: 4 } as unknown as SaveInput;
    await expect(one.save(nameless)).rejects.toMatchObject({ code: 'invalid', details: expect.arrayContaining([expect.stringContaining('name')]) });
  });
});
