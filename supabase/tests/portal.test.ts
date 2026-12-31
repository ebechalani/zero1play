// The whole way through the cloud: the portal's own code and the real publishing function
// against a stand-in for Supabase, and an app that downloads what comes out.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  contentPaths, createContentClient, createContentManager, createMemoryStorage, createSigningKey, CORE_PACK_ID, sha256, zActivity, zResource,
  type AdminBackend, type FileRef, type SaveInput,
} from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { createClient } from '@supabase/supabase-js';
import { createSupabaseBackend } from '../../apps/admin/src/backend/supabase.ts';
import { openPlatform, TOTP_CODE } from './platform.ts';

const PASSWORD = 'Only-For-Tests-1';
const time = '2026-01-01T00:00:00.000Z';
const name = (word: string) => ({ en: word, fr: word, ar: word });
const svg = (color: string, extra = '') => new TextEncoder().encode(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 30">${extra}<circle cx="20" cy="15" r="9" fill="${color}"/></svg>`);

let platform: Awaited<ReturnType<typeof openPlatform>>;
let key: Awaited<ReturnType<typeof createSigningKey>>;

/** A browser with nobody signed in yet. */
const person = () => {
  const client = createClient(platform.url, platform.publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return createSupabaseBackend(platform.url, platform.publishableKey, client);
};
const signedIn = async (email = 'one@example.test', password = PASSWORD): Promise<AdminBackend> => {
  const someone = person();
  expect(await someone.signIn(email, password)).toMatchObject({ status: 'ok' });
  return someone;
};
const picture = (id: string, image: FileRef, extra: Partial<SaveInput> = {}): SaveInput =>
  ({ kind: 'resource', id, status: 'published', inCore: true, baseVersion: null, data: zResource.parse({ id, version: 1, kind: 'object', name: name(id), category: 'toys', image, createdAt: time, updatedAt: time }), ...extra }) as SaveInput;
const memory = (id: string, items: string[]): SaveInput => ({
  kind: 'activity', id, status: 'published', inCore: true, baseVersion: null,
  data: zActivity.parse({ schema: 1, id, version: 1, engine: { id: 'memory', version: '1.0.0' }, title: name(id), config: { items, levels: { 1: { pairs: 2 } } }, createdAt: time, updatedAt: time }),
});
/** The address that docs/DEPLOYMENT.md puts into the apps. */
const contentUrl = () => `${platform.url}/storage/v1/object/public/content`;
/** An installed app that knows nothing but the address and the public key. */
const device = async (channel?: string) => {
  const content = createContentManager({
    storage: createMemoryStorage(),
    client: createContentClient({ baseUrl: contentUrl(), retryDelaysMs: [] }),
    trustedKeys: { [key.keyId]: key.publicKey },
    appVersion: '1.0.0',
    engineVersions: Object.fromEntries(Object.values(ENGINES).map(({ id, version }) => [id, version])),
    starter: null,
    channel,
  });
  await content.load();
  return content;
};

beforeAll(async () => {
  key = await createSigningKey();
  platform = await openPlatform({ ZERO1_PORTAL_ORIGIN: 'https://admin.example.test', ZERO1_SIGNING_KEY: JSON.stringify({ keyId: key.keyId, privateKey: key.privateKey }) });
  // The bundle that is sent to Supabase can be tested in the same way:
  // PUBLISH_FUNCTION=../functions/publish/index.js npx vitest run supabase/tests/portal.test.ts
  await import(/* @vite-ignore */ process.env.PUBLISH_FUNCTION ?? '../functions-src/publish.ts');
  await platform.addAccount('one@example.test', PASSWORD, 'One');
  await platform.addAccount('two@example.test', PASSWORD, 'Two');
  await platform.addAccount('stranger@example.test', PASSWORD);
}, 60_000);
afterAll(() => platform.close());

describe('who may come in', () => {
  it('lets administrators in, and nobody else', async () => {
    const one = await signedIn();
    expect(await one.currentUser()).toMatchObject({ email: 'one@example.test', name: 'One' });
    await one.signOut();
    expect(await one.currentUser()).toBeNull();

    await expect(person().signIn('one@example.test', 'guess')).rejects.toMatchObject({ code: 'wrong-credentials' });
    const stranger = person();
    await expect(stranger.signIn('stranger@example.test', PASSWORD)).rejects.toMatchObject({ code: 'wrong-credentials' });
    expect(await stranger.currentUser()).toBeNull();
  });

  it('shows nothing to visitors, and takes nothing from them', async () => {
    const visitor = person();
    for (const ask of [() => visitor.listAll(), () => visitor.releases(), () => visitor.audit(5), () => visitor.storage(), () => visitor.publish({ title: {}, notes: {} }), () => visitor.createPreview()]) {
      await expect(ask()).rejects.toMatchObject({ code: 'signed-out' });
    }
    await expect(visitor.uploadFile(svg('red'), 'image/svg+xml', 'red.svg')).rejects.toBeTruthy();
    expect(platform.files.size).toBe(0);
  });

  it('asks for the code of an authenticator app once there is one, also in the database and when publishing', async () => {
    const guarded = await platform.addAccount('guarded@example.test', PASSWORD, 'Guarded');
    const first = await signedIn(guarded.email);
    const security = first.security!;
    expect(await security.hasAuthenticator()).toBe(false);
    // Somebody who begins and gives up can begin again.
    await security.startAuthenticator();
    const { id, qrCode, secret } = await security.startAuthenticator();
    expect(decodeURIComponent(qrCode)).toMatch(/^data:image\/svg\+xml,<svg .*<\/svg>$/);
    expect(secret).toMatch(/^[A-Z2-7]+$/);
    await expect(security.confirmAuthenticator(id, '000000')).rejects.toMatchObject({ code: 'wrong-credentials' });
    expect(await security.hasAuthenticator()).toBe(false);
    await security.confirmAuthenticator(id, TOTP_CODE);
    expect(await security.hasAuthenticator()).toBe(true);
    expect(await first.currentUser()).toMatchObject({ name: 'Guarded' });

    // The password alone: no name, no data, no release.
    const thief = person();
    expect(await thief.signIn(guarded.email, PASSWORD)).toEqual({ status: 'code-needed' });
    expect(await thief.currentUser()).toBeNull();
    await expect(thief.listAll()).rejects.toMatchObject({ code: 'signed-out' });
    await expect(thief.save(memory('stolen', []))).rejects.toMatchObject({ code: 'signed-out' });
    await expect(thief.publish({ title: {}, notes: {} })).rejects.toMatchObject({ code: 'signed-out' });
    await expect(thief.security!.removeAuthenticator()).rejects.toMatchObject({ code: 'signed-out' });
    await expect(thief.submitCode('000000')).rejects.toMatchObject({ code: 'wrong-credentials' });

    const owner = person();
    expect(await owner.signIn(guarded.email, PASSWORD)).toEqual({ status: 'code-needed' });
    expect(await owner.submitCode(TOTP_CODE)).toMatchObject({ status: 'ok', user: { name: 'Guarded' } });
    await owner.security!.removeAuthenticator();
    expect(await owner.currentUser()).toMatchObject({ name: 'Guarded' });
    await signedIn(guarded.email);
  });

  it('changes a password', async () => {
    const { email } = await platform.addAccount('forgetful@example.test', PASSWORD, 'Forgetful');
    const someone = await signedIn(email);
    await expect(someone.security!.changePassword('short')).rejects.toMatchObject({ code: 'invalid' });
    await someone.security!.changePassword('Another-Test-Word-2');
    await expect(person().signIn(email, PASSWORD)).rejects.toMatchObject({ code: 'wrong-credentials' });
    await signedIn(email, 'Another-Test-Word-2');
  });
});

describe('from upload to the children', () => {
  let one: AdminBackend;
  let two: AdminBackend;
  beforeEach(async () => {
    one = await signedIn();
    two = await signedIn('two@example.test');
  });

  it('stores pictures under their hash, without scripts, for everybody to download', async () => {
    const file = await one.uploadFile(svg('red', '<script>alert(1)</script>'), 'image/svg+xml', 'كرة حمراء.svg');
    expect(file).toMatchObject({ mime: 'image/svg+xml', name: 'كرة حمراء.svg', width: 40, height: 30 });
    const response = await fetch(one.fileUrl(file));
    expect(response.headers.get('content-type')).toBe('image/svg+xml');
    expect(response.headers.get('cache-control')).toBe('max-age=31536000');
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(await sha256(bytes)).toBe(file.hash);
    expect(new TextDecoder().decode(bytes)).not.toContain('script');

    // The other administrator has the same picture. Nothing is stored twice.
    expect(await two.uploadFile(svg('red', '<script>alert(1)</script>'), 'image/svg+xml', 'ball.svg')).toMatchObject({ hash: file.hash });
    expect(await one.storage()).toMatchObject({ files: 1, bytes: file.bytes });
    await expect(one.uploadFile(new TextEncoder().encode('<html><script>1</script></html>'), 'image/png', 'cat.png')).rejects.toMatchObject({ code: 'invalid' });
  });

  it('saves with versions, notices conflicts, keeps history and brings things back', async () => {
    const image = await one.uploadFile(svg('blue'), 'image/svg+xml', 'blue.svg');
    const saved = await one.save(picture('ball', image));
    expect(saved).toMatchObject({ version: 1, updatedBy: 'One' });
    const renamed = { ...picture('ball', image), data: { ...saved.data, name: name('blue ball') }, baseVersion: 1 } as SaveInput;
    expect(await two.save(renamed)).toMatchObject({ version: 2, updatedBy: 'Two' });
    await expect(one.save(renamed)).rejects.toMatchObject({ code: 'conflict' });
    await expect(one.save(picture('ball', image))).rejects.toMatchObject({ code: 'conflict' });
    await expect(one.saveMany([picture('kite', image), renamed])).rejects.toMatchObject({ code: 'conflict' });
    expect((await one.list('resource')).map(({ id }) => id)).toEqual(['ball']);

    expect((await one.history('resource', 'ball')).map((entry) => [entry.version, entry.savedBy])).toEqual([[2, 'Two'], [1, 'One']]);
    expect(await one.restore('resource', 'ball', 1)).toMatchObject({ version: 3, data: { name: name('ball') } });
    await one.remove('resource', 'ball');
    expect(await one.list('resource')).toEqual([]);
    expect(await one.removed()).toMatchObject([{ id: 'ball', name: 'ball' }]);
    await expect(one.remove('resource', 'ball')).rejects.toMatchObject({ code: 'not-found' });
    await one.restore('resource', 'ball', 3);
    const other = await one.uploadFile(svg('yellow'), 'image/svg+xml', 'yellow.svg');
    await one.saveMany([picture('kite', other), memory('toys', ['ball', 'kite'])]);
  });

  it('treats what was deleted as gone: saving it is a conflict, and something new can have its id', async () => {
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

  it('publishes to apps that know the public key, and goes back to an earlier release', async () => {
    expect((await fetch(`${contentUrl()}/${contentPaths.channel('stable')}`)).ok).toBe(false);
    expect(await one.previewRelease()).toMatchObject({ nextRelease: 1, problems: [] });
    expect(await one.publish({ title: name('First toys'), notes: {} })).toMatchObject({ release: 1, publishedBy: 'One', current: true });

    const tablet = await device();
    expect(await tablet.check()).toMatchObject({ release: 1, title: name('First toys') });
    expect(await tablet.install([CORE_PACK_ID])).toBe(true);
    const { manifest } = await tablet.packFiles(CORE_PACK_ID);
    expect(manifest.activities.map(({ id }) => id)).toEqual(['toys']);
    const [{ image }] = manifest.resources;
    expect(await sha256((await tablet.readFile(image!.hash))!.bytes)).toBe(image!.hash);

    await two.remove('activity', 'toys');
    expect(await two.publish({ title: name('Without toys'), notes: {} })).toMatchObject({ release: 2, publishedBy: 'Two' });
    expect(await one.restoreRelease(1)).toMatchObject({ release: 3, restoredFrom: 1, title: name('First toys') });
    expect((await one.releases()).map((entry) => [entry.release, entry.current])).toEqual([[3, true], [2, false], [1, false]]);
    expect((await one.audit(100)).map(({ action, who }) => `${who} ${action}`)).toEqual(expect.arrayContaining(['One upload', 'Two update', 'One create', 'Two publish', 'One restore-release']));
    await expect(one.restoreRelease(99)).rejects.toMatchObject({ code: 'not-found' });
  });

  it('gives one of two people who publish at the same moment a clear answer', async () => {
    const results = await Promise.allSettled([one.publish({ title: name('A'), notes: {} }), two.publish({ title: name('B'), notes: {} })]);
    const failed = results.filter((result) => result.status === 'rejected');
    for (const { reason } of failed) expect(reason).toMatchObject({ code: 'busy' });
    const numbers = (await one.releases()).map(({ release }) => release);
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(numbers[0]).toBe(3 + results.length - failed.length);
    expect((await (await device()).check())?.release).toBe(numbers[0]);
  });

  it('shows a preview to people who know its name only', async () => {
    const before = (await one.releases())[0].release;
    const saved = (await one.list('resource'))[0];
    await one.save({ ...saved, data: { ...saved.data, name: name('secret ball') }, baseVersion: saved.version } as SaveInput);
    const { channel } = await one.createPreview();
    expect(channel).not.toBe('stable');
    expect(await (await device(channel)).check()).not.toBeNull();
    expect((await one.releases())[0].release).toBe(before);
    expect((await (await device()).check())?.release).toBe(before);
  });

  it('loses nothing in a library with more things than Supabase gives in one answer', async () => {
    const image = await one.uploadFile(svg('green'), 'image/svg+xml', 'green.svg');
    const many = Array.from({ length: 1100 }, (_, index) => picture(`thing-${String(index).padStart(4, '0')}`, image));
    expect(await one.saveMany(many)).toHaveLength(1100);
    expect(await one.listAll()).toHaveLength(1102);
    const { release } = await one.publish({ title: name('Many things'), notes: {} });
    const tablet = await device();
    expect((await tablet.check())?.release).toBe(release);
    await tablet.install([CORE_PACK_ID]);
    const { resources } = (await tablet.packFiles(CORE_PACK_ID)).manifest;
    expect(new Set(resources.map(({ id }) => id)).size).toBe(1102 - (await one.list('activity')).length);
  }, 60_000);
});

describe('somebody who may not come in any more', () => {
  it('is sent to the door, and never told that something is gone', async () => {
    const { email } = await platform.addAccount('careful@example.test', PASSWORD, 'Careful');
    const [here, there] = [await signedIn(email), await signedIn(email)];
    const { version } = await there.save(memory('chess', []));
    const { id } = await here.security!.startAuthenticator();
    await here.security!.confirmAuthenticator(id, TOTP_CODE);

    // The database hides everything from the other window now. That must not look like an empty library.
    const signedOut = { code: 'signed-out' };
    await expect(there.listAll()).rejects.toMatchObject(signedOut);
    await expect(there.list('activity')).rejects.toMatchObject(signedOut);
    await expect(there.remove('activity', 'chess')).rejects.toMatchObject(signedOut);
    expect((await here.list('activity')).map((item) => `${item.id} ${item.version}`)).toEqual([`chess ${version}`]);
    await here.remove('activity', 'chess');
  });
});
