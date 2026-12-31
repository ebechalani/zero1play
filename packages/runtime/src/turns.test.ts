// @vitest-environment happy-dom
// The same app in two windows of a browser: what is done in one is never undone by what the other still remembers.
import { createActivity, type Activity } from '@zero1/core';
import { pack } from '@zero1/core/content/test-kit.ts';
import { story, wav } from '@zero1/core/file/fixtures.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Zero1App } from './app.ts';
import { createPin } from './pin.ts';
import { AVATAR, createWorld, farm, halfway, noRoom, result, type Computer } from './test-kit.ts';

const world = await createWorld();
const HOUR = 3_600_000;

/** One device with room for any number of windows. The app starts anew in each. */
function device({ computer } = world) {
  const first = computer();
  const open = () => {
    const window = computer();
    window.storage = first.storage;
    window.isShared = true;
    return window;
  };
  return { open, start: () => open().start() };
}
/** Somebody comes back to a window. */
const comeBack = () => document.dispatchEvent(new Event('visibilitychange'));
const made = (app: Zero1App, id: string): Activity =>
  createActivity({ engine: ENGINES.memory, resources: app.library.resources(), catalog: app.library.catalog, lang: 'en', title: id, now: new Date().toISOString(), id });
const titles = (app: Zero1App) => app.workshop.getState().activities.map(({ title }) => title.en);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('a child in two windows', () => {
  it('keeps what was won in both', async () => {
    const { start } = device();
    const one = await start();
    const { id } = await one.profiles.create({ name: 'Maya', avatar: AVATAR });
    await one.profiles.select(id);
    const two = await start();
    await one.progress.finish(result(one.library.activity('farm')!));
    await one.progress.findSurprise('frog');
    await one.progress.finishMission('mars');
    await one.profiles.placeItem(id, { rewardId: 'rug', x: 0.5, y: 0.5, scale: 1, flip: false });
    await one.profiles.update(id, { name: 'Maya B.', level: 2 });

    // The present of the first game was handed over already.
    expect((await two.progress.finish(result(two.library.activity('barn')!)))!.rewards).toEqual([]);
    await two.progress.finishMission('venus');
    expect((await two.progress.finish(result(two.library.activity('pond')!)))!.rewards.map((reward) => reward.id)).toEqual(['three-games']);

    for (const app of [two, await start()]) {
      expect(app.profiles.active()).toMatchObject({ name: 'Maya B.', level: 2, surprises: ['frog'], room: { items: [{ rewardId: 'rug' }] }, rewards: [{ id: 'first-game' }, { id: 'three-games' }] });
      expect(app.progress.getState().attempts.map(({ activityId }) => activityId)).toEqual(['farm', 'barn', 'pond']);
      expect(app.progress.getState().missionsDone).toEqual(['mars', 'venus']);
    }
  });

  it('stays deleted, and whoever plays on does so without a name', async () => {
    const { start } = device();
    const one = await start();
    const { id } = await one.profiles.create({ name: 'Maya', avatar: AVATAR });
    await one.profiles.select(id);
    const two = await start();
    await one.profiles.remove(id);
    expect(await two.progress.finish(result(two.library.activity('barn')!))).toBeNull();
    expect(two.profiles.getState()).toEqual({ profiles: [], activeId: null });
    expect(two.progress.getState()).toEqual({ attempts: [], sessions: [], missionsDone: [] });
    await two.progress.saveSession(halfway(two.library.activity('barn')!));
    const again = await start();
    expect(again.profiles.getState().profiles).toEqual([]);
  });

  it('is one player without a name, not two', async () => {
    const { start } = device();
    const [one, two] = [await start(), await start()];
    const guest = await one.profiles.playAsGuest(AVATAR);
    await one.progress.finish(result(one.library.activity('farm')!));
    expect((await two.profiles.playAsGuest(AVATAR)).id).toBe(guest.id);
    await two.progress.finish(result(two.library.activity('barn')!));
    const { profiles, progress } = await start();
    expect(profiles.getState().profiles).toHaveLength(1);
    expect(progress.getState().attempts).toHaveLength(2);
  });

  it('goes on without a name on a full device, whatever another window does', async () => {
    const { open, start } = device();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const window = open();
    const one = await window.start();
    const two = await start();
    window.gate = noRoom;
    const guest = await one.profiles.playAsGuest(AVATAR);
    await two.profiles.create({ name: 'Sami', avatar: AVATAR });
    comeBack();
    await vi.waitFor(() => expect(one.profiles.getState().profiles.map(({ name }) => name)).toEqual(['Sami', '']));
    expect(one.profiles.active()!.id).toBe(guest.id);
  });
});

describe('a teacher in two windows', () => {
  it('finds the newer work of the other window among the versions', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() });
    const { start } = device();
    const one = await start();
    await one.workshop.save(made(one, 'first'));
    const two = await start();
    const old = two.workshop.activity('first')!;
    // The last save there is only a moment ago. Here nobody has seen it.
    vi.setSystemTime(Date.now() + HOUR);
    await one.workshop.save({ ...one.workshop.activity('first')!, title: { en: 'An hour of work' } }, { always: true });
    await one.workshop.save({ ...one.workshop.activity('first')!, title: { en: 'And a minute' } });
    await two.workshop.save({ ...old, title: { en: 'One word' } });
    expect(two.workshop.activity('first')).toMatchObject({ version: 4, title: { en: 'One word' } });
    expect((await two.workshop.revisions('first')).map(({ activity }) => activity.title.en)).toEqual(['And a minute', 'first']);
    // From now on it is this window that works on it.
    await two.workshop.save({ ...old, title: { en: 'Two words' } });
    expect(await two.workshop.revisions('first')).toHaveLength(2);
  });

  it('hides, deletes and brings back what is there now, not what a window remembers', async () => {
    const { start } = device();
    const one = await start();
    for (const id of ['first', 'second']) await one.workshop.save(made(one, id));
    const lesson = await one.workshop.saveLesson({ title: { en: 'Monday' }, steps: [{ activityId: 'first' }] });
    const tale = await one.workshop.saveStory(story('tale', ['first']));
    const two = await start();
    await one.workshop.save({ ...one.workshop.activity('first')!, title: { en: 'Newer' } });
    await one.workshop.saveLesson({ ...lesson, steps: [{ activityId: 'second' }, { activityId: 'first' }] });
    const newer = await one.workshop.saveStory({ ...tale, title: { en: 'Newer' } });

    await two.workshop.setVisible('first', false);
    expect(two.workshop.activity('first')).toMatchObject({ title: { en: 'Newer' }, status: 'hidden' });
    // That is no new version, and the shelf stays in its order.
    await two.workshop.setVisible('tale', false);
    expect(two.workshop.story('tale')).toEqual({ ...newer, status: 'hidden' });
    const undo = await two.workshop.remove(['first']);
    expect(two.workshop.lesson(lesson.id)!.steps).toEqual([{ activityId: 'second' }]);
    await undo();
    const again = await start();
    expect(again.workshop.activity('first')).toMatchObject({ title: { en: 'Newer' }, status: 'hidden' });
    expect(again.workshop.lesson(lesson.id)!.steps).toEqual([{ activityId: 'second' }, { activityId: 'first' }]);
    expect(again.workshop.story('tale')).toEqual({ ...newer, status: 'hidden' });
  });

  it('sees what was done in the other window as soon as they come back, and an open editor hears of it', async () => {
    const { start } = device();
    const one = await start();
    for (const id of ['first', 'second', 'third']) await one.workshop.save(made(one, id));
    await one.workshop.saveStory(story('tale', ['first']));
    const two = await start();
    const [untouched] = two.workshop.getState().activities.filter(({ id }) => id === 'second');
    await one.workshop.save({ ...one.workshop.activity('first')!, title: { en: 'Newer' } });
    await one.workshop.save(made(one, 'fourth'));
    await one.workshop.remove(['third']);
    await one.workshop.saveStory({ ...one.workshop.story('tale')!, title: { en: 'Another tale' } });
    await one.notes.annotate('cow', { name: { en: 'Bella' } });
    one.settings.update({ music: 0.1 });

    comeBack();
    // Two of them were saved in the same moment, perhaps.
    await vi.waitFor(() => expect(titles(two).sort()).toEqual(['Newer', 'fourth', 'second']));
    expect(two.workshop.story('tale')!.title.en).toBe('Another tale');
    expect(two.workshop.changedElsewhere.getState()).toEqual({ first: 1, third: 1, fourth: 1, tale: 1 });
    expect(two.workshop.activity('second')).toBe(untouched);
    await vi.waitFor(() => expect(two.library.resource('cow')!.name.en).toBe('Bella'));
    expect(two.settings.getState().music).toBe(0.1);
    // The window that did all this has nothing to learn.
    expect(one.workshop.changedElsewhere.getState()).toEqual({});
  });

  it('does not let an editor start again while it is saving, and tells it the next time about everything else', async () => {
    const { start } = device();
    const one = await start();
    for (const id of ['first', 'second']) await one.workshop.save(made(one, id));
    const monday = await one.workshop.saveLesson({ title: { en: 'Monday' }, steps: [] });
    await one.workshop.saveStory(story('tale', ['first']));
    const two = await start();
    // Both windows stand side by side, so nobody comes back to one of them.
    await one.workshop.save({ ...one.workshop.activity('first')!, title: { en: 'Theirs' } });
    await one.workshop.save({ ...one.workshop.activity('second')!, title: { en: 'Theirs' } });
    await one.workshop.saveLesson({ ...monday, title: { en: 'Theirs' } });
    await one.workshop.saveStory({ ...one.workshop.story('tale')!, title: { en: 'Theirs' } });

    await two.workshop.save({ ...two.workshop.activity('first')!, title: { en: 'Mine' } });
    await two.workshop.saveLesson({ ...monday, title: { en: 'Mine' } });
    await two.workshop.saveStory({ ...story('tale', ['first']), title: { en: 'Mine' } });
    expect(two.workshop.changedElsewhere.getState()).toEqual({});
    comeBack();
    await vi.waitFor(() => expect(two.workshop.changedElsewhere.getState()).toEqual({ second: 1 }));
    expect([two.workshop.activity('first'), two.workshop.lesson(monday.id), two.workshop.story('tale')].map((one) => one!.title.en)).toEqual(['Mine', 'Mine', 'Mine']);
    // Once is enough.
    comeBack();
    await new Promise((done) => setTimeout(done, 20));
    expect(two.workshop.changedElsewhere.getState()).toEqual({ second: 1 });
  });

  it('keeps a recording, and the pictures of a pack that the other window has just removed, until they are saved', async () => {
    const { start } = device(await createWorld([await farm(), await pack('sea', ['fish', 'crab'])]));
    const one = await start();
    await one.checkContent();
    await one.content.install(['sea']);
    const two = await start();
    const voice = await one.workshop.storeFile(wav(0.05), 'audio/wav');
    await two.content.remove('sea');
    expect(await two.content.cleanUp()).toMatchObject({ files: 0, isShared: true });

    await one.workshop.save({ ...made(one, 'reef'), voice: { en: voice } });
    const { library, workshop } = await start();
    expect(library.resource('fish')).toBeUndefined();
    const { snapshots } = workshop.activity('reef')!;
    expect(snapshots.map(({ id }) => id)).toContain('fish');
    for (const file of [voice, ...snapshots.map((one) => one.image!)]) expect(await library.fileBytes(file)).toBeDefined();
  });

  it('keeps the own names of pictures when the other window only uses them', async () => {
    const { start } = device();
    const [one, two] = [await start(), await start()];
    await one.notes.annotate('cow', { name: { en: 'Bella' } });
    await two.notes.touch(['cow']);
    expect((await start()).notes.getState().notes.get('cow')).toMatchObject({ name: { en: 'Bella' }, usedAt: expect.any(String) });
  });
});

describe('a device that cannot be read for a while', () => {
  /** Reading fails as when a browser has lost its connection. */
  const outOfReach: Computer['gate'] = (call) => {
    if (/get|find/i.test(call)) throw new DOMException('Connection to Indexed Database server lost', 'UnknownError');
  };

  it('lets the children go on with what is in memory', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { open, start } = device();
    const window = open();
    const app = await window.start();
    const [maya, sami] = [await app.profiles.create({ name: 'Maya', avatar: AVATAR }), await app.profiles.create({ name: 'Sami', avatar: AVATAR })];
    await app.profiles.select(maya.id);
    await app.progress.finish(result(app.library.activity('farm')!));
    await app.progress.finishMission('rocket');
    app.settings.update({ textSize: 1.5, pin: await createPin('1234') });
    const settings = app.settings.getState();

    window.gate = outOfReach;
    comeBack();
    await new Promise((done) => setTimeout(done, 20));
    expect(app.settings.getState()).toBe(settings);
    expect(app.progress.getState()).toMatchObject({ attempts: [{ activityId: 'farm' }], missionsDone: ['rocket'] });
    await app.profiles.select(sami.id);
    expect(app.profiles.active()!.name).toBe('Sami');
    // Nobody gets what belongs to somebody else.
    expect(app.progress.getState()).toMatchObject({ attempts: [], missionsDone: [] });
    expect(app.profiles.getState().profiles).toHaveLength(2);
    expect((await app.profiles.playAsGuest(AVATAR)).guest).toBe(true);

    window.gate = null;
    app.settings.update({ muted: true });
    await vi.waitFor(async () => expect((await start()).settings.getState()).toEqual({ ...settings, muted: true }));
  });
});

it('keeps the games and stories of the child who is playing when only they cannot be read', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { open, start } = device();
  const window = open();
  const app = await window.start();
  const { id } = await app.profiles.create({ name: 'Maya', avatar: AVATAR });
  await app.profiles.select(id);
  await app.progress.finish(result(app.library.activity('farm')!));
  await app.progress.finishMission('rocket');
  // Another window has changed something, so everything is read again.
  const other = await start();
  await other.profiles.update(id, { name: 'Maya B.' });
  window.gate = (call) => {
    if (call === 'attempts.findBy') throw new Error('Failed to read');
  };
  comeBack();
  await vi.waitFor(() => expect(app.profiles.active()!.name).toBe('Maya B.'));
  expect(app.progress.getState()).toMatchObject({ attempts: [{ activityId: 'farm' }], missionsDone: ['rocket'] });

  await other.profiles.update(id, { name: 'Maya' });
  window.gate = (call, [key]) => {
    if (call === 'kv.get' && String(key).startsWith('missions-done')) throw new Error('Failed to read');
  };
  await app.progress.finishMission('ship');
  window.gate = null;
  expect((await start()).progress.getState().missionsDone).toEqual(['rocket', 'ship']);
});

describe('settings in two windows', () => {
  it('are those of a new app when everything was erased in the other one', async () => {
    vi.spyOn(location, 'reload').mockImplementation(() => {});
    const { start } = device();
    const one = await start();
    const fresh = one.settings.getState();
    one.settings.update({ welcomed: true, lang: 'fr', textSize: 1.5, pin: await createPin('1234') });
    await one.profiles.create({ name: 'Maya', avatar: AVATAR });
    await (await start()).eraseEverything();
    comeBack();
    await vi.waitFor(() => expect(one.settings.getState()).toEqual(fresh));
    expect(one.profiles.getState().profiles).toEqual([]);

    // What the old window still knew does not come back with the next change.
    one.settings.update({ muted: true });
    await vi.waitFor(async () => expect((await start()).settings.getState()).toEqual({ ...fresh, muted: true }));
  });

  it('stay as they are here when a full device could not keep them', async () => {
    const { open, start } = device();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const window = open();
    const one = await window.start();
    const two = await start();
    window.gate = noRoom;
    one.settings.update({ muted: true });
    two.settings.update({ music: 0.1 });
    comeBack();
    await new Promise((done) => setTimeout(done, 20));
    expect(one.settings.getState()).toMatchObject({ muted: true, music: 0.35 });
  });
});
