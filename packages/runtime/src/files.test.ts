// @vitest-environment happy-dom
import { activityFiles, createActivity, FILE_ERROR_MESSAGES, storyActivityIds, storyFiles, type Activity, type FileRef, type Resource } from '@zero1/core';
import { bytesOf, createTestServer, pack, picture, picturesIn, resource, storedPictures } from '@zero1/core/content/test-kit.ts';
import { raw, story, svg, wav, zip } from '@zero1/core/file/fixtures.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { OpenedContent, Zero1App } from './app.ts';
import { ANIMALS, createWorld, farm, game, noRoom, type World } from './test-kit.ts';

const world = await createWorld();
afterEach(() => vi.restoreAllMocks());

function made(app: Zero1App, id: string, pictures: string[] = ANIMALS): Activity {
  const { catalog, resource: find } = app.library;
  const resources = pictures.map((name) => find(name)!);
  return createActivity({ engine: ENGINES.memory, resources, catalog, lang: 'en', title: id, now: new Date().toISOString(), id });
}
async function open(app: Zero1App, bytes: Uint8Array): Promise<Extract<OpenedContent, { kind: 'activities' }>> {
  const opened = await app.openFile(bytes);
  if (opened.kind !== 'activities') throw new Error('This is a pack');
  return opened;
}
/** Every file of an activity, as this device can show it. */
async function shown(app: Zero1App, activity: Activity) {
  return Promise.all(activityFiles(activity).map(async (file) => (await app.library.fileBytes(file))?.bytes));
}
const isWhole = async (app: Zero1App, activity: Activity) => (await shown(app, activity)).every(Boolean);

describe('taking work to another computer', () => {
  it('brings activities, recordings, pictures and the lesson, without the internet', async () => {
    const teacher = await world.computer().start();
    const voice = await teacher.workshop.storeFile(wav(1), 'audio/wav');
    const thumbnail = await teacher.workshop.storeFile(svg('<rect width="4" height="3"/>'), 'image/svg+xml');
    const first = await teacher.workshop.save({ ...made(teacher, 'first'), voice: { en: voice }, thumbnail });
    const second = await teacher.workshop.save(made(teacher, 'second', ['cow', 'pig']));
    const lesson = await teacher.workshop.saveLesson({ title: { en: 'Farm day' }, steps: [{ activityId: 'second', note: { en: 'Easy' } }, { activityId: 'first' }, { activityId: 'second' }] });
    const { bytes, fileName, omitted } = await teacher.workshop.exportActivities([first, second], lesson);
    expect([fileName, omitted]).toEqual(['Farm_day.zero1', []]);

    // A computer that has neither the internet nor any of the pictures.
    const computer = world.computer({ starter: null, contentUrl: '' });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    computer.online.set(false);
    const app = await computer.start();
    const opened = await open(app, bytes);
    expect(opened).toMatchObject({ missing: [], warnings: [] });
    expect(opened.activities.map(({ id, title, origin }) => [id, title.en, origin])).toEqual([['first', 'first', 'imported'], ['second', 'second', 'imported']]);

    const again = await computer.start();
    const [mine, other] = ['first', 'second'].map((id) => again.workshop.activity(id)!);
    expect(await shown(again, mine)).toEqual(await shown(teacher, first));
    expect(await shown(again, other)).toEqual(await shown(teacher, second));
    expect(mine).toMatchObject({ config: first.config, voice: { en: voice }, snapshots: first.snapshots });
    expect((await again.library.fileBytes(mine.thumbnail!))!.mime).toBe('image/svg+xml');
    expect(again.workshop.lesson(lesson.id)).toMatchObject({ title: { en: 'Farm day' }, steps: lesson.steps, origin: 'imported' });
  });

  it('brings a story with its games, those of the teacher and those of the library', async () => {
    const teacher = await world.computer().start();
    const voice = await teacher.workshop.storeFile(wav(3), 'audio/wav');
    await teacher.workshop.save(made(teacher, 'mine', ['cow', 'pig']));
    const { scenes, ...rest } = story('tale', ['mine', 'farm', 'nowhere']);
    const tale = await teacher.workshop.saveStory({
      ...rest,
      startId: 'hello',
      scenes: [{ id: 'hello', type: 'dialogue', backgroundId: 'duck', propId: 'cat', lines: [{ speaker: 'zero', text: { en: 'Hello!' }, expression: 'waving', voice: { en: voice } }], next: 'game-0' }, ...scenes],
    });
    const { bytes, fileName, omitted } = await teacher.workshop.exportStory(tale);
    expect([fileName, omitted]).toEqual(['Story_tale.zero1', []]);

    const computer = world.computer({ starter: null, contentUrl: '' });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    computer.online.set(false);
    const opened = await open(await computer.start(), bytes);
    expect(opened).toMatchObject({ lessons: [], missing: [], warnings: [] });
    const again = await computer.start();
    const { snapshots, updatedAt: _, ...same } = tale;
    expect(again.workshop.story('tale')).toMatchObject({ ...same, origin: 'imported', snapshots: snapshots.map(({ id, version }) => ({ id, version })) });
    for (const file of storyFiles(tale)) expect((await again.library.fileBytes(file))?.bytes).toEqual((await teacher.library.fileBytes(file))?.bytes);
    expect(again.workshop.getState().activities.map(({ id }) => id).sort()).toEqual(['farm', 'mine']);
    for (const activity of again.workshop.getState().activities) expect(await isWhole(again, activity)).toBe(true);
    // Whoever opens it once more gets a story of its own, with games of its own.
    const twice = await open(again, bytes);
    expect(twice.stories.map(({ id }) => id)).toEqual([expect.not.stringMatching(/^tale$/)]);
    expect(storyActivityIds(twice.stories[0])).toEqual([...twice.activities.map(({ id }) => id), 'nowhere']);
    expect(again.workshop.getState()).toMatchObject({ activities: { length: 4 }, stories: { length: 2 } });
  });

  it('brings back everything that a teacher has made, after all was deleted', async () => {
    const own = await createWorld();
    await own.server.publish([await farm(), await pack('space', ['rocket'])]);
    const teacher = await own.computer().start();
    await teacher.content.check();
    await teacher.content.install(['space']);
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-05-18T08:00:00.000Z') });
    const day = () => vi.setSystemTime(Date.now() + 86_400_000);
    await teacher.workshop.save(made(teacher, 'first'));
    day();
    await teacher.workshop.save(made(teacher, 'second', ['cow', 'pig']));
    // One lesson with a game of the app itself, and one with a game of a pack.
    await teacher.workshop.saveLesson({ id: 'monday', title: { en: 'Monday' }, steps: [{ activityId: 'farm', note: { en: 'Easy' } }, { activityId: 'first' }] });
    day();
    await teacher.workshop.saveLesson({ id: 'tuesday', title: { en: 'Tuesday' }, steps: [{ activityId: 'space-game' }] });
    await teacher.workshop.saveStory(story('tale', ['second', 'farm']));
    day();
    await teacher.workshop.saveStory(story('goodnight', []));
    const before = teacher.workshop.getState();
    const { bytes, fileName, omitted } = await teacher.workshop.exportAll({ en: 'My activities 2026-05-21' });
    expect([fileName, omitted]).toEqual(['My_activities_2026-05-21.zero1', []]);
    vi.useRealTimers();

    const computer = own.computer({ contentUrl: '' });
    const opened = await open(await computer.start(), bytes);
    expect(opened).toMatchObject({ isCopy: true, missing: [], warnings: [] });
    const app = await computer.start();
    const after = app.workshop.getState();
    const known = (list: { id: string; title: object; updatedAt: string }[]) => list.map(({ id, title, updatedAt }) => ({ id, title, updatedAt }));
    // The game of the app itself is everywhere already. That of the pack came along, because the pack is not here.
    expect(known(after.activities.filter(({ id }) => id !== 'space-game'))).toEqual(known(before.activities));
    expect(after.activities.map(({ id }) => id).sort()).toEqual(['first', 'second', 'space-game']);
    expect(known(after.lessons)).toEqual(known(before.lessons));
    expect(known(after.stories)).toEqual(known(before.stories));
    expect(app.workshop.lesson('monday')!.steps).toEqual(before.lessons.find(({ id }) => id === 'monday')!.steps);
    expect(storyActivityIds(app.workshop.story('tale')!)).toEqual(['second', 'farm']);
    for (const activity of after.activities) expect(await isWhole(app, activity)).toBe(true);
  });

  it('makes a second copy of what is there already, and changes nothing', async () => {
    const teacher = await world.computer().start();
    const mine = await teacher.workshop.save(made(teacher, 'mine'));
    const lesson = await teacher.workshop.saveLesson({ title: { en: 'Farm day' }, steps: [{ activityId: 'mine' }, { activityId: 'farm' }] });
    const { bytes } = await teacher.workshop.exportActivities([mine, teacher.library.activity('farm')!], lesson);

    const computer = world.computer();
    const app = await computer.start();
    const once = await open(app, bytes);
    await app.workshop.save({ ...once.activities[0], title: { en: 'My own name' } });
    // Twice at the same moment, as after an impatient double click.
    const [twice, thrice] = await Promise.all([open(app, bytes), open(app, bytes)]);
    const all = [once, twice, thrice].flatMap(({ activities }) => activities);
    expect(new Set(all.map(({ id }) => id)).size).toBe(6);
    expect(new Set([once, twice, thrice].map((one) => one.lessons[0].id)).size).toBe(3);
    // An activity of the library keeps its place there, so the copy is another one.
    expect(once.activities.map(({ id }) => id)).toEqual(['mine', expect.not.stringMatching(/^farm$/)]);
    for (const { lessons, activities } of [once, twice, thrice]) expect(lessons[0].steps.map(({ activityId }) => activityId)).toEqual(activities.map(({ id }) => id));
    expect(app.workshop.activity('mine')!.title.en).toBe('My own name');
    expect((await computer.start()).workshop.getState().activities).toHaveLength(6);
  });

  it('puts what was just added first, however old it is', async () => {
    const teacher = await world.computer().start();
    const old = await teacher.workshop.save(made(teacher, 'old'));
    const { bytes } = await teacher.workshop.exportActivities([{ ...old, updatedAt: '2020-01-01T00:00:00.000Z' }]);
    const app = await world.computer().start();
    await app.workshop.save(made(app, 'new'));
    await open(app, bytes);
    expect(app.workshop.getState().activities.map(({ id }) => id)).toEqual(['old', 'new']);
  });

  it('takes an activity as it was saved, whatever has happened to the library since', async () => {
    const own = await createWorld();
    const teacher = await own.computer().start();
    const mine = await teacher.workshop.save(made(teacher, 'mine'));
    await own.server.publish([await farm(['cow/red', 'hen'])]);
    await teacher.content.check();
    await teacher.content.install(['zero1-core']);
    const { bytes, omitted } = await teacher.workshop.exportActivities([mine]);
    expect(omitted).toEqual([]);
    const app = await own.computer().start();
    const [imported] = (await open(app, bytes)).activities;
    expect(picturesIn(activityFiles(imported).map(({ hash }) => hash)).sort()).toEqual([...ANIMALS].sort());
  });

  it('names the file in the language of the interface', async () => {
    const own = await createWorld([await farm(ANIMALS, { name: { en: 'Farm Pack', fr: 'Pack de la ferme' } })]);
    const app = await own.computer().start();
    const mine = await app.workshop.save({ ...made(app, 'mine'), title: { en: 'Farm', fr: 'La ferme', ar: 'المَزْرَعَة' } });
    app.settings.update({ lang: 'fr' });
    expect((await app.workshop.exportActivities([mine])).fileName).toBe('La_ferme.zero1');
    expect((await app.workshop.exportPack('zero1-core')).fileName).toBe('Pack_de_la_ferme_v1.zero1pack');
    app.settings.update({ lang: 'ar' });
    expect((await app.workshop.exportActivities([mine])).fileName).toBe('المزرعة.zero1');
  });
});

describe('a picture that must not travel', () => {
  const RESTRICTED = { owner: 'A photographer', license: 'For Zero1 only', embeddable: false };

  /** A world with a pack of photos that are not free, and an activity made with one of them. */
  async function photoWorld() {
    const own = await createWorld();
    const photo = async (name: string, version = 1): Promise<Resource> => resource('lion', { version, image: await picture(name), rights: RESTRICTED });
    const photos = async (name = 'lion', version = 1) => ({ ...(await pack('photos', [])), resources: [await photo(name, version)], activities: [] });
    await own.server.publish([await farm(), await photos()]);
    const teacher = await own.computer().start();
    await teacher.content.check();
    await teacher.content.install(['photos']);
    const mine = await teacher.workshop.save(made(teacher, 'mine', ['cow', 'lion', 'pig']));
    const written = await teacher.workshop.exportActivities([mine]);
    expect(written.omitted.map(({ id }) => id)).toEqual(['lion']);
    return { own, photo, photos, mine, bytes: written.bytes };
  }
  const lionOf = ({ snapshots }: Activity) => snapshots.find(({ id }) => id === 'lion')!;
  const install = async (app: Zero1App) => {
    await app.content.check();
    await app.content.install(['photos']);
  };

  it('is there when the other computer has the same pack', async () => {
    const { own, mine, bytes } = await photoWorld();
    const app = await own.computer().start();
    await install(app);
    const { activities, missing } = await open(app, bytes);
    expect(missing).toEqual([]);
    expect(lionOf(activities[0])).toEqual(lionOf(mine));
    expect(await isWhole(app, activities[0])).toBe(true);
    // The copy belongs to the activity now, so the pack can go.
    await app.content.remove('photos');
    await app.content.cleanUp();
    expect(await isWhole(app, app.workshop.activity('mine')!)).toBe(true);
  });

  it('is reported with the pack that has this very version, when several packs have it', async () => {
    const { own, photo, photos } = await photoWorld();
    // The library shows the newest one, and the activity was made with the old one.
    await own.server.publish([await farm(), await photos(), { ...(await pack('album', [])), resources: [await photo('lion/new', 2)], activities: [] }]);
    const teacher = await own.computer().start();
    await teacher.content.check();
    await teacher.content.install(['photos']);
    const mine = await teacher.workshop.save(made(teacher, 'mine', ['cow', 'lion']));
    await teacher.content.install(['album']);
    expect(teacher.library.resource('lion')!.version).toBe(2);
    const { missing } = await open(await own.computer().start(), (await teacher.workshop.exportActivities([mine])).bytes);
    expect(missing.map(({ version, pack: from }) => [version, from])).toEqual([[1, { id: 'photos', version: 1 }]]);
  });

  it('is replaced by the version that the other computer has', async () => {
    const { own, photos, bytes } = await photoWorld();
    await own.server.publish([await farm(), await photos('lion/old', 2)]);
    const computer = own.computer();
    const app = await computer.start();
    await install(app);
    const { activities, missing } = await open(app, bytes);
    expect(missing).toEqual([]);
    expect(lionOf(activities[0])).toEqual(app.library.resource('lion'));
    const again = await computer.start();
    expect(picturesIn(activityFiles(again.workshop.activity('mine')!).map(({ hash }) => hash)).sort()).toEqual(['cow', 'lion/old', 'pig']);
    expect(await isWhole(again, again.workshop.activity('mine')!)).toBe(true);
  });

  it('is reported with the pack that has it, and appears as soon as that pack is installed', async () => {
    const { own, photos, bytes } = await photoWorld();
    const computer = own.computer();
    computer.online.set(false);
    const app = await computer.start();
    const { activities, missing } = await open(app, bytes);
    expect(missing.map(({ id, name, pack: from }) => [id, name.en, from])).toEqual([['lion', 'lion', { id: 'photos', version: 1 }]]);
    expect(await isWhole(app, activities[0])).toBe(false);

    // By the time the pack is installed there is a newer photo.
    await own.server.publish([await farm(), await photos('lion/new', 2)]);
    computer.online.set(true);
    const later = await computer.start();
    expect(await isWhole(later, later.workshop.activity('mine')!)).toBe(false);
    const { version } = later.workshop.activity('mine')!;
    await install(later);
    await vi.waitFor(async () => expect(await isWhole(later, later.workshop.activity('mine')!)).toBe(true));
    const mended = later.workshop.activity('mine')!;
    expect(lionOf(mended)).toEqual(later.library.resource('lion'));
    expect(mended.version).toBe(version);
    expect((await computer.start()).workshop.activity('mine')).toEqual(mended);
  });
  it('appears on the stage of a story in the same way', async () => {
    const { own } = await photoWorld();
    const teacher = await own.computer().start();
    await install(teacher);
    const tale = await teacher.workshop.saveStory(story('tale', [], { scenes: [{ id: 'end', type: 'ending', propId: 'lion', text: { en: 'Roar!' } }] }));
    const { bytes, omitted } = await teacher.workshop.exportStory(tale);
    expect(omitted.map(({ id }) => id)).toEqual(['lion']);
    const app = await own.computer().start();
    const { missing } = await open(app, bytes);
    expect(missing.map(({ id, pack: from }) => [id, from])).toEqual([['lion', { id: 'photos', version: 1 }]]);
    await install(app);
    await vi.waitFor(async () => {
      const [picture] = storyFiles(app.workshop.story('tale')!);
      expect(await app.library.fileBytes(picture)).toBeDefined();
    });
    expect(app.workshop.story('tale')).toMatchObject({ version: tale.version, snapshots: tale.snapshots });
  });


  it('is found at the next start when the app was closed before it could be put in', async () => {
    const { own, photos, bytes } = await photoWorld();
    await own.server.publish([await farm(), await photos('lion/new', 2)]);
    const computer = own.computer();
    const app = await computer.start();
    await open(app, bytes);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    computer.gate = (call, args) => {
      // Everything but the mended activity can be saved.
      if (call === 'atomic' && JSON.stringify(args).includes('"store":"activities"')) throw new Error('The power went out');
    };
    await install(app);
    computer.gate = null;
    const again = await computer.start();
    expect(await isWhole(again, again.workshop.activity('mine')!)).toBe(false);
    await again.started();
    expect(await isWhole(again, again.workshop.activity('mine')!)).toBe(true);
  });

  it('is kept with the activity when a new version of the app brings it', async () => {
    const { own, bytes } = await photoWorld();
    const computer = own.computer();
    await open(await computer.start(), bytes);
    const before = computer.starter;
    computer.starter = await own.server.publish([await farm([...ANIMALS, 'lion'])]);
    await (await computer.start()).started();
    expect(await storedPictures(computer.storage)).toEqual(['cow', 'lion', 'pig']);
    // The app after that one does not have the picture any more.
    computer.starter = before;
    const last = await computer.start();
    expect(await isWhole(last, last.workshop.activity('mine')!)).toBe(true);
  });

  it('names no pack when the file does not', async () => {
    const own = await createWorld();
    const teacher = await own.computer({ starter: null, contentUrl: '' }).start();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const lion = resource('lion', { image: await picture('lion'), rights: RESTRICTED });
    const { bytes } = await teacher.workshop.exportActivities([game('mine', ['lion'], { snapshots: [lion], origin: 'teacher' })]);
    const { missing } = await open(await own.computer().start(), bytes);
    expect(missing.map(({ id, pack: from }) => [id, from])).toEqual([['lion', null]]);
  });
});

describe('a file that is not what it should be', () => {
  /** A file that says it is one of ours, with these documents inside. */
  const zero1 = (manifest: object, content: object = {}) => zip([{ name: 'manifest.json', content: JSON.stringify(manifest) }, { name: 'content.json', content: JSON.stringify(content) }]);

  it.each([
    ['nothing at all', () => new Uint8Array(), 'empty'],
    ['a photo', async () => bytesOf(await picture('photo')), 'not-a-zero1-file'],
    ['some other ZIP file', () => zip([{ name: 'letter.txt', content: 'Hello' }]), 'not-a-zero1-file'],
    ['a file from the future', () => zero1({ format: 'zero1.activity', formatVersion: 99 }), 'newer-format'],
    ['half a file', (whole: Uint8Array) => whole.slice(0, whole.length / 2), 'damaged'],
    ['a file with a changed byte', (whole: Uint8Array) => whole.map((byte, i) => (i === 200 ? byte ^ 1 : byte)), 'damaged'],
    ['a file without its content', () => zero1({ format: 'zero1.activity', formatVersion: 1 }), 'damaged'],
  ])('adds nothing: %s', async (_, make, code) => {
    const teacher = await world.computer().start();
    const { bytes } = await teacher.workshop.exportActivities([made(teacher, 'mine')]);
    const computer = world.computer();
    const app = await computer.start();
    const [before, writes] = [app.workshop.getState(), [] as string[]];
    computer.gate = (call) => void (/put|set|atomic/i.test(call) && writes.push(call));
    const failure = await app.openFile(await make(bytes)).then(() => null, (error: unknown) => error);
    expect(failure).toMatchObject({ name: 'Zero1FileError', code });
    expect(FILE_ERROR_MESSAGES).toHaveProperty(code);
    expect(app.workshop.getState()).toBe(before);
    expect(writes).toEqual([]);
  });

  it('loses only the picture that is dangerous, and says so', async () => {
    const teacher = await world.computer({ starter: null, contentUrl: '' }).start();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const store = async (bytes: Uint8Array): Promise<FileRef> => teacher.workshop.storeFile(bytes, 'image/svg+xml');
    const [good, scripted, broken] = await Promise.all([store(svg()), store(svg('<script>alert(1)</script><circle r="1"/>')), store(raw('<svg xmlns="http://www.w3.org/2000/svg"><g></svg>'))]);
    const snapshots = [resource('good', { image: good }), resource('scripted', { image: scripted }), resource('cow', { image: broken }), resource('ghost', { image: broken })];
    const { bytes } = await teacher.workshop.exportActivities([game('mine', snapshots.map(({ id }) => id), { snapshots, origin: 'teacher' })]);

    const app = await world.computer().start();
    const { activities, warnings, missing } = await open(app, bytes);
    expect(warnings.map(({ code, subject }) => [code, subject.en])).toEqual([['picture-cleaned', 'scripted'], ['picture-removed', 'cow'], ['picture-removed', 'ghost']]);
    // There is a cow in the library. Nobody knows a ghost.
    expect(activities[0].snapshots.find(({ id }) => id === 'cow')).toEqual(app.library.resource('cow'));
    expect(missing.map(({ id }) => id)).toEqual(['ghost']);
    const text = (await shown(app, activities[0])).map((file) => new TextDecoder().decode(file)).join();
    expect(text).not.toContain('script');
  });

  it('says which activities this app cannot play', async () => {
    const teacher = await world.computer().start();
    const odd = await teacher.workshop.save({ ...made(teacher, 'mine'), engine: { id: 'time-machine', version: '1.0.0' } });
    const { bytes } = await teacher.workshop.exportActivities([odd]);
    const { warnings } = await open(await world.computer().start(), bytes);
    expect(warnings.map(({ code, subject }) => [code, subject.en])).toEqual([['activity-unreadable', 'mine']]);
  });
});

describe('a pack on a USB stick', () => {
  async function seaWorld(): Promise<{ own: World; bytes: Uint8Array; newer: Uint8Array }> {
    const own = await createWorld();
    const teacher = await own.computer().start();
    const sea = async (pictures: string[]) => {
      await own.server.publish([await farm(), { ...(await pack('sea', pictures)), activities: [game('sea-game', pictures)] }]);
      await teacher.content.check();
      await teacher.content.install(['sea']);
      return (await teacher.workshop.exportPack('sea')).bytes;
    };
    return { own, bytes: await sea(['fish', 'crab']), newer: await sea(['fish', 'crab', 'shark']) };
  }

  it('is installed without the internet, once', async () => {
    const { own, bytes, newer } = await seaWorld();
    const computer = own.computer();
    computer.online.set(false);
    const app = await computer.start();
    expect(await app.openFile(bytes)).toMatchObject({ kind: 'pack', pack: { id: 'sea' }, result: 'installed' });
    expect(app.library.activity('sea-game')).toBeDefined();
    expect(await app.openFile(bytes)).toMatchObject({ result: 'already-installed' });
    expect(await app.openFile(newer)).toMatchObject({ result: 'installed' });
    expect(await app.openFile(bytes)).toMatchObject({ result: 'newer-installed' });
    const again = await computer.start();
    for (const name of ['fish', 'crab', 'shark']) expect((await again.library.fileBytes(again.library.resource(name)!.image!))!.bytes).toEqual(bytesOf(await picture(name)));
    expect(app.workshop.getState().activities).toEqual([]);
  });

  it('can be the collection that ships inside the app', async () => {
    const teacher = await world.computer().start();
    const { bytes, fileName } = await teacher.workshop.exportPack('zero1-core');
    expect(fileName).toMatch(/\.zero1pack$/);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = await world.computer({ starter: null }).start();
    expect(app.library.activities()).toEqual([]);
    expect(await app.openFile(bytes)).toMatchObject({ result: 'installed' });
    expect(app.library.activities().map(({ id }) => id)).toEqual(['barn', 'farm', 'pond']);
  });

  it('is refused when somebody else has made or changed it', async () => {
    const { own, bytes } = await seaWorld();
    const stranger = await createTestServer();
    const computer = own.computer({ trustedKeys: stranger.trustedKeys });
    const app = await computer.start();
    await expect(app.openFile(bytes)).rejects.toMatchObject({ name: 'ContentError', code: 'untrusted' });
    expect(app.library.resource('fish')).toBeUndefined();
    expect(await storedPictures(computer.storage)).toEqual([]);
  });

  it('cannot be made of a pack that is not there', async () => {
    const app = await world.computer().start();
    await expect(app.workshop.exportPack('nothing')).rejects.toMatchObject({ name: 'ContentError' });
  });
});

describe('a full device', () => {
  it('adds nothing at all, and takes no room for it', async () => {
    const own = await createWorld();
    const teacher = await own.computer().start();
    const mine = await teacher.workshop.save(made(teacher, 'mine'));
    const { bytes } = await teacher.workshop.exportActivities([mine]);
    const computer = own.computer({ starter: null });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = await computer.start();
    for (const room of [0, 3]) {
      let left = room;
      computer.gate = (call, args) => {
        if (call !== 'blobs.put' || left-- <= 0) noRoom(call, args);
      };
      await expect(app.openFile(bytes)).rejects.toMatchObject({ name: 'StorageFullError' });
      expect(await storedPictures(computer.storage)).toEqual([]);
      expect(app.workshop.getState()).toEqual({ activities: [], lessons: [], stories: [] });
    }
    computer.gate = null;
    expect((await open(app, bytes)).activities).toHaveLength(1);
    expect(await storedPictures(computer.storage)).toEqual([...ANIMALS].sort());
  });
});
