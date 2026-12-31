// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import type { Zero1App } from './app.ts';
import { missionsKey, storiesKey, type NewProfile } from './profiles.ts';
import { AVATAR, createWorld, halfway, noRoom, result } from './test-kit.ts';

const world = await createWorld();

/** Adds a child and waits for the next millisecond. Children are sorted by when they came, and only a test can add two at once. */
async function add(app: Zero1App, child: NewProfile) {
  const profile = await app.profiles.create(child);
  await vi.waitFor(() => expect(new Date().toISOString() > profile.createdAt).toBe(true), { interval: 1 });
  return profile;
}

/** An app with some children, and the first of them playing. */
async function classroom(...names: string[]) {
  const computer = world.computer();
  const app = await computer.start();
  const children = [];
  for (const name of names) children.push(await add(app, { name, avatar: AVATAR }));
  if (children.length > 0) await app.profiles.select(children[0].id);
  const [farm, barn, pond] = ['farm', 'barn', 'pond'].map((id) => app.library.activity(id)!);
  return { computer, app, children, farm, barn, pond };
}

describe('children', () => {
  it('are remembered with everything they chose, and so is who played last', async () => {
    const { computer, app } = await classroom();
    const maya = await add(app, { name: '  Maya ', avatar: AVATAR, companion: 'one', age: 5, lang: 'ar' });
    await add(app, { name: 'Sami', avatar: AVATAR });
    await app.profiles.select(maya.id);
    const { profiles } = await computer.start();
    expect(profiles.getState().profiles.map(({ name }) => name)).toEqual(['Maya', 'Sami']);
    expect(profiles.active()).toMatchObject({ name: 'Maya', companion: 'one', age: 5, lang: 'ar', guest: false, level: 'auto' });
  });

  it('have progress of their own', async () => {
    const { app, children, farm, barn } = await classroom('Maya', 'Sami');
    const [maya, sami] = children;
    await app.progress.finish(result(farm));
    await app.progress.saveSession(halfway(barn));
    await app.progress.finishMission('rocket');

    await app.profiles.select(sami.id);
    expect(app.progress.getState()).toEqual({ attempts: [], sessions: [], missionsDone: [] });
    expect(app.profiles.active()!.rewards).toEqual([]);
    await app.progress.finish(result(barn));

    await app.profiles.select(maya.id);
    const { attempts, sessions, missionsDone } = app.progress.getState();
    expect(attempts.map(({ activityId }) => activityId)).toEqual(['farm']);
    expect(sessions.map(({ activityId }) => activityId)).toEqual(['barn']);
    expect(missionsDone).toEqual(['rocket']);
  });

  it('never see the progress of somebody else, not even for a moment', async () => {
    const { app, children, farm, barn } = await classroom('Maya', 'Sami');
    await app.progress.finish(result(farm));
    await app.profiles.select(children[1].id);
    await app.progress.finish(result(barn));

    const seen = new Set<string>();
    const look = () => {
      const { activeId } = app.profiles.getState();
      seen.add(`${activeId === children[0].id ? 'Maya' : 'Sami'} sees ${app.progress.getState().attempts.map(({ activityId }) => activityId)}`);
    };
    const switching = app.profiles.select(children[0].id);
    let isDone = false;
    void switching.then(() => (isDone = true));
    while (!isDone) {
      look();
      await Promise.resolve();
    }
    look();
    expect([...seen]).toEqual(['Sami sees barn', 'Maya sees farm']);
  });

  it('keep what they earned when somebody else is chosen at the same moment', async () => {
    const { computer, app, children, farm } = await classroom('Maya', 'Sami');
    const [maya, sami] = children;
    const finished = app.progress.finish(result(farm));
    const chosen = app.profiles.select(sami.id);
    const late = app.progress.saveSession(halfway(farm));
    await Promise.all([finished, chosen, late]);
    expect((await finished)!.attempt.profileId).toBe(maya.id);
    expect(app.progress.getState()).toEqual({ attempts: [], sessions: [], missionsDone: [] });
    expect(app.profiles.active()!.rewards).toEqual([]);

    const again = await computer.start();
    await again.profiles.select(maya.id);
    expect(again.progress.getState().attempts).toHaveLength(1);
    expect(again.progress.getState().sessions).toHaveLength(1);
    expect(again.profiles.active()!.rewards.map(({ id }) => id)).toEqual(['first-game']);
  });

  it('never lose a change to another one that comes at the same time', async () => {
    const { computer, app, children, farm } = await classroom('Maya');
    const [{ id }] = children;
    await Promise.all([
      app.profiles.placeItem(id, { rewardId: 'plant', x: 0.1, y: 0.2, scale: 1, flip: false }),
      app.progress.finish(result(farm)),
      app.profiles.update(id, { companion: 'one' }),
      app.profiles.placeItem(id, { rewardId: 'lamp', x: 0.3, y: 0.4, scale: 1, flip: false }),
      app.progress.findSurprise('nest'),
      app.profiles.update(id, ({ room }) => ({ room: { ...room, wallpaper: 'stars' } })),
    ]);
    const expected = { companion: 'one', surprises: ['nest'], rewards: [{ id: 'first-game' }], room: { wallpaper: 'stars', items: [{ rewardId: 'plant' }, { rewardId: 'lamp' }] } };
    expect(app.profiles.active()).toMatchObject(expected);
    expect((await computer.start()).profiles.active()).toMatchObject(expected);
  });

  it('can be removed with everything they did, and nothing brings them back', async () => {
    const { computer, app, children, farm, barn } = await classroom('Maya', 'Sami');
    const [maya, sami] = children;
    await app.progress.finish(result(farm));
    await app.progress.saveSession(halfway(barn));
    await app.progress.finishMission('rocket');
    await app.progress.saveStoryScene('rocket', 'moon');
    const late = app.progress.finish(result(barn));
    const removed = app.profiles.remove(maya.id);
    const tooLate = [app.progress.finish(result(farm)), app.progress.saveSession(halfway(farm)), app.progress.saveStoryScene('rocket', 'sun'), app.progress.finishMission('mars')];
    await expect(late).resolves.not.toBeNull();
    await removed;
    expect(await Promise.all(tooLate)).toEqual([null, undefined, undefined, []]);
    await expect(app.profiles.update(maya.id, { name: 'Maya' })).rejects.toThrow('does not exist');

    expect(app.profiles.getState()).toEqual({ profiles: [expect.objectContaining({ id: sami.id })], activeId: null });
    expect(app.progress.getState()).toEqual({ attempts: [], sessions: [], missionsDone: [] });
    const { storage } = computer;
    expect(await storage.docs('attempts').getAll()).toEqual([]);
    expect(await storage.docs('sessions').getAll()).toEqual([]);
    expect(await storage.kv.get(missionsKey(maya.id))).toBeUndefined();
    expect(await storage.kv.get(storiesKey(maya.id))).toBeUndefined();
    expect((await computer.start()).profiles.getState()).toMatchObject({ profiles: [{ name: 'Sami' }], activeId: null });
  });
});

describe('a guest', () => {
  it('can play at once, without a name and without a question', async () => {
    const { computer, app, farm } = await classroom();
    const guest = await app.profiles.playAsGuest(AVATAR);
    expect(guest).toMatchObject({ name: '', guest: true });
    expect(app.profiles.active()).toEqual(guest);
    await app.progress.finish(result(farm));
    const again = await computer.start();
    expect(again.profiles.active()!.id).toBe(guest.id);
    expect(again.progress.getState().attempts).toHaveLength(1);
  });

  it('finds everything again, whoever has played in the meantime, until a grown-up deletes it', async () => {
    const { computer, app, children, farm, barn } = await classroom('Maya');
    await app.progress.finish(result(farm));
    const first = await app.profiles.playAsGuest(AVATAR);
    await app.progress.finish(result(barn));
    await app.progress.finishMission('rocket');
    // The same button once more, and once more after another child.
    const second = await app.profiles.playAsGuest({ ...AVATAR, color: 'pink' });
    expect(second).toMatchObject({ id: first.id, avatar: AVATAR });
    await app.profiles.select(children[0].id);
    expect(app.progress.getState().missionsDone).toEqual([]);
    const again = await computer.start();
    await again.profiles.playAsGuest(AVATAR);
    expect(again.profiles.getState()).toMatchObject({ activeId: first.id, profiles: [{ id: children[0].id }, { id: first.id, rewards: again.profiles.active()!.rewards }] });
    expect(again.profiles.active()!.rewards.length).toBeGreaterThan(0);
    expect(again.progress.getState()).toMatchObject({ attempts: [{ activityId: barn.id }], missionsDone: ['rocket'] });

    await again.profiles.remove(first.id);
    const next = await again.profiles.playAsGuest(AVATAR);
    expect(next.id).not.toBe(first.id);
    expect(again.progress.getState()).toEqual({ attempts: [], sessions: [], missionsDone: [] });
    expect((await computer.storage.docs('attempts').getAll()).map(({ profileId }) => profileId)).toEqual([children[0].id]);
    expect(await computer.storage.kv.get(missionsKey(first.id))).toBeUndefined();
  });

  it('can stay with a name, and keeps the stars', async () => {
    const { app, farm } = await classroom();
    const guest = await app.profiles.playAsGuest(AVATAR);
    await app.progress.finish(result(farm));
    await app.profiles.update(guest.id, { name: 'Lina', guest: false });
    await app.profiles.playAsGuest(AVATAR);
    await app.profiles.select(guest.id);
    expect(app.profiles.active()).toMatchObject({ name: 'Lina', guest: false });
    expect(app.progress.getState().attempts).toHaveLength(1);
  });
});

describe('a full device', () => {
  const quiet = () => vi.spyOn(console, 'error').mockImplementation(() => {});

  it('lets children switch and guests play, only the next start does not know it', async () => {
    const { computer, app, children, farm } = await classroom('Maya', 'Sami');
    const errors = quiet();
    computer.gate = noRoom;
    await app.profiles.select(children[1].id);
    expect(app.profiles.active()!.name).toBe('Sami');
    const guest = await app.profiles.playAsGuest(AVATAR);
    expect(app.profiles.active()).toEqual(guest);
    await expect(app.progress.finish(result(farm))).rejects.toThrow('not enough free space');
    expect(errors).toHaveBeenCalledTimes(2);
    computer.gate = null;
    expect((await computer.start()).profiles.active()!.name).toBe('Maya');
  });

  it('says that a new child or a change could not be saved, and shows what is saved', async () => {
    const { computer, app, children } = await classroom('Maya');
    computer.gate = noRoom;
    const before = app.profiles.getState();
    await expect(app.profiles.create({ name: 'Sami', avatar: AVATAR })).rejects.toMatchObject({ name: 'StorageFullError' });
    expect(app.profiles.getState()).toBe(before);
    await expect(app.profiles.update(children[0].id, { name: 'Mia' })).rejects.toMatchObject({ name: 'StorageFullError' });
    expect(app.profiles.active()!.name).toBe('Maya');
    computer.gate = null;
    await app.profiles.update(children[0].id, { name: 'Mia' });
    expect((await computer.start()).profiles.active()!.name).toBe('Mia');
  });
});
