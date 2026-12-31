// @vitest-environment happy-dom
import { StorageFullError, type AlbumPicture, type KeptPicture } from '@zero1/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Zero1App } from './app.ts';
import { isHung, MAX_PICTURES } from './pictures.ts';
import { AVATAR, createWorld, noRoom, type Computer } from './test-kit.ts';

const world = await createWorld();
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** A painting. Every name is another one. */
const painting = (name: string): KeptPicture => ({ bytes: new TextEncoder().encode(`painting ${name}`), mime: 'image/webp', width: 1400, height: 1000 });
/** An app in which these children live. The first of them plays. */
async function home(...names: string[]) {
  const computer = world.computer();
  const app = await computer.start();
  const children = [];
  for (const name of names) children.push(await app.profiles.create({ name, avatar: AVATAR }));
  await app.profiles.select(children[0]?.id ?? null);
  return { computer, app, children };
}
const album = (app: Zero1App) => app.pictures.getState().pictures;
/** What is painted on the pictures whose files are there. */
async function filesOf({ storage }: Computer) {
  const stored = await Promise.all((await storage.blobs.list()).map(({ hash }) => storage.blobs.get(hash)));
  return stored.map((blob) => new TextDecoder().decode(blob!.bytes)).filter((text) => text.startsWith('painting ')).map((text) => text.slice(9)).sort();
}
const hang = (app: Zero1App, { id, profileId }: AlbumPicture) => app.profiles.placeItem(profileId, { rewardId: id, x: 0.5, y: 0.3, scale: 1, flip: false });

describe('the album', () => {
  it('keeps what a child has painted, newest first, also after a restart', async () => {
    const { computer, app, children } = await home('Maya');
    expect(album(app)).toEqual([]);
    const sun = await app.pictures.keep(painting('sun'), 'farm');
    const moon = await app.pictures.keep(painting('moon'), 'barn');
    expect(moon).toMatchObject({ profileId: children[0].id, activityId: 'barn', mime: 'image/webp', width: 1400, height: 1000, hash: expect.stringMatching(/^\w{64}$/) });
    expect(album(app)).toEqual([moon, sun]);

    const again = await computer.start();
    expect(album(again).map(({ activityId }) => activityId)).toEqual(['barn', 'farm']);
    expect((await again.library.fileBytes(moon!))!.bytes).toEqual(painting('moon').bytes);
  });

  it('is of one child only, and nobody ever sees that of somebody else', async () => {
    const { app, children } = await home('Maya', 'Sami');
    const mayas = await app.pictures.keep(painting('sun'), 'farm');
    const seen: string[] = [];
    app.pictures.subscribe(({ pictures }) => seen.push(`${app.profiles.active()?.name}: ${pictures.length}`));
    await app.profiles.select(children[1].id);
    expect(album(app)).toEqual([]);
    await app.pictures.remove(mayas!.id);
    await app.profiles.select(children[0].id);
    expect(album(app)).toEqual([mayas]);
    expect(seen).toEqual(['Sami: 0', 'Maya: 1']);
  });

  it('belongs to whoever has painted, even when somebody else is chosen at the same moment', async () => {
    const { app, children } = await home('Maya', 'Sami');
    const keeping = app.pictures.keep(painting('sun'), 'farm');
    await app.profiles.select(children[1].id);
    expect(await keeping).toMatchObject({ profileId: children[0].id });
    expect(album(app)).toEqual([]);
  });

  it('belongs to the painter, also when the game hands it over late', async () => {
    const { computer, app, children } = await home('Maya', 'Sami');
    // Maya leaves while her painting is still made into a file, and Sami plays.
    await app.profiles.select(children[1].id);
    expect(await app.pictures.keep(painting('sun'), 'farm', children[0].id)).toMatchObject({ profileId: children[0].id });
    expect(album(app)).toEqual([]);
    await app.profiles.select(children[0].id);
    expect(album(app)).toMatchObject([{ activityId: 'farm' }]);
    await app.profiles.remove(children[0].id);
    expect(await app.pictures.keep(painting('moon'), 'farm', children[0].id)).toBeNull();
    expect(await filesOf(computer)).toEqual([]);
  });

  it('does not keep the app from starting when it cannot be read', async () => {
    const { computer, app } = await home('Maya');
    await app.pictures.keep(painting('sun'), 'farm');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    computer.gate = (call) => (call === 'pictures.findBy' ? Promise.reject(new Error('damaged')) : undefined);
    const again = await computer.start();
    expect(again.profiles.active()?.name).toBe('Maya');
    expect(album(again)).toEqual([]);
    computer.gate = null;
    expect(album(await computer.start())).toHaveLength(1);
  });

  it('keeps nothing when nobody plays', async () => {
    const { computer, app } = await home();
    expect(await app.pictures.keep(painting('sun'), 'farm')).toBeNull();
    expect(await filesOf(computer)).toEqual([]);
  });

  it('has the very same picture once, at the front', async () => {
    const { computer, app } = await home('Maya');
    const sun = (await app.pictures.keep(painting('sun'), 'farm'))!;
    await hang(app, sun);
    await app.pictures.keep(painting('moon'), 'barn');
    const again = (await app.pictures.keep(painting('sun'), 'farm'))!;
    // It still hangs in the room.
    expect(isHung(app.profiles.active()!, again)).toBe(true);
    expect(album(app).map(({ activityId }) => activityId)).toEqual(['farm', 'barn']);
    expect(await filesOf(computer)).toEqual(['moon', 'sun']);
  });

  it(`keeps the newest ${MAX_PICTURES}, and those on the wall of the room before all others`, async () => {
    const { computer, app, children } = await home('Maya');
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-05-04T09:00:00Z') });
    const names = Array.from({ length: MAX_PICTURES }, (_, index) => `${index}`);
    for (const name of names) {
      vi.setSystemTime(Date.now() + 1000);
      await app.pictures.keep(painting(name), 'farm');
    }
    await hang(app, album(app).at(-1)!);
    // The clock was wrong and is put right: what was painted just now is still the newest.
    vi.setSystemTime(new Date('2020-01-01T09:00:00Z'));
    const newest = await app.pictures.keep(painting('new'), 'farm');
    expect(album(app)).toHaveLength(MAX_PICTURES);
    expect(album(app)[0]).toEqual(newest);
    expect(await filesOf(computer)).toEqual([...names.filter((name) => name !== '1'), 'new'].sort());
    expect(await computer.storage.docs('pictures').findBy('profileId', children[0].id)).toHaveLength(MAX_PICTURES);
  });
});

describe('a clock that was wrong', () => {
  it('spoils no day but its own, and no order', async () => {
    const { app } = await home('Maya');
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2030-01-01T09:00:00Z') });
    const early = await app.pictures.keep(painting('sun'), 'farm');
    vi.setSystemTime(new Date('2026-05-04T09:00:00Z'));
    const [second, third] = [await app.pictures.keep(painting('moon'), 'farm'), await app.pictures.keep(painting('star'), 'farm')];
    expect(second?.at).toBe('2026-05-04T09:00:00.000Z');
    expect(album(app)).toEqual([third, second, early]);
  });
});

describe('throwing away', () => {
  it('deletes the picture with its file, and takes it off the wall', async () => {
    const { computer, app } = await home('Maya');
    const sun = (await app.pictures.keep(painting('sun'), 'farm'))!;
    await app.pictures.keep(painting('moon'), 'farm');
    await hang(app, sun);
    expect(isHung(app.profiles.active()!, sun)).toBe(true);
    await app.pictures.remove(sun.id);
    await app.pictures.remove(sun.id);
    expect(album(app)).toHaveLength(1);
    expect(app.profiles.active()!.room.items).toEqual([]);
    expect(await filesOf(computer)).toEqual(['moon']);
    expect((await computer.start()).profiles.active()!.room.items).toEqual([]);
  });

  it('gives the memory of the picture back, but not while somebody else has the same one', async () => {
    const { app, children } = await home('Maya', 'Sami');
    const revoked = vi.spyOn(URL, 'revokeObjectURL');
    const sun = (await app.pictures.keep(painting('sun'), 'farm'))!;
    await app.pictures.keep(painting('sun'), 'farm', children[1].id);
    const url = await app.library.fileUrl(sun);
    await app.pictures.remove(sun.id);
    expect(app.library.fileUrlNow(sun)).toBe(url);
    await app.profiles.remove(children[1].id);
    expect(revoked.mock.calls).toEqual([[url]]);
    expect(app.library.fileUrlNow(sun)).toBeUndefined();
  });

  it('leaves the file to another child who has painted the same', async () => {
    const { computer, app, children } = await home('Maya', 'Sami');
    const sun = (await app.pictures.keep(painting('sun'), 'farm'))!;
    await app.profiles.select(children[1].id);
    await app.pictures.keep(painting('sun'), 'farm');
    await app.pictures.keep(painting('sea'), 'farm');
    await app.profiles.select(children[0].id);
    await app.pictures.remove(sun.id);
    expect(await filesOf(computer)).toEqual(['sea', 'sun']);
    await app.profiles.remove(children[1].id);
    expect(await filesOf(computer)).toEqual([]);
    expect(await computer.storage.docs('pictures').getAll()).toEqual([]);
  });

  it('leaves the file to a teacher who has made a game of it', async () => {
    const { computer, app } = await home('Maya');
    const sun = (await app.pictures.keep(painting('sun'), 'farm'))!;
    await app.workshop.duplicate({ ...app.library.activity('farm')!, cover: { hash: sun.hash, mime: sun.mime, bytes: sun.bytes } } as never);
    await app.pictures.remove(sun.id);
    expect(await filesOf(computer)).toEqual(['sun']);
  });
});

describe('a guest', () => {
  it('keeps the pictures together with a name', async () => {
    const { computer, app } = await home();
    const guest = await app.profiles.playAsGuest(AVATAR);
    const sun = await app.pictures.keep(painting('sun'), 'farm');
    await app.profiles.update(guest.id, { name: 'Lina', guest: false });
    expect(album(app)).toEqual([sun]);
    const again = await computer.start();
    expect(again.profiles.active()).toMatchObject({ name: 'Lina', guest: false });
    expect(album(again)).toEqual([sun]);
  });
});

describe('cleaning up', () => {
  it('leaves every picture alone, also one that is on its way into the album', async () => {
    const { computer, app, children } = await home('Maya', 'Sami');
    await app.pictures.keep(painting('sun'), 'farm');
    await app.profiles.select(children[1].id);
    let goOn = () => {};
    const waiting = new Promise<void>((resolve) => (goOn = resolve));
    computer.gate = (call) => (call === 'atomic' ? waiting : undefined);
    const keeping = app.pictures.keep(painting('moon'), 'farm');
    await vi.waitFor(async () => expect(await filesOf(computer)).toEqual(['moon', 'sun']));
    await app.content.cleanUp();
    goOn();
    await keeping;
    await app.content.cleanUp();
    expect(await filesOf(computer)).toEqual(['moon', 'sun']);
  });

  it('counts the pictures as what they are', async () => {
    const { app } = await home('Maya');
    await app.pictures.keep(painting('sun'), 'farm');
    expect(await app.content.storageReport()).toMatchObject({ pictures: painting('sun').bytes.length, other: 0 });
  });

  it('gets what could not be deleted while another window was open', async () => {
    const { computer, app } = await home('Maya');
    const sun = (await app.pictures.keep(painting('sun'), 'farm'))!;
    computer.isShared = true;
    await app.pictures.remove(sun.id);
    expect(album(app)).toEqual([]);
    expect(await filesOf(computer)).toEqual(['sun']);
    computer.isShared = false;
    await app.content.cleanUp();
    expect(await filesOf(computer)).toEqual([]);
  });
});

describe('two windows', () => {
  it('show the same album', async () => {
    const { computer, app: one, children } = await home('Maya');
    const window = world.computer();
    window.storage = computer.storage;
    computer.isShared = window.isShared = true;
    const two = await window.start();
    const sun = (await one.pictures.keep(painting('sun'), 'farm'))!;
    await two.pictures.keep(painting('moon'), 'barn');
    expect(album(two).map(({ activityId }) => activityId)).toEqual(['barn', 'farm']);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(album(one)).toEqual(album(two)));
    await two.pictures.remove(sun.id);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(album(one).map(({ activityId }) => activityId)).toEqual(['barn']));
    await one.profiles.remove(children[0].id);
    expect(await two.pictures.keep(painting('sea'), 'farm')).toBeNull();
    expect(await computer.storage.docs('pictures').getAll()).toEqual([]);
  });
});

describe('a full device', () => {
  it('says so, loses nothing, and makes room when a picture is thrown away', async () => {
    const { computer, app } = await home('Maya');
    const sun = (await app.pictures.keep(painting('sun'), 'farm'))!;
    await hang(app, sun);
    computer.gate = noRoom;
    await expect(app.pictures.keep(painting('moon'), 'farm')).rejects.toThrow(StorageFullError);
    expect(album(app)).toEqual([sun]);
    // The file still fits, and then not what belongs to it.
    computer.gate = (call, args) => (call === 'atomic' ? noRoom(call, args) : undefined);
    await expect(app.pictures.keep(painting('moon'), 'farm')).rejects.toThrow(StorageFullError);
    expect(await filesOf(computer)).toEqual(['sun']);
    computer.gate = noRoom;
    await app.pictures.remove(sun.id);
    expect(album(app)).toEqual([]);
    expect(app.profiles.active()!.room.items).toEqual([]);
    expect(await filesOf(computer)).toEqual([]);
  });
});
