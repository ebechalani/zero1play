// @vitest-environment happy-dom
import { contentPaths, createMemoryStorage, type LostDocument, type WriteOp, type ZeroStorage } from '@zero1/core';
import { bytesOf, pack, picture, resource, storedPictures } from '@zero1/core/content/test-kit.ts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppOptions, Zero1App } from './app.ts';
import { createPin } from './pin.ts';
import { ANIMALS, AVATAR, createWorld, farm, game, halfway, noRoom, result, type Computer } from './test-kit.ts';

const world = await createWorld();
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const quiet = () => vi.spyOn(console, 'error').mockImplementation(() => {});
const activityIds = (app: Zero1App) => app.library.activities().map(({ id }) => id);

/** Everything that is stored, to see whether anything is. */
async function contentsOf(storage: ZeroStorage) {
  const stores = ['profiles', 'attempts', 'sessions', 'activities', 'revisions', 'sequences', 'missions', 'packs', 'previousPacks', 'notes', 'collections', 'pictures'] as const;
  const documents = await Promise.all(stores.map(async (name) => (await storage.docs(name).getAll()).map(({ id }) => `${name}/${id}`)));
  const keys = ['settings', 'active-profile', 'pin-guard', 'cleaned-at', 'news-seen'];
  const values = await Promise.all(keys.map(async (key) => ((await storage.kv.get(key)) === undefined ? [] : [key])));
  return [...documents.flat(), ...values.flat(), ...(await storage.blobs.list()).map(({ hash }) => hash)];
}

/** Makes a browser lose documents: reading one of them fails, and so does every list it is in, until it is removed. */
function lose(computer: Computer, lost: LostDocument[]) {
  const { storage } = computer;
  let isRepaired = false;
  computer.storage = {
    ...storage,
    async repair() {
      await storage.atomic(lost.map(({ store, id }) => ({ store, delete: id }) as WriteOp));
      isRepaired = true;
      return lost;
    },
  };
  computer.gate = (call, [first]) => {
    const isLost = lost.some(({ store, id }) => call === `${store}.getAll` || call === `${store}.findBy` || (call === `${store}.get` && first === id));
    if (isLost && !isRepaired) throw new Error('Failed to read large IndexedDB value');
  };
}

describe('starting the app', () => {
  it('has something to play from the very first moment, without the internet', async () => {
    const computer = world.computer();
    computer.online.set(false);
    const app = await computer.start();
    await app.started();
    expect(activityIds(app)).toEqual(['barn', 'farm', 'pond']);
    expect(app.library.fileUrlNow(app.library.resource('cow')!.image!)).toMatch(/\/starter\/files\/\w{64}\.webp$/);
    expect(app.profiles.getState()).toEqual({ profiles: [], activeId: null });
    expect(app).toMatchObject({ lost: [], durable: true, preview: false, version: '1.0.0' });
  });

  it('knows everything again at the second start', async () => {
    const computer = world.computer();
    const first = await computer.start();
    await first.started();
    const maya = await first.profiles.create({ name: 'Maya', avatar: AVATAR });
    await first.profiles.select(maya.id);
    await first.progress.finish(result(first.library.activity('farm')!));
    await first.workshop.save(game('mine'));
    await first.notes.annotate('cow', { name: { en: 'Bella' } });
    const second = await computer.start();
    expect(second.profiles.active()).toMatchObject({ id: maya.id, name: 'Maya' });
    expect(second.progress.getState()).toEqual(first.progress.getState());
    expect(second.workshop.getState()).toEqual(first.workshop.getState());
    expect(second.library.resource('cow')!.name.en).toBe('Bella');
    expect(activityIds(second)).toEqual(activityIds(first));
  });

  it('says when nothing can be kept', async () => {
    const computer = world.computer();
    const platform = (await computer.start()).platform;
    const app = await computer.start({ platform: { ...platform, openStorage: async () => ({ storage: createMemoryStorage(), durable: false }) } });
    expect(app.durable).toBe(false);
  });

  it('works with a collection that is missing or damaged, and gets a new one as soon as it can', async () => {
    const errors = quiet();
    const computer = world.computer({ starter: null, installed: true });
    computer.online.set(false);
    const app = await computer.start();
    await app.started();
    expect(activityIds(app)).toEqual([]);
    computer.online.set(true);
    await vi.waitFor(() => expect(activityIds(app)).toEqual(['barn', 'farm', 'pond']));

    const damaged = await world.computer().start({ starterUrl: 'https://nobody.test/' });
    expect(activityIds(damaged)).toEqual([]);
    expect(errors).toHaveBeenCalledOnce();
  });

  it('has every pack from the start when they are inside the app, and plays them without the internet', async () => {
    const own = await createWorld([await farm(), await pack('sea', ['fish', 'cow'], { activities: [game('sea-game', ['fish', 'cow'])] })]);
    const computer = own.computer({ installed: true, allInside: true, contentUrl: '', trustedKeys: {} });
    computer.online.set(false);
    const app = await computer.start();
    await app.started();
    expect(app.newPacks).toBe('new-version');
    expect(app.content.getState().installed.map(({ id }) => id)).toEqual(['zero1-core', 'sea']);
    expect(app.library.activity('sea-game')).toBeDefined();
    const fish = app.library.resource('fish')!.image!;
    expect(app.library.fileUrlNow(fish)).toMatch(/\/starter\/files\/\w{64}\.webp$/);
    expect((await app.library.fileBytes(fish))!.bytes).toEqual(bytesOf(await picture('fish')));
    expect(await storedPictures(computer.storage)).toEqual([]);

    // The next version of the app comes with more, and nobody has to do anything.
    computer.starter = await own.server.publish([await farm(), await pack('sea', ['fish', 'cow', 'crab'], { activities: [game('sea-game', ['fish', 'crab'])] })]);
    const newer = await computer.start();
    expect(newer.library.resource('crab')).toBeDefined();
  });

  it('knows how new packs can get here', async () => {
    const start = async (options: Partial<AppOptions>) => (await world.computer(options).start()).newPacks;
    expect([await start({}), await start({ contentUrl: '' }), await start({ contentUrl: '', trustedKeys: {} })]).toEqual(['library', 'files', 'new-version']);
  });

  it('gets along without one document that the browser has lost, and says which', async () => {
    const computer = world.computer();
    const app = await computer.start();
    const [maya, sami] = [await app.profiles.create({ name: 'Maya', avatar: AVATAR }), await app.profiles.create({ name: 'Sami', avatar: AVATAR })];
    await app.profiles.select(maya.id);
    const { attempt } = (await app.progress.finish(result(app.library.activity('farm')!)))!;
    await app.progress.finish(result(app.library.activity('barn')!));
    await app.workshop.save(game('mine'));
    await app.workshop.save(game('other'));

    const lost: LostDocument[] = [{ store: 'attempts', id: attempt.id }, { store: 'activities', id: 'mine' }, { store: 'profiles', id: sami.id }];
    lose(computer, lost);
    quiet();
    const again = await computer.start();
    expect(again.lost).toEqual(lost);
    expect(again.profiles.getState()).toMatchObject({ profiles: [{ name: 'Maya' }], activeId: maya.id });
    expect(again.progress.getState().attempts.map(({ activityId }) => activityId)).toEqual(['barn']);
    expect(again.workshop.getState().activities.map(({ id }) => id)).toEqual(['other']);
    expect((await computer.start()).lost).toEqual([]);
  });

  it('makes a lost pack again, and has nothing to say about it', async () => {
    const own = await createWorld();
    const computer = own.computer();
    const app = await computer.start();
    await own.server.publish([await farm(), await pack('sea', ['fish', 'crab'])]);
    await app.content.check();
    await app.content.install(['sea']);
    lose(computer, [{ store: 'packs', id: 'sea' }]);
    quiet();
    const again = await computer.start();
    expect(again.library.resource('fish')).toEqual(app.library.resource('fish'));
    expect(again.lost).toEqual([]);
  });

  it('does what it does after a start only once', async () => {
    const computer = world.computer();
    const app = await computer.start();
    const look = vi.spyOn(app.content, 'check');
    const healthy = vi.spyOn(app.content, 'confirmHealthy');
    expect(app.started()).toBe(app.started());
    await app.started();
    expect(healthy).toHaveBeenCalledOnce();
    expect(look).toHaveBeenCalledOnce();
  });
});

describe('the preview of unpublished content', () => {
  it('shows the other channel and never touches what is stored', async () => {
    const own = await createWorld();
    await own.server.publish([await farm([...ANIMALS, 'lion'])], { channel: 'draft' });
    const computer = own.computer({ installed: true });
    const calls: string[] = [];
    computer.gate = (call) => void calls.push(call);
    const app = await computer.start({ preview: 'draft' });
    await app.started();
    await vi.waitFor(() => expect(app.library.resource('lion')).toBeDefined());

    app.settings.update({ lang: 'ar' });
    const guest = await app.profiles.playAsGuest(AVATAR);
    await app.progress.saveSession(halfway(app.library.activity('farm')!));
    await app.progress.finish(result(app.library.activity('barn')!));
    await app.workshop.save(game('mine'));
    await app.workshop.storeFile(new Uint8Array(5), 'audio/webm');
    await app.notes.toggleFavorite('cow');
    await app.pin.reset();
    await app.content.cleanUp();
    expect(guest.guest).toBe(true);
    expect(app.preview).toBe(true);
    expect(calls).toEqual([]);
    expect(await contentsOf(computer.storage)).toEqual([]);
  });

  it('needs the name of a channel', async () => {
    const computer = world.computer();
    for (const preview of ['', null, undefined]) {
      const app = await computer.start({ preview });
      expect(app.preview).toBe(false);
      await app.profiles.playAsGuest(AVATAR);
    }
    expect((await computer.start()).profiles.getState().profiles).toHaveLength(1);
  });
});

describe('erasing everything', () => {
  async function usedApp() {
    const own = await createWorld();
    const computer = own.computer();
    const app = await computer.start();
    await app.started();
    await app.profiles.playAsGuest(AVATAR);
    await app.progress.finish(result(app.library.activity('farm')!));
    await app.workshop.save(game('mine'));
    await app.workshop.storeFile(new Uint8Array(5), 'audio/webm');
    app.settings.update({ lang: 'ar' });
    await own.server.publish([await farm(['cow/red']), await pack('sea', ['fish', 'crab'])]);
    const reload = vi.spyOn(location, 'reload').mockImplementation(() => {});
    return { own, computer, app, reload };
  }

  it('leaves nothing, whatever is still under way', async () => {
    const { own, computer, app, reload } = await usedApp();
    let release = () => {};
    const arriving = new Promise<undefined>((resolve) => (release = () => resolve(undefined)));
    let pictures = 0;
    own.server.trouble = (path) => (path.startsWith('files/') && ++pictures > 3 ? arriving.then(() => new Response(own.server.files.get(path))) : undefined);
    await app.content.check();
    void app.content.install(['sea', 'zero1-core']);
    await vi.waitFor(() => expect(pictures).toBeGreaterThan(3));

    const late: Promise<unknown>[] = [app.workshop.save(game('late')), app.progress.finish(result(app.library.activity('barn')!)), app.workshop.storeFile(new Uint8Array(6), 'audio/webm')];
    await app.eraseEverything();
    // All of this comes after the last moment.
    release();
    app.settings.update({ lang: 'fr' });
    late.push(app.workshop.save(game('later')), app.profiles.playAsGuest(AVATAR));
    await Promise.race([Promise.any(late.slice(-2)), new Promise((resolve) => setTimeout(resolve, 50))]);
    expect(await contentsOf(computer.storage)).toEqual([]);
    expect(reload).toHaveBeenCalledOnce();

    const fresh = await computer.start();
    expect(fresh.profiles.getState().profiles).toEqual([]);
    expect(fresh.workshop.getState()).toEqual({ activities: [], lessons: [], stories: [] });
    expect(fresh.settings.getState()).toMatchObject({ lang: 'en', welcomed: false });
    expect(activityIds(fresh)).toEqual(['barn', 'farm', 'pond']);
  });

  it('changes nothing when it does not work, and the app goes on', async () => {
    const { computer, app, reload } = await usedApp();
    computer.gate = (call) => {
      if (call === 'erase') throw new Error('The database is busy');
    };
    const erasing = app.eraseEverything();
    const saved = app.workshop.save(game('meanwhile'));
    await expect(erasing).rejects.toThrow('busy');
    expect(reload).not.toHaveBeenCalled();
    await saved;
    expect((await computer.start()).workshop.getState().activities.map(({ id }) => id).sort()).toEqual(['meanwhile', 'mine']);
  });
});

describe('new content', () => {
  /** A computer from before the cow got a new picture and the sea opened. */
  async function behind(options: Parameters<typeof world.computer>[0] = {}) {
    const own = await createWorld();
    const computer = own.computer(options);
    await own.server.publish([await farm(['cow/red', 'pig']), await pack('sea', ['fish', 'crab'])]);
    return { own, computer };
  }
  const redCow = (app: Zero1App) => app.library.resource('pig') !== undefined && app.library.resource('hen') === undefined;
  const checked = (app: Zero1App) => vi.waitFor(() => expect(app.content.getState().offer).not.toBeNull());

  it('comes by itself on a website, but a new pack is a choice', async () => {
    const { computer } = await behind();
    const app = await computer.start();
    await app.started();
    await vi.waitFor(() => expect(redCow(app)).toBe(true));
    expect(app.library.resource('fish')).toBeUndefined();
    expect(app.content.getState().offer!.available.map(({ summary }) => summary.id)).toEqual(['sea']);
    expect(redCow(await computer.start())).toBe(true);
  });

  it('is only offered in an installed app', async () => {
    const { computer } = await behind({ installed: true });
    const app = await computer.start();
    await app.started();
    await checked(app);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(app.content.getState()).toMatchObject({ job: null, offer: { updates: [{ summary: { id: 'zero1-core' } }] } });
    expect(redCow(app)).toBe(false);
    app.settings.update({ contentUpdates: 'automatic' });
    await app.checkContent();
    expect(redCow(app)).toBe(true);
  });

  it('is not even looked for when a grown-up does not want it', async () => {
    const { own, computer } = await behind();
    (await computer.start()).settings.update({ contentUpdates: 'off' });
    const app = await computer.start();
    await app.started();
    computer.online.set(false);
    computer.online.set(true);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(own.server.requests).toEqual([]);
    await app.checkContent();
    expect(app.content.getState().offer!.updates).toHaveLength(1);
    expect(redCow(app)).toBe(false);
  });

  it('is taken back when the app did not get as far as its first screen with it', async () => {
    const { computer } = await behind();
    const app = await computer.start();
    await app.started();
    await vi.waitFor(() => expect(redCow(app)).toBe(true));
    quiet();
    await computer.start();
    const third = await computer.start();
    expect(redCow(third)).toBe(false);
    expect(third.library.resource('hen')).toBeDefined();
  });

  it('goes on arriving after a restart', async () => {
    const { own, computer } = await behind({ installed: true });
    const app = await computer.start();
    await app.started();
    await checked(app);
    const crab = contentPaths.file((await picture('crab')).hash);
    own.server.trouble = (path) => (path === crab ? new Promise(() => {}) : undefined);
    void app.content.install(['sea']);
    await vi.waitFor(() => expect(own.server.requests).toContain(crab));
    own.server.trouble = null;
    const again = await computer.start();
    expect(again.content.getState().job).toMatchObject({ status: 'paused', packIds: ['sea'] });
    await again.started();
    await vi.waitFor(() => expect(again.library.resource('fish')).toBeDefined());
    expect(again.content.getState().job).toBeNull();
  });

  it('waits when somebody has paused it, and goes on when the internet was the reason', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { own, computer } = await behind({ installed: true });
    const app = await computer.start();
    await app.started();
    await checked(app);
    own.server.trouble = (path) => (path.startsWith('files/') ? new Promise(() => {}) : undefined);
    void app.content.install(['sea']);
    await vi.waitFor(() => expect(app.content.getState().job).toMatchObject({ status: 'downloading', totalFiles: 2 }));
    await app.content.pause();
    own.server.trouble = null;
    const { lastCheckedAt } = app.content.getState();
    computer.online.set(false);
    computer.online.set(true);
    await vi.waitFor(() => expect(app.content.getState().lastCheckedAt).not.toBe(lastCheckedAt));
    expect(app.content.getState().job).toMatchObject({ status: 'paused' });

    computer.online.set(false);
    const resumed = app.content.resume().catch((error: unknown) => error);
    // It tries several times before it gives up.
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await resumed).toMatchObject({ code: 'offline' });
    expect(app.content.getState().job).toMatchObject({ status: 'paused' });
    computer.online.set(true);
    await vi.waitFor(() => expect(app.library.resource('fish')).toBeDefined());
  });

  it('is looked for again when the internet is back, and every few hours', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const own = await createWorld();
    const computer = own.computer();
    computer.online.set(false);
    const app = await computer.start();
    await app.started();
    expect(own.server.requests).toEqual([]);
    computer.online.set(true);
    await checked(app);
    const requests = own.server.requests.length;
    await own.server.publish([await farm(['cow/red', 'pig'])]);
    await vi.advanceTimersByTimeAsync(5 * 3_600_000);
    expect(own.server.requests).toHaveLength(requests);
    await vi.advanceTimersByTimeAsync(3_600_000);
    await vi.waitFor(() => expect(redCow(app)).toBe(true));
  });

  it('arrives even when a newer version of the app cannot be looked for', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { computer } = await behind();
    computer.lookForApp = async () => Promise.reject(new Error('There is no place to look'));
    const app = await computer.start();
    await app.started();
    await vi.waitFor(() => expect(redCow(app)).toBe(true));
  });

  it('brings updates even while another download waits', async () => {
    const { own, computer } = await behind();
    (await computer.start()).settings.update({ contentUpdates: 'ask' });
    const app = await computer.start();
    await app.content.check();
    own.server.trouble = (path) => (path.startsWith('files/') ? new Response('', { status: 403 }) : undefined);
    await expect(app.content.install(['sea'])).rejects.toBeDefined();
    expect(app.content.getState().job).toMatchObject({ status: 'paused' });
    own.server.trouble = null;
    app.settings.update({ contentUpdates: 'automatic' });
    await app.checkContent();
    expect(redCow(app)).toBe(true);
  });
});

describe('a newer version of the app itself', () => {
  it('is looked for together with content, also by a copy without a library', async () => {
    vi.useFakeTimers();
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const own = await createWorld();
    const computer = own.computer({ contentUrl: '' });
    computer.lookForApp = vi.fn(async () => Promise.reject(new Error('There is no place to look')));
    const app = await computer.start();
    expect(computer.lookForApp).not.toHaveBeenCalled();
    await app.started();
    expect(computer.lookForApp).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(6 * 3_600_000);
    expect(computer.lookForApp).toHaveBeenCalledTimes(2);
    expect(warning).toHaveBeenCalledTimes(2);
    expect(app.content.getState().error).toBeNull();
    app.settings.update({ contentUpdates: 'off' });
    await vi.advanceTimersByTimeAsync(6 * 3_600_000);
    expect(computer.lookForApp).toHaveBeenCalledTimes(2);
  });
});

describe('what nobody needs any more', () => {
  const DAY = 86_400_000;
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-05-21T08:00:00Z') }));

  /** The names of the pictures on the device after a start. */
  async function afterStart(computer: Computer) {
    await (await computer.start()).started();
    return storedPictures(computer.storage);
  }

  it('is deleted once a week, and work stays', async () => {
    const own = await createWorld();
    const computer = own.computer();
    const app = await computer.start();
    await app.started();
    await app.workshop.save(game('mine', ['cow', 'pig'], { snapshots: ['cow', 'pig'].map((id) => app.library.resource(id)!) }));
    await app.workshop.save(game('gone', ['hen'], { snapshots: [app.library.resource('hen')!] }));
    await app.workshop.remove(['gone']);
    expect(await storedPictures(computer.storage)).toEqual(['cow', 'hen', 'pig']);
    vi.setSystemTime(Date.now() + 6 * DAY);
    expect(await afterStart(computer)).toEqual(['cow', 'hen', 'pig']);
    vi.setSystemTime(Date.now() + 2 * DAY);
    // In another window somebody may still need any of it. The next start makes up for that.
    computer.isShared = true;
    expect(await afterStart(computer)).toEqual(['cow', 'hen', 'pig']);
    computer.isShared = false;
    expect(await afterStart(computer)).toEqual(['cow', 'pig']);
  });

  it('is deleted from a full device as well, which needs the room most', async () => {
    const own = await createWorld();
    const computer = own.computer();
    const app = await computer.start();
    await app.started();
    const { id } = await app.profiles.create({ name: 'Maya', avatar: AVATAR });
    await app.profiles.select(id);
    await app.progress.finish(result(game('mine'), { missed: ['cow'] }));
    app.settings.update({ keepHistoryDays: 30 });
    await app.workshop.save(game('gone', ['hen'], { snapshots: [app.library.resource('hen')!] }));
    await app.workshop.remove(['gone']);
    // An activity whose picture only the app itself has, so there is something to store.
    await computer.storage.docs('activities').put(game('mine', ['cow'], { snapshots: [app.library.resource('cow')!] }));
    expect(await storedPictures(computer.storage)).toEqual(['hen']);

    vi.setSystemTime(Date.now() + 40 * DAY);
    const errors = quiet();
    computer.gate = noRoom;
    expect(await afterStart(computer)).toEqual([]);
    expect(errors).toHaveBeenCalled();
    // With the room that this has made, everything else works at the next start.
    computer.gate = null;
    expect(await afterStart(computer)).toEqual(['cow']);
    expect((await computer.storage.docs('attempts').getAll()).map(({ missed }) => missed)).toEqual([[]]);
  });

  it('does not keep the app from looking for news when the device is full', async () => {
    const own = await createWorld();
    const computer = own.computer();
    const app = await computer.start();
    app.settings.update({ keepHistoryDays: 90 });
    quiet();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    computer.gate = noRoom;
    await app.started();
    await vi.waitFor(() => expect(own.server.requests).toContain('channels/stable.json'));
  });
});

describe('the code in front of the teacher tools', () => {
  it('is asked for after every start, until somebody turns it off or has forgotten it', async () => {
    const computer = world.computer();
    (await computer.start()).settings.update({ pin: await createPin('2580') });

    const second = await computer.start();
    const { pin } = second.settings.getState();
    expect(await second.pin.check('2580', pin!)).toEqual({ ok: true });
    for (let i = 0; i < 4; i++) expect(await second.pin.check('0000', pin!)).toMatchObject({ ok: false });

    // Starting the app again is no way around the pause.
    const third = await computer.start();
    expect(await third.pin.check('2580', third.settings.getState().pin!)).toMatchObject({ ok: false });
    third.settings.update({ pin: null });
    await third.pin.reset();

    const fourth = await computer.start();
    expect(fourth.settings.getState().pin).toBeNull();
    expect(await fourth.pin.waitSeconds()).toBe(0);
    fourth.settings.update({ pin: await createPin('1470') });

    const fifth = await computer.start();
    const other = fifth.settings.getState().pin!;
    expect(await fifth.pin.check('2580', other)).toMatchObject({ ok: false });
    expect(await fifth.pin.check('1470', other)).toEqual({ ok: true });
  });
});

describe('names that a teacher gave', () => {
  it('are used in the library, and favourites do not disturb it', async () => {
    const own = await createWorld([await farm(ANIMALS, { resources: [resource('cow'), resource('pig')] })]);
    const app = await own.computer().start();
    const changes = vi.fn();
    app.library.subscribe(changes);
    const { revision } = app.library;
    await app.notes.toggleFavorite('cow');
    await app.notes.touch(['cow', 'pig']);
    await app.notes.annotate('pig', { usedAt: null });
    expect(changes).not.toHaveBeenCalled();
    await app.notes.annotate('cow', { name: { en: 'Bella' }, attributes: { color: 'brown' } });
    expect(app.library.resource('cow')).toMatchObject({ name: { en: 'Bella' }, attributes: { color: 'brown' } });
    expect(app.library.revision).toBe(revision + 1);
    await app.notes.annotate('cow', { name: { en: 'Bella' } });
    expect(app.library.revision).toBe(revision + 1);
  });
});
