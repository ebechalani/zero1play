// @vitest-environment happy-dom
import { activityFiles, createActivity, duplicateStory, resourceFiles, storyFiles, type Activity, type Mission } from '@zero1/core';
import { story } from '@zero1/core/file/fixtures.ts';
import { bytesOf, pack, picture, picturesIn, resource, storedPictures } from '@zero1/core/content/test-kit.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Zero1App } from './app.ts';
import { ANIMALS, createWorld, farm, game, noRoom, type Computer } from './test-kit.ts';

const world = await createWorld();
const MINUTE = 60_000;
beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-05-21T08:00:00Z') }));
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const later = (ms: number) => vi.setSystemTime(Date.now() + ms);

/** A teacher's activity that was not saved yet. */
function draft(app: Zero1App, id: string, changes: Partial<Activity> = {}): Activity {
  const { catalog, resource: find } = app.library;
  const made = createActivity({ engine: ENGINES.memory, resources: ANIMALS.map((name) => find(name)!), catalog, lang: 'en', title: id, now: new Date().toISOString(), id });
  return { ...made, ...changes };
}
const titled = (activity: Activity, title: string): Activity => ({ ...activity, title: { en: title } });
const titles = (list: Activity[]) => list.map(({ title }) => title.en);

/** A computer with one saved activity of a teacher. */
async function classroom(from = world) {
  const computer = from.computer();
  const app = await computer.start();
  const mine = await app.workshop.save(draft(app, 'mine'));
  return { computer, app, mine };
}

describe('saving', () => {
  it('keeps an activity with copies of its pictures, and brings both back after a restart', async () => {
    const { computer, app, mine } = await classroom();
    expect(mine).toMatchObject({ id: 'mine', version: 1, origin: 'teacher' });
    expect(mine.snapshots.map(({ id }) => id)).toEqual(ANIMALS);
    expect(await storedPictures(computer.storage)).toEqual([...ANIMALS].sort());
    const again = await computer.start();
    expect(again.workshop.activity('mine')).toEqual(mine);
    expect(again.workshop.getState()).toEqual(app.workshop.getState());
  });

  it('counts versions and keeps the day it was made, also when it gets another name', async () => {
    const { app, mine } = await classroom();
    later(MINUTE);
    const renamed = await app.workshop.save(titled(mine, 'New name'));
    expect(renamed).toMatchObject({ version: 2, createdAt: mine.createdAt, title: { en: 'New name' } });
    expect(renamed.updatedAt > mine.updatedAt).toBe(true);
    // An old state that is still open somewhere is saved as the newest one.
    expect(await app.workshop.save(mine)).toMatchObject({ version: 3, title: mine.title });
  });

  it('loses nothing when several changes come at once', async () => {
    const { computer, app, mine } = await classroom();
    const [second, , , third] = await Promise.all([
      app.workshop.save(titled(mine, 'Second')),
      app.workshop.setVisible('mine', false),
      app.workshop.save(draft(app, 'other')),
      app.workshop.save(titled(mine, 'Third')),
    ]);
    expect([second.version, third.version]).toEqual([2, 3]);
    const again = await computer.start();
    expect(again.workshop.activity('mine')).toEqual(third);
    expect(again.workshop.getState().activities).toHaveLength(2);
    expect(titles((await again.workshop.revisions('mine')).map(({ activity }) => activity))).toContain('mine');
  });

  it('shows the activity that was changed last first', async () => {
    const { app, mine } = await classroom();
    later(MINUTE);
    await app.workshop.save(draft(app, 'other'));
    expect(titles(app.workshop.getState().activities)).toEqual(['other', 'mine']);
    later(MINUTE);
    await app.workshop.save(mine);
    expect(titles(app.workshop.getState().activities)).toEqual(['mine', 'other']);
  });

  it('shows and hides an activity for children, which is no new version', async () => {
    const { computer, app, mine } = await classroom();
    await app.workshop.setVisible('mine', false);
    expect(app.workshop.activity('mine')).toEqual({ ...mine, status: 'hidden' });
    const before = app.workshop.getState();
    await app.workshop.setVisible('mine', false);
    await app.workshop.setVisible('nobody', true);
    expect(app.workshop.getState()).toBe(before);
    const again = await computer.start();
    expect(again.workshop.activity('mine')!.status).toBe('hidden');
    await again.workshop.setVisible('mine', true);
    expect(again.workshop.activity('mine')).toEqual({ ...mine, status: 'published' });
  });

  it('makes copies that can be changed without the original', async () => {
    const { app, mine } = await classroom();
    const copy = await app.workshop.duplicate(mine);
    expect(copy).toMatchObject({ version: 1, origin: 'teacher', basedOn: { id: 'mine', version: 1 }, snapshots: mine.snapshots });
    expect(copy.id).not.toBe('mine');
    await app.workshop.save(titled(copy, 'Changed'));
    expect(app.workshop.activity('mine')).toEqual(mine);

    const fromLibrary = await app.workshop.duplicate(app.library.activity('farm')!);
    expect(fromLibrary).toMatchObject({ origin: 'teacher', basedOn: { id: 'farm' } });
    expect(fromLibrary.snapshots.map(({ id }) => id)).toEqual(ANIMALS);
  });
});

describe('versions', () => {
  const versionsOf = async (app: Zero1App) => titles((await app.workshop.revisions('mine')).map(({ activity }) => activity));

  it('are kept for every sitting, not for every small step of the studio', async () => {
    const { computer, app, mine } = await classroom();
    let current = mine;
    const work = async (from: Zero1App, name: string, steps: number) => {
      for (let step = 1; step <= steps; step++) {
        later(MINUTE / 60);
        current = await from.workshop.save(titled(current, `${name} ${step}`));
      }
    };
    await work(app, 'Monday', 30);
    expect(await versionsOf(app)).toEqual(['mine']);
    later(24 * 60 * MINUTE);
    const tuesday = await computer.start();
    await work(tuesday, 'Tuesday', 5);
    expect(await versionsOf(tuesday)).toEqual(['Monday 30', 'mine']);
    // Somebody who works for a long time gets one now and then.
    await work(tuesday, 'Long', 25 * 60);
    expect((await versionsOf(tuesday)).length).toBeGreaterThanOrEqual(4);
    expect((await versionsOf(tuesday)).length).toBeLessThanOrEqual(5);
  });

  it('are always kept when somebody gives them a name', async () => {
    const { app, mine } = await classroom();
    const second = await app.workshop.save(titled(mine, 'Second'));
    await app.workshop.save(titled(second, 'Third'), { label: 'Before the holidays' });
    const revisions = await app.workshop.revisions('mine');
    expect(revisions.map(({ label, activity }) => [label, activity.title.en])).toEqual([['Before the holidays', 'Second'], ['', 'mine']]);
    expect(revisions[0].savedAt).toBe(second.updatedAt);
  });

  it('come back exactly as they were, and the state before is a version too', async () => {
    const { computer, app, mine } = await classroom();
    later(60 * MINUTE);
    await app.workshop.save({ ...titled(mine, 'Two animals'), config: { items: ['cow', 'pig'] } });
    const [revision] = await app.workshop.revisions('mine');
    const restored = await app.workshop.restore(revision);
    expect(restored).toMatchObject({ version: 3, title: mine.title, config: mine.config, snapshots: mine.snapshots, createdAt: mine.createdAt });
    expect(await versionsOf(app)).toEqual(['Two animals', 'mine']);
    const again = await computer.start();
    expect(again.workshop.activity('mine')).toEqual(restored);
    expect(await versionsOf(again)).toEqual(['Two animals', 'mine']);
  });

  it('are at most twenty, and the oldest goes first', async () => {
    const { app, mine } = await classroom();
    for (let i = 2; i <= 25; i++) {
      later(60 * MINUTE);
      await app.workshop.save(titled(mine, `Day ${i}`));
    }
    const kept = await versionsOf(app);
    expect(kept).toHaveLength(20);
    expect([kept[0], kept.at(-1)]).toEqual(['Day 24', 'Day 5']);
  });

  it('are in the right order even when the clock of the device was wrong', async () => {
    const { app, mine } = await classroom();
    later(365 * 24 * 60 * MINUTE);
    await app.workshop.save(titled(mine, 'Next year'));
    later(-365 * 24 * 60 * MINUTE);
    await app.workshop.save(titled(mine, 'Now'));
    await app.workshop.save(titled(mine, 'Later'), { label: 'x' });
    expect(await versionsOf(app)).toEqual(['Now', 'Next year', 'mine']);
  });
});

describe('removing', () => {
  /** Two activities and a lesson that uses both of them. */
  async function withLesson() {
    const setup = await classroom();
    const { app } = setup;
    const other = await app.workshop.save(draft(app, 'other'));
    const steps = ['mine', 'other', 'mine', 'farm'].map((activityId) => ({ activityId }));
    const lesson = await app.workshop.saveLesson({ title: { en: 'Monday' }, steps });
    return { ...setup, other, lesson, stepsOf: (from: Zero1App) => from.workshop.lesson(lesson.id)?.steps.map(({ activityId }) => activityId) };
  }

  it('takes an activity out of lessons, and undoing puts everything back', async () => {
    const { computer, app, mine, lesson, stepsOf } = await withLesson();
    await app.workshop.save(titled(mine, 'Newer'), { label: 'x' });
    const newer = app.workshop.activity('mine');
    const before = app.workshop.getState();
    const undo = await app.workshop.remove(['mine']);
    expect(app.workshop.activity('mine')).toBeUndefined();
    expect(stepsOf(app)).toEqual(['other', 'farm']);
    expect(await computer.storage.docs('revisions').getAll()).toEqual([]);

    await Promise.all([undo(), undo()]);
    await undo();
    expect(app.workshop.getState()).toEqual(before);
    const again = await computer.start();
    expect(again.workshop.activity('mine')).toEqual(newer);
    expect(again.workshop.lesson(lesson.id)).toEqual(lesson);
    expect(await again.workshop.revisions('mine')).toHaveLength(1);
  });

  it('takes a step out of no lesson when a pack has the same game', async () => {
    const own = await createWorld();
    await own.server.publish([await farm(), await pack('space', ['rocket'])]);
    const teacher = await own.computer().start();
    await teacher.content.check();
    await teacher.content.install(['space']);
    await teacher.workshop.saveLesson({ id: 'monday', title: { en: 'Monday' }, steps: [{ activityId: 'space-game' }, { activityId: 'farm' }] });
    const { bytes } = await teacher.workshop.exportAll({ en: 'Everything' });

    // On a computer without the pack the copy brings its game along. The pack comes later.
    const app = await own.computer().start();
    await app.openFile(bytes);
    expect(app.workshop.activity('space-game')).toBeDefined();
    const steps = () => app.workshop.lesson('monday')!.steps.map(({ activityId }) => activityId);
    const undoEarly = await app.workshop.remove(['space-game']);
    expect(steps()).toEqual(['farm']);
    await undoEarly();
    await app.content.check();
    await app.content.install(['space']);
    const undo = await app.workshop.remove(['space-game']);
    expect(app.workshop.activity('space-game')).toBeUndefined();
    expect(steps()).toEqual(['space-game', 'farm']);
    await undo();
    expect(steps()).toEqual(['space-game', 'farm']);
  });

  it('changes nothing when there is nothing to remove, to show or to mend', async () => {
    const { app } = await withLesson();
    const before = app.workshop.getState();
    const undo = await app.workshop.remove(['nobody']);
    await undo();
    await app.workshop.setVisible('nobody', true);
    await app.workshop.mend();
    expect(app.workshop.getState()).toBe(before);
  });

  it('stays removed after a restart, with its versions and in every lesson', async () => {
    const { computer, app, mine, stepsOf } = await withLesson();
    await app.workshop.save(titled(mine, 'Newer'), { label: 'x' });
    await app.workshop.remove(['mine', 'nobody']);
    const again = await computer.start();
    expect(titles(again.workshop.getState().activities)).toEqual(['other']);
    expect(stepsOf(again)).toEqual(['other', 'farm']);
    expect(await again.workshop.revisions('mine')).toEqual([]);
  });

  it('is undone without losing what was done to the lesson since', async () => {
    const { app, lesson, stepsOf } = await withLesson();
    const undo = await app.workshop.remove(['mine']);
    const changed = app.workshop.lesson(lesson.id)!;
    await app.workshop.saveLesson({ ...changed, title: { en: 'Tuesday' }, steps: [...changed.steps, { activityId: 'barn' }] });
    await undo();
    expect(app.workshop.lesson(lesson.id)!.title.en).toBe('Tuesday');
    expect(stepsOf(app)).toEqual(['mine', 'other', 'mine', 'farm', 'barn']);
  });

  it('is undone without bringing back a lesson that was deleted since', async () => {
    const { computer, app, lesson } = await withLesson();
    const undo = await app.workshop.remove(['mine']);
    await app.workshop.removeLesson(lesson.id);
    await undo();
    expect(app.workshop.getState().lessons).toEqual([]);
    expect(await computer.storage.docs('sequences').getAll()).toEqual([]);
    expect(app.workshop.activity('mine')).toBeDefined();
  });

  it('keeps recordings and pictures until it is too late to undo it', async () => {
    const { computer, app: yesterday, mine } = await classroom();
    const bytes = bytesOf(await picture('voice of the teacher'));
    const voice = await yesterday.workshop.storeFile(bytes, 'audio/webm');
    await yesterday.workshop.save({ ...mine, voice: { en: voice } });
    const app = await computer.start();
    const undo = await app.workshop.remove(['mine']);
    await app.content.cleanUp();
    await undo();
    expect((await app.library.fileBytes(voice))!.bytes).toEqual(bytes);

    await app.workshop.remove(['mine']);
    const again = await computer.start();
    await again.content.cleanUp();
    expect(await storedPictures(computer.storage)).toEqual([]);
  });

  it('can be undone once more after a first try failed', async () => {
    const { computer, app } = await withLesson();
    const undo = await app.workshop.remove(['mine']);
    computer.gate = noRoom;
    await expect(undo()).rejects.toMatchObject({ name: 'StorageFullError' });
    expect(app.workshop.activity('mine')).toBeUndefined();
    computer.gate = null;
    await undo();
    expect(app.workshop.activity('mine')).toBeDefined();
  });
});

describe('lessons', () => {
  it('are saved, changed, removed and brought back', async () => {
    const { computer, app } = await classroom();
    const cover = app.library.resource('cow')!.image!;
    const lesson = await app.workshop.saveLesson({ title: { en: 'Farm day' }, steps: [{ activityId: 'mine' }], cover });
    expect(lesson).toMatchObject({ version: 1, origin: 'teacher', status: 'published', description: {} });
    later(MINUTE);
    const changed = await app.workshop.saveLesson({ ...lesson, title: { en: 'Farm week' } });
    expect(changed).toMatchObject({ id: lesson.id, version: 2, createdAt: lesson.createdAt, cover });
    const undo = await app.workshop.removeLesson(lesson.id);
    expect(app.workshop.getState().lessons).toEqual([]);
    await undo();
    expect((await computer.start()).workshop.getState().lessons).toEqual([changed]);
    await (await (await computer.start()).workshop.removeLesson('nobody'))();
  });
});

describe('stories', () => {
  /** The cow stands on stage, and somebody recorded what is said. */
  async function told(app: Zero1App, voice = 'voice of the teacher'): Promise<Mission> {
    const recorded = await app.workshop.storeFile(bytesOf(await picture(voice)), 'audio/webm');
    return story('tale', ['mine', 'farm'], {
      startId: 'hello',
      scenes: [
        { id: 'hello', type: 'dialogue', propId: 'cow', lines: [{ speaker: 'zero', text: { en: 'Moo!' }, voice: { en: recorded } }], next: 'game' },
        { id: 'game', type: 'activity', activityId: 'mine', next: 'end' },
        { id: 'end', type: 'ending', text: { en: 'The end' } },
      ],
    });
  }

  it('are saved with their pictures and recordings, changed, removed and brought back', async () => {
    const { computer, app } = await classroom();
    const saved = await app.workshop.saveStory(await told(app));
    expect(saved).toMatchObject({ id: 'tale', version: 1, snapshots: [{ id: 'cow' }] });
    expect(app.workshop.story('tale')).toBe(saved);
    later(MINUTE);
    const changed = await app.workshop.saveStory({ ...saved, title: { en: 'Another name' } });
    expect(changed).toMatchObject({ version: 2, createdAt: saved.createdAt });
    expect(changed.updatedAt > saved.updatedAt).toBe(true);

    const undo = await app.workshop.removeStory('tale');
    expect(app.workshop.getState().stories).toEqual([]);
    expect(app.workshop.activity('mine')).toBeDefined();
    await app.content.cleanUp();
    await undo();
    const again = await computer.start();
    expect(again.workshop.getState().stories).toEqual([changed]);
    for (const file of storyFiles(changed)) expect(await again.library.fileBytes(file)).toBeDefined();
    await (await again.workshop.removeStory('nobody'))();

    await again.workshop.removeStory('tale');
    const empty = await computer.start();
    await empty.content.cleanUp();
    expect(await storedPictures(computer.storage)).toEqual([...ANIMALS].sort());
  });

  it('stay as they are when one of their games is deleted', async () => {
    const { app } = await classroom();
    const saved = await app.workshop.saveStory(await told(app));
    const undo = await app.workshop.remove(['mine']);
    expect(app.workshop.story('tale')).toBe(saved);
    await undo();
    expect(app.workshop.story('tale')).toBe(saved);
  });

  it('keep the pictures they were saved with, in every copy too', async () => {
    const own = await createWorld();
    const { computer, app } = await classroom(own);
    const saved = await app.workshop.saveStory(await told(app));
    // After the second update, nobody keeps the first content for a rollback.
    for (const name of ['Second', 'Third']) {
      await own.server.publish([await farm(['hen'], { name: { en: name }, activities: [game('farm', ['hen'])] })]);
      await app.content.check();
      await app.content.install(['zero1-core']);
    }
    expect(app.library.resource('cow')).toBeUndefined();
    const again = await computer.start();
    await again.content.cleanUp();
    expect(again.workshop.story('tale')).toEqual(saved);
    const copy = await again.workshop.saveStory(duplicateStory(saved));
    expect(copy).toMatchObject({ version: 1, title: { en: 'Story tale (copy)' }, snapshots: saved.snapshots });
    expect(copy.id).not.toBe('tale');
    for (const file of storyFiles(copy)) expect(await again.library.fileBytes(file)).toBeDefined();
  });
});

describe('files of an activity that is still being edited', () => {
  it('survive the clean-up, and go when nothing came of them', async () => {
    const { computer, app, mine } = await classroom();
    await app.workshop.remove(['mine']);
    const [first, second] = [bytesOf(await picture('first try')), bytesOf(await picture('second try'))];
    const ref = await app.workshop.storeFile(first, 'audio/webm', { width: 5 });
    expect(ref).toMatchObject({ mime: 'audio/webm', bytes: first.length, width: 5 });
    const voice = await app.workshop.storeFile(second, 'audio/webm');
    await app.content.cleanUp();
    expect(await storedPictures(computer.storage)).toEqual(expect.arrayContaining(['first try', 'second try']));
    await app.workshop.save({ ...draft(app, 'spoken'), voice: { en: voice } });

    const again = await computer.start();
    await again.content.cleanUp();
    expect(await storedPictures(computer.storage)).toEqual([...ANIMALS, 'second try'].sort());
    expect(mine.voice).toEqual({});
  });
});

describe('content that changes', () => {
  /** Every picture and sound an activity mentions can be shown. */
  async function isWhole(app: Zero1App, activity: Activity) {
    const files = activityFiles(activity);
    const found = await Promise.all(files.map(async (file) => (await app.library.fileBytes(file)) && app.library.fileUrl(file)));
    return files.length > 0 && found.every(Boolean);
  }

  it('leaves the activities of a teacher as they were saved', async () => {
    const own = await createWorld();
    const { computer, app, mine } = await classroom(own);
    // The cow gets a new picture and the pig is gone, and nothing on the device needs the old ones except the teacher.
    const changed = await farm(['cow/red', 'hen', 'duck', 'cat', 'dog'], { activities: [game('farm', ['cow', 'hen'])] });
    changed.resources[0] = resource('cow', { image: await picture('cow/red'), version: 2 });
    await own.server.publish([changed]);
    await app.content.check();
    await app.content.install(['zero1-core']);
    expect(app.library.resource('pig')).toBeUndefined();
    expect(picturesIn(resourceFiles(app.library.resource('cow')!).map(({ hash }) => hash))).toEqual(['cow/red']);

    // A second update makes the first content the one before the previous, so that nobody keeps it for a rollback.
    await own.server.publish([{ ...changed, name: { en: 'Third' } }]);
    await app.content.check();
    await app.content.install(['zero1-core']);
    const again = await computer.start();
    await again.started();
    await again.content.cleanUp();
    const kept = again.workshop.activity('mine')!;
    expect(kept).toEqual(mine);
    expect(await isWhole(again, kept)).toBe(true);
    expect(picturesIn(activityFiles(kept).map(({ hash }) => hash)).sort()).toEqual([...ANIMALS].sort());

    // A copy and a version of it are as whole as the activity itself.
    const copy = await again.workshop.duplicate(kept);
    expect(copy.snapshots).toEqual(mine.snapshots);
    // Saving it again takes the new cow. The pig is no longer in the library, so its copy stays.
    const saved = await again.workshop.save(kept);
    expect(picturesIn(activityFiles(saved).map(({ hash }) => hash)).sort()).toEqual(['cat', 'cow/red', 'dog', 'duck', 'hen', 'pig']);
    const [before] = await again.workshop.revisions('mine');
    expect((await again.workshop.restore(before)).snapshots).toEqual(mine.snapshots);
  });

  it('keeps an activity whole when the pack of its pictures is removed', async () => {
    const own = await createWorld();
    const computer = own.computer();
    const app = await computer.start();
    await own.server.publish([await farm(), await pack('sea', ['fish', 'crab'])]);
    await app.content.check();
    await app.content.install(['sea']);
    const mine = await app.workshop.save(draft(app, 'mine', { config: { items: ['fish', 'crab', 'cow'] } }));
    await app.content.remove('sea');
    const again = await computer.start();
    await again.content.cleanUp();
    expect(again.library.resource('fish')).toBeUndefined();
    expect(await isWhole(again, again.workshop.activity('mine')!)).toBe(true);
    expect(again.workshop.activity('mine')).toEqual(mine);
  });
});

describe('a full device', () => {
  const FULL = { name: 'StorageFullError' };
  /** Only the documents still fit, not the pictures. */
  const noRoomForFiles = (call: string) => (call === 'blobs.put' ? noRoom(call, []) : undefined);

  async function unchanged(computer: Computer, app: Zero1App, work: () => Promise<unknown>) {
    const before = app.workshop.getState();
    for (const gate of [noRoom, noRoomForFiles]) {
      computer.gate = gate;
      const failure = await work().then(() => null, (error: unknown) => error);
      if (gate === noRoom) expect(failure).toMatchObject(FULL);
      if (failure) expect(app.workshop.getState()).toBe(before);
      computer.gate = null;
      if (!failure) return;
      expect((await computer.storage.docs('activities').getAll()).length).toBe(before.activities.length);
    }
  }

  it('never shows something that is not saved', async () => {
    const { computer, app, mine } = await classroom();
    const lesson = await app.workshop.saveLesson({ title: { en: 'Monday' }, steps: [{ activityId: 'mine' }] });
    await computer.storage.blobs.delete(activityFiles(mine).map(({ hash }) => hash));
    await unchanged(computer, app, () => app.workshop.save(draft(app, 'new')));
    await unchanged(computer, app, () => app.workshop.duplicate(mine));
    await unchanged(computer, app, () => app.workshop.storeFile(new Uint8Array(5), 'audio/webm'));
    computer.gate = noRoom;
    const before = app.workshop.getState();
    await expect(app.workshop.setVisible('mine', false)).rejects.toMatchObject(FULL);
    await expect(app.workshop.saveLesson({ ...lesson, title: { en: 'Tuesday' } })).rejects.toMatchObject(FULL);
    await expect(app.workshop.remove(['mine'])).rejects.toMatchObject(FULL);
    expect(app.workshop.getState()).toBe(before);
    // Deleting works, and makes room.
    await app.workshop.removeLesson(lesson.id);
    await app.workshop.remove(['mine']);
    computer.gate = null;
    expect((await computer.start()).workshop.getState()).toEqual({ activities: [], lessons: [], stories: [] });
  });

  it('goes on with the next change after one that failed', async () => {
    const { computer, app, mine } = await classroom();
    computer.gate = noRoom;
    const failed = app.workshop.save(titled(mine, 'Lost'));
    await expect(failed).rejects.toMatchObject(FULL);
    computer.gate = null;
    expect(await app.workshop.save(titled(mine, 'Saved'))).toMatchObject({ version: 2 });
  });
});
