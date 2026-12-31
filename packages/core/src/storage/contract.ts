import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { zActivity, zAlbumPicture, zAttempt, zProfile, zSavedSession, type Activity, type AlbumPicture, type Mime, type Profile } from '../schema/index.ts';
import { sha256, toBytes, type Bytes } from '../util/hash.ts';
import type { ZeroStorage } from './types.ts';

export interface StorageFixture {
  /** Opens the storage. Every further call opens the same data again, as after a restart. */
  open(): Promise<ZeroStorage>;
  /** Removes what the test has left behind. */
  dispose?(): Promise<void>;
}

/**
 * What every storage has to do, whatever it is made of. Registers the tests; call it
 * from a test file for each implementation.
 */
export function describeStorage(
  name: string,
  createFixture: () => Promise<StorageFixture>,
  { survivesRestart }: { survivesRestart: boolean },
): void {
  describe(`${name} storage`, () => {
    let fixture: StorageFixture;
    let storage: ZeroStorage;
    beforeEach(async () => {
      fixture = await createFixture();
      storage = await fixture.open();
    });
    afterEach(async () => {
      await storage.close();
      await fixture.dispose?.();
    });

    describe('documents', () => {
      it('knows nothing at first', async () => {
        expect(await storage.docs('profiles').get('maya')).toBeUndefined();
        expect(await storage.docs('profiles').getAll()).toEqual([]);
        expect(await storage.docs('attempts').findBy('profileId', 'maya')).toEqual([]);
      });

      it('stores, replaces and deletes', async () => {
        const profiles = storage.docs('profiles');
        await profiles.put(profile('maya', 'Maya'));
        await profiles.putMany([profile('sami', 'Sami'), profile('lina', 'Lina'), profile('omar', 'Omar')]);
        await profiles.put(profile('maya', 'Maya Rose'));
        expect(await profiles.get('maya')).toEqual(profile('maya', 'Maya Rose'));

        await profiles.delete('sami');
        await profiles.deleteMany(['lina', 'nobody']);
        expect(await profiles.get('sami')).toBeUndefined();
        expect(ids(await profiles.getAll())).toEqual(['maya', 'omar']);
      });

      it('answers in the order of the ids', async () => {
        await storage.docs('attempts').putMany([attempt('c', 'maya', 'x'), attempt('a', 'maya', 'y'), attempt('b', 'maya', 'z')]);
        expect(ids(await storage.docs('attempts').getAll())).toEqual(['a', 'b', 'c']);
        expect(ids(await storage.docs('attempts').findBy('profileId', 'maya'))).toEqual(['a', 'b', 'c']);
      });

      it('keeps the stores apart', async () => {
        await storage.docs('activities').put(activity('farm', 'teacher'));
        await storage.docs('profiles').put(profile('farm', 'Farm'));
        await storage.kv.set('farm', 'a setting');

        await storage.docs('profiles').clear();
        expect(await storage.docs('profiles').getAll()).toEqual([]);
        expect(await storage.docs('activities').get('farm')).toEqual(activity('farm', 'teacher'));
        expect(await storage.kv.get('farm')).toBe('a setting');
      });

      it('stores all documents of a list or none', async () => {
        const list = [profile('maya', 'Maya'), withoutId(), profile('sami', 'Sami')];
        await expect(storage.docs('profiles').putMany(list)).rejects.toThrow();
        expect(await storage.docs('profiles').getAll()).toEqual([]);
      });
    });

    describe('findBy', () => {
      beforeEach(async () => {
        await storage.docs('attempts').putMany([attempt('1', 'maya', 'farm'), attempt('2', 'sami', 'farm'), attempt('3', 'maya', 'space')]);
        await storage.docs('sessions').put(session('maya', 'farm'));
        await storage.docs('pictures').putMany([picture('p1', 'maya'), picture('p2', 'sami'), picture('p3', 'maya')]);
        await storage.docs('activities').putMany([activity('farm', 'teacher'), activity('space', 'zero1'), activity('sea', 'imported')]);
      });

      it('finds by every indexed field, within one store', async () => {
        const attempts = storage.docs('attempts');
        expect(ids(await attempts.findBy('profileId', 'maya'))).toEqual(['1', '3']);
        expect(ids(await attempts.findBy('activityId', 'farm'))).toEqual(['1', '2']);
        expect(await attempts.findBy('profileId', 'nobody')).toEqual([]);
        expect(await storage.docs('sessions').findBy('profileId', 'maya')).toEqual([session('maya', 'farm')]);
        expect(ids(await storage.docs('activities').findBy('origin', 'teacher'))).toEqual(['farm']);
        expect(await storage.docs('pictures').findBy('profileId', 'maya')).toEqual([picture('p1', 'maya'), picture('p3', 'maya')]);
      });

      it('follows changes', async () => {
        const attempts = storage.docs('attempts');
        await attempts.put(attempt('1', 'sami', 'farm'));
        await storage.atomic([{ store: 'attempts', delete: '3' }]);
        expect(await attempts.findBy('profileId', 'maya')).toEqual([]);
        expect(ids(await attempts.findBy('profileId', 'sami'))).toEqual(['1', '2']);
      });

      it('also finds by a field without an index', async () => {
        expect(ids(await storage.docs('attempts').findBy('engineId', 'memory'))).toEqual(['1', '2', '3']);
        expect(await storage.docs('attempts').findBy('engineId', 'sorting')).toEqual([]);
      });
    });

    describe('settings', () => {
      it('keeps every kind of plain value', async () => {
        const values = { no: false, zero: 0, empty: '', nothing: null, list: [1, [2, { three: 3.5 }]], object: { a: { b: null } } };
        for (const [key, value] of Object.entries(values)) await storage.kv.set(key, value);
        for (const [key, value] of Object.entries(values)) expect(await storage.kv.get(key)).toEqual(value);
      });

      it('forgets a deleted key, and one that was set to undefined', async () => {
        await storage.kv.set('volume', 0.5);
        await storage.kv.set('music', true);
        await storage.kv.delete('volume');
        await storage.kv.set('music', undefined);
        expect(await storage.kv.get('volume')).toBeUndefined();
        expect(await storage.kv.get('music')).toBeUndefined();
        await storage.kv.set('volume', 0.8);
        expect(await storage.kv.get('volume')).toBe(0.8);
      });
    });

    describe('isolation', () => {
      it('is not affected by changes to something it has stored or returned', async () => {
        const profiles = storage.docs('profiles');
        const original = profile('maya', 'Maya');
        const settings = { sound: { volume: 1 } };
        await profiles.put(original);
        await storage.atomic([{ kv: 'settings', value: settings }]);

        original.name = 'Changed';
        settings.sound.volume = 0;
        (await profiles.get('maya'))!.room.items.push({ id: 'x', rewardId: 'x', x: 0, y: 0, scale: 1, flip: false });
        (await profiles.getAll())[0].name = 'Changed';
        (await profiles.findBy('name', 'Maya'))[0].avatar.color = 'changed';
        (await storage.kv.get<typeof settings>('settings'))!.sound.volume = 0;

        expect(await profiles.get('maya')).toEqual(profile('maya', 'Maya'));
        expect(await storage.kv.get('settings')).toEqual({ sound: { volume: 1 } });
      });

      it('stores a value as it was at the moment of the call', async () => {
        const doc = profile('maya', 'Maya');
        const saving = storage.docs('profiles').put(doc);
        doc.name = 'Changed';
        await saving;
        expect((await storage.docs('profiles').get('maya'))?.name).toBe('Maya');
      });

      it('carries out calls in the order they were made, even when nobody waits for them', async () => {
        const saves = Array.from({ length: 40 }, (_, round) => storage.kv.set('round', round));
        const seen = storage.kv.get('round');
        const later = storage.kv.set('round', 'later');
        await Promise.all([...saves, later]);
        expect(await seen).toBe(39);
        expect(await storage.kv.get('round')).toBe('later');
      });
    });

    describe('atomic', () => {
      it('changes several stores together', async () => {
        await storage.docs('profiles').put(profile('old', 'Old'));
        await storage.atomic([
          { store: 'activities', put: activity('farm', 'teacher') },
          { store: 'profiles', delete: 'old' },
          { kv: 'release', value: 7 },
        ]);
        expect(await storage.docs('activities').get('farm')).toEqual(activity('farm', 'teacher'));
        expect(await storage.docs('profiles').getAll()).toEqual([]);
        expect(await storage.kv.get('release')).toBe(7);
      });

      it('lets the last change to the same thing win', async () => {
        await storage.atomic([
          { store: 'profiles', put: profile('maya', 'First') },
          { store: 'profiles', delete: 'maya' },
          { store: 'profiles', put: profile('sami', 'First') },
          { store: 'profiles', put: profile('sami', 'Second') },
          { store: 'profiles', put: profile('lina', 'First') },
          { store: 'profiles', delete: 'lina' },
          { store: 'profiles', put: profile('lina', 'Again') },
          { kv: 'release', value: 1 },
          { kv: 'release', value: 2 },
        ]);
        expect((await storage.docs('profiles').getAll()).map((doc) => doc.name)).toEqual(['Again', 'Second']);
        expect(await storage.kv.get('release')).toBe(2);
      });

      it('changes nothing at all when one change in the middle fails', async () => {
        await storage.docs('profiles').put(profile('old', 'Old'));
        await storage.kv.set('release', 1);
        const failing = storage.atomic([
          { store: 'activities', put: activity('farm', 'teacher') },
          { kv: 'release', value: 2 },
          { store: 'profiles', put: withoutId() },
          { store: 'profiles', delete: 'old' },
        ]);
        await expect(failing).rejects.toThrow();
        expect(await storage.docs('activities').getAll()).toEqual([]);
        expect(await storage.kv.get('release')).toBe(1);
        expect(await storage.docs('profiles').getAll()).toEqual([profile('old', 'Old')]);

        // And it goes on working afterwards.
        await storage.kv.set('release', 3);
        expect(await storage.kv.get('release')).toBe(3);
      });

      it('refuses values that would not survive in every storage', async () => {
        class Points {
          value = 3;
        }
        const objects = [new Map([['a', 1]]), new Set([1]), new Date(0), new Uint8Array(2), new Points()];
        for (const value of [...objects, () => 1, Symbol('x'), 1n, NaN, Infinity, [undefined]]) {
          const saving = storage.atomic([{ kv: 'before', value: 1 }, { kv: 'strange', value: { value } }]);
          await expect(saving).rejects.toThrow(TypeError);
        }
        expect(await storage.kv.get('before')).toBeUndefined();
        expect(await storage.kv.get('strange')).toBeUndefined();
      });

      it('has nothing against an empty list', async () => {
        await storage.atomic([]);
        await storage.docs('profiles').putMany([]);
        await storage.docs('profiles').deleteMany([]);
        expect(await storage.docs('profiles').getAll()).toEqual([]);
      });
    });

    it('keeps every character', async () => {
      const signs = '"quoted" \'single\' \\ back\\u0041slash \n\t\u0000\u2028 % _ ? $1 {"json": [null]} \u{1D11E} \ud834';
      const text = `Zéro & Œuvre, مَرْحَبًا بِكُمْ فِي زِيرُو, ${signs}`;
      const key = 'clé "مِفْتَاح" \'\\ ? % \u{1D11E}';
      await storage.docs('profiles').put({ ...profile('maya', 'Maya'), name: text });
      await storage.kv.set(key, { [text]: text });
      expect((await storage.docs('profiles').get('maya'))?.name).toBe(text);
      expect(await storage.docs('profiles').findBy('name', text)).toHaveLength(1);
      expect(await storage.kv.get(key)).toEqual({ [text]: text });
    });

    it('keeps an unusual field name an ordinary field', async () => {
      const forged = JSON.parse('{"__proto__": {"admin": true}, "constructor": 1}');
      await storage.kv.set('forged', forged);
      const back = (await storage.kv.get<Record<string, unknown>>('forged'))!;
      expect(Object.keys(back).sort()).toEqual(['__proto__', 'constructor']);
      expect(back.admin).toBeUndefined();
    });

    it('keeps big values and many documents', async () => {
      const items = Array.from({ length: 40_000 }, (_, i) => ({ id: `item-${i}`, text: 'Little minds, big discoveries', ok: i % 2 === 0 }));
      const big: Activity = { ...activity('big', 'teacher'), config: { items } };
      const many = Array.from({ length: 2_000 }, (_, i) => attempt(`a${String(i).padStart(4, '0')}`, `child-${i % 10}`, 'farm'));
      await storage.atomic([{ store: 'activities', put: big }, ...many.map((put) => ({ store: 'attempts' as const, put }))]);
      // Compared as text, because comparing so many objects one by one takes longer than storing them.
      expect(JSON.stringify(await storage.docs('activities').get('big')) === JSON.stringify(big)).toBe(true);
      expect(JSON.stringify(await storage.docs('attempts').getAll()) === JSON.stringify(many)).toBe(true);
      expect(await storage.docs('attempts').findBy('profileId', 'child-3')).toHaveLength(200);
    });

    describe('files', () => {
      it('stores, returns and deletes', async () => {
        const [apple, voice] = [await file('<svg>apple</svg>', 'image/svg+xml'), await file('voice', 'audio/webm')];
        expect(await storage.blobs.get(apple.hash)).toBeUndefined();
        expect(await storage.blobs.has(apple.hash)).toBe(false);

        await storage.blobs.put(apple.hash, apple);
        await storage.blobs.put(voice.hash, voice);
        expect(await storage.blobs.has(apple.hash)).toBe(true);
        expect(await storage.blobs.get(apple.hash)).toEqual({ bytes: apple.bytes, mime: 'image/svg+xml' });
        expect(await storage.blobs.get(voice.hash)).toEqual({ bytes: voice.bytes, mime: 'audio/webm' });
        const sizes = new Map((await storage.blobs.list()).map(({ hash, bytes }) => [hash, bytes]));
        expect(sizes).toEqual(new Map([[apple.hash, 16], [voice.hash, 5]]));

        await storage.blobs.delete([apple.hash, 'f'.repeat(64)]);
        expect(await storage.blobs.get(apple.hash)).toBeUndefined();
        expect(await storage.blobs.has(apple.hash)).toBe(false);
        expect(await storage.blobs.list()).toEqual([{ hash: voice.hash, bytes: 5 }]);
      });

      it('names the missing ones, in the given order', async () => {
        const files = await Promise.all(Array.from({ length: 300 }, (_, i) => file(`file ${i}`)));
        await Promise.all(files.filter((_, i) => i % 3 === 0).map((stored) => storage.blobs.put(stored.hash, stored)));
        const hashes = files.map(({ hash }) => hash).reverse();
        expect(await storage.blobs.missing(hashes)).toEqual(hashes.filter((_, i) => (299 - i) % 3 !== 0));
        expect(await storage.blobs.missing([])).toEqual([]);
      });

      it('does not mind the same file twice, even at the same time', async () => {
        const apple = await file('apple');
        await Promise.all([storage.blobs.put(apple.hash, apple), storage.blobs.put(apple.hash, apple)]);
        await storage.blobs.put(apple.hash, apple);
        expect(await storage.blobs.list()).toEqual([{ hash: apple.hash, bytes: 5 }]);
        expect((await storage.blobs.get(apple.hash))?.bytes).toEqual(apple.bytes);
      });

      it('stores only the given part of a larger buffer, and empty files', async () => {
        const part = text('___apple___').subarray(3, 8);
        const [apple, nothing] = [await file(part), await file('')];
        await storage.blobs.put(apple.hash, apple);
        await storage.blobs.put(nothing.hash, nothing);
        const stored = (await storage.blobs.get(apple.hash))!.bytes;
        expect(stored).toEqual(text('apple'));
        expect(stored.buffer.byteLength).toBe(5);
        expect((await storage.blobs.get(nothing.hash))?.bytes).toEqual(new Uint8Array());
        expect(await storage.blobs.has(nothing.hash)).toBe(true);
      });

      it('is not affected by changes to something it has stored or returned', async () => {
        const apple = await file('apple');
        await storage.blobs.put(apple.hash, apple);
        apple.bytes.fill(0);
        (await storage.blobs.get(apple.hash))!.bytes.fill(0);
        expect((await storage.blobs.get(apple.hash))?.bytes).toEqual(text('apple'));
      });

      it('keeps big files', async () => {
        const bytes = new Uint8Array(12_000_000);
        for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 31) ^ (i >> 8);
        const film = await file(bytes, 'video/mp4');
        await storage.blobs.put(film.hash, film);
        expect(await sha256((await storage.blobs.get(film.hash))!.bytes)).toBe(film.hash);
      });
    });

    it('answers questions about space and safety', async () => {
      const { usage, quota } = await storage.estimate();
      for (const value of [usage, quota]) expect(value === null || value >= 0).toBe(true);
      expect(typeof (await storage.persist())).toBe('boolean');
    });

    it('finds nothing to repair when everything is fine', async () => {
      await storage.docs('profiles').put(profile('maya', 'Maya'));
      await storage.kv.set('nothing', null);
      expect(await storage.repair()).toEqual([]);
      expect(ids(await storage.docs('profiles').getAll())).toEqual(['maya']);
      expect(await storage.kv.get('nothing')).toBeNull();
    });

    it('erases everything, and can be used again right away', async () => {
      const apple = await file('apple');
      await storage.docs('profiles').put(profile('maya', 'Maya'));
      await storage.docs('attempts').put(attempt('1', 'maya', 'farm'));
      await storage.kv.set('release', 4);
      await storage.blobs.put(apple.hash, apple);

      await storage.erase();
      expect(await storage.docs('profiles').getAll()).toEqual([]);
      expect(await storage.docs('attempts').findBy('profileId', 'maya')).toEqual([]);
      expect(await storage.kv.get('release')).toBeUndefined();
      expect(await storage.blobs.list()).toEqual([]);

      await storage.blobs.put(apple.hash, apple);
      expect((await storage.blobs.get(apple.hash))?.bytes).toEqual(apple.bytes);
    });

    it.runIf(survivesRestart)('finds everything again after a restart', async () => {
      const apple = await file('apple', 'image/webp');
      await storage.docs('profiles').putMany([profile('maya', 'مَايَا'), profile('sami', 'Sami')]);
      await storage.docs('attempts').put(attempt('1', 'maya', 'farm'));
      await storage.atomic([{ kv: 'release', value: { number: 4 } }, { store: 'profiles', delete: 'sami' }]);
      await storage.blobs.put(apple.hash, apple);
      await storage.close();

      storage = await fixture.open();
      expect(await storage.docs('profiles').getAll()).toEqual([profile('maya', 'مَايَا')]);
      expect(await storage.docs('attempts').findBy('profileId', 'maya')).toEqual([attempt('1', 'maya', 'farm')]);
      expect(await storage.kv.get('release')).toEqual({ number: 4 });
      expect(await storage.blobs.get(apple.hash)).toEqual({ bytes: apple.bytes, mime: 'image/webp' });
      expect(await storage.blobs.missing([apple.hash])).toEqual([]);
    });
  });
}

const ids = (docs: { id: string }[]) => docs.map((doc) => doc.id);

const NOW = '2026-01-31T08:00:00.000Z';

const profile = (id: string, name: string): Profile =>
  zProfile.parse({ id, name, avatar: { id: 'fox', color: '#F97316' }, createdAt: NOW, lastPlayedAt: NOW });

/** What a mistake somewhere else could hand over. */
const withoutId = () => ({ ...profile('x', 'Nobody'), id: undefined }) as unknown as Profile;

const activity = (id: string, origin: Activity['origin']): Activity =>
  zActivity.parse({
    schema: 1, id, version: 1, origin, title: { en: id }, createdAt: NOW, updatedAt: NOW,
    engine: { id: 'memory', version: '1.0.0' }, config: { pairs: ['cow', 'hen'] },
  });

const play = { activityVersion: 1, difficulty: 1, startedAt: NOW, firstTry: 3, questions: 4, mistakes: 1, hints: 0, missed: ['cow'] };

const attempt = (id: string, profileId: string, activityId: string) =>
  zAttempt.parse({
    ...play, id, profileId, activityId, engineId: 'memory', worldId: null, skills: [],
    finishedAt: NOW, durationMs: 60_000, completed: true, rounds: 4, accuracy: 0.75, stars: 2,
  });

const picture = (id: string, profileId: string): AlbumPicture =>
  zAlbumPicture.parse({ id, profileId, activityId: 'paint', at: '2026-05-04T09:00:00.000Z', order: 1, hash: 'a'.repeat(64), mime: 'image/webp', bytes: 5, width: 1400, height: 1000 });
const session = (profileId: string, activityId: string) =>
  zSavedSession.parse({
    ...play, id: `${profileId}:${activityId}`, profileId, activityId,
    seed: 7, roundIndex: 2, updatedAt: NOW, elapsedMs: 30_000,
  });

const text = (value: string): Bytes => toBytes(new TextEncoder().encode(value));

async function file(content: string | Bytes, mime: Mime = 'image/png') {
  const bytes = typeof content === 'string' ? text(content) : content;
  return { hash: await sha256(bytes), bytes, mime };
}
