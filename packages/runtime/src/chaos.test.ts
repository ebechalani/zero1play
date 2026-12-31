// @vitest-environment happy-dom
import { activityFiles, ContentError, createActivity, createRng, StorageFullError, storyFiles, type Activity, type FileRef, type Mission, type Profile, type Sequence } from '@zero1/core';
import { collectHashes } from '@zero1/core/content/files.ts';
import { pack, picture, picturesIn, resource } from '@zero1/core/content/test-kit.ts';
import { story, wav } from '@zero1/core/file/fixtures.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Zero1App } from './app.ts';
import { ANIMALS, AVATAR, createWorld, farm, halfway, result } from './test-kit.ts';

/* Nobody knows what people do next. So everything happens here in any order, on a
   computer that is sometimes full and sometimes switched off, and the promises have to hold. */

const DAYS = 60;
/** After a larger change of the runtime, run a few hundred: `CHAOS_WEEKS=300 npx vitest run packages/runtime/src/chaos.test.ts`. */
const WEEKS = Number(process.env.CHAOS_WEEKS ?? 12);

const HOUR = 3_600_000;
const FISH = ['fish', 'crab', 'shark'];
const isWrite = (call: string) => /^atomic$|\.(put|putMany|delete|deleteMany|clear|set)$/.test(call);
const byId = <T extends { id: string }>(list: readonly T[]) => [...list].sort((a, b) => (a.id < b.id ? -1 : 1));

/** What the app has told a child so far. It must never take any of it back. */
interface Promised {
  stars: Map<string, number>;
  rewards: string[];
}

describe('weeks in which everything happens at once', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-05-21T08:00:00Z') }));
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each(Array.from({ length: WEEKS }, (_, index) => index + 1))('week %i', async (seed) => {
    const rng = createRng(seed);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const world = await createWorld();
    const computer = world.computer({ installed: rng.next() < 0.5 });
    const { storage } = computer;
    // Every other week somebody has the app open in two windows.
    const second = seed % 2 === 0 ? world.computer() : null;
    if (second) {
      second.storage = storage;
      computer.isShared = second.isShared = true;
    }

    const publish = async () => {
      // A name with a slash is another picture for the same thing.
      const some = (names: string[]) => rng.sample(names, rng.int(1, names.length)).map((name) => (rng.next() < 0.3 ? `${name}/new` : name));
      const lion = resource('lion', { image: await picture(rng.pick(['lion', 'lion/new'])), rights: { owner: 'A photographer', license: 'For Zero1 only', embeddable: false } });
      const photos = { ...(await pack('photos', [])), resources: [lion], activities: [] };
      await world.server.publish([await farm(some(ANIMALS)), ...rng.sample([await pack('sea', some(FISH)), photos], rng.int(0, 2))]);
    };

    let isCalm = false;
    computer.gate = (call) => {
      if (isCalm || !isWrite(call)) return;
      const luck = rng.next();
      if (luck < 0.04) throw luck < 0.03 ? new StorageFullError() : new Error('The disk has a problem');
    };
    /** Do these errors belong to a bad day, or are they mistakes of ours? */
    const isExpected = (error: unknown) =>
      error instanceof StorageFullError || error instanceof ContentError || (error instanceof Error && /disk has a problem|does not exist any more/.test(error.message));

    if (second) second.gate = computer.gate;
    /** The window that somebody is using, and the one behind it. */
    let app!: Zero1App;
    let behind: Zero1App | undefined;
    /** Everything that can still be undone. */
    let undos: (() => Promise<void>)[] = [];
    const start = async () => {
      undos = [];
      app = await computer.start();
      behind = await second?.start();
      if (rng.next() < 0.8) void app.started();
    };
    const lookIn = () => Promise.all([app.profiles.inTurn(async () => {}), app.workshop.refresh()]);
    /** Sometimes the first deed comes before the window has looked for what was done in the other one. */
    const changeWindow = async () => {
      if (!behind) return;
      undos = [];
      [app, behind] = [behind, app];
      if (rng.next() < 0.5) await lookIn();
    };

    /** Files that somebody has written so far, to be opened again on this computer. */
    const files: Uint8Array[] = [];
    /** Pictures that a file could not bring, because their rights do not allow it. */
    const absent = new Set<string>();
    const promised = new Map<string, Promised>();
    const promisesTo = (id: string) => {
      const known: Promised = promised.get(id) ?? { stars: new Map(), rewards: [] };
      promised.set(id, known);
      return known;
    };

    /** Every save has a number of its own. The same one twice means that one save has overwritten another. */
    const numbers = new Set<string>();
    const count = ({ id, version }: Activity | Sequence | Mission) => {
      const number = `version ${version} of "${id}"`;
      if (numbers.has(number)) throw new Error(`Two saves became ${number}`);
      numbers.add(number);
    };
    /** What is gone, and what comes back, counts from another number. */
    const undoLater = (undo: () => Promise<void>) => {
      undos.push(undo);
      numbers.clear();
    };

    const isIn = <T>(list: readonly T[]): T | undefined => (list.length > 0 ? rng.pick(list) : undefined);
    const anActivity = () => isIn(app.workshop.getState().activities);
    const aLesson = () => isIn(app.workshop.getState().lessons);
    const aStory = () => isIn(app.workshop.getState().stories);
    const aChild = () => isIn(app.profiles.getState().profiles);
    const somePictures = () => rng.sample(app.library.resources(), rng.int(2, 6));
    const steps = (): Sequence['steps'] =>
      rng.sample([...app.workshop.getState().activities, ...app.library.activities()], rng.int(1, 4)).map(({ id }) => ({ activityId: id }));
    /** Something new on the stage every time, and any games. */
    const tale = (): Mission => {
      const { id, version } = aStory() ?? { id: rng.pick(['tale', 'saga']), version: 1 };
      const fresh = story(id, steps().map(({ activityId }) => activityId), { version });
      const [propId = null, backgroundId = null] = somePictures().map((one) => one.id);
      return { ...fresh, scenes: fresh.scenes.map((scene) => (scene.type === 'ending' ? { ...scene, propId, backgroundId } : scene)) };
    };
    const draft = (id: string, changes: Partial<Activity> = {}): Activity => ({
      ...createActivity({ engine: ENGINES.memory, resources: somePictures(), catalog: app.library.catalog, lang: 'en', title: id, now: new Date().toISOString(), id }),
      ...changes,
    });
    const keep = ({ id }: Profile, stars: [activityId: string, stars: number] | null, rewards: { id: string }[]) => {
      const known = promisesTo(id);
      if (stars) known.stars.set(stars[0], Math.max(known.stars.get(stars[0]) ?? 0, stars[1]));
      known.rewards.push(...rewards.map((reward) => reward.id));
    };

    const teacher: (() => Promise<unknown>)[] = [
      async () => {
        // The studio saves after every change, and once more when it is closed.
        const mine = draft(rng.pick(['a', 'b', 'c', 'd']));
        await Promise.all([mine, { ...mine, title: { en: 'Better' } }].map(async (state) => count(await app.workshop.save(state))));
      },
      async () => {
        // The studio stores a recording long before it saves the activity.
        const mine = anActivity();
        const voice = await app.workshop.storeFile(wav(rng.int(1, 9) / 100), 'audio/wav');
        await app.content.cleanUp();
        count(await app.workshop.save({ ...(mine ?? draft('a')), voice: { en: voice } }, rng.next() < 0.2 ? { label: 'Good' } : {}));
      },
      async () => app.workshop.duplicate(rng.pick([...app.workshop.getState().activities, ...app.library.activities()])),
      async () => undoLater(await app.workshop.remove(rng.sample(app.workshop.getState().activities, rng.int(1, 3)).map(({ id }) => id))),
      async () => {
        await isIn(undos)?.();
        numbers.clear();
      },
      async () => {
        const version = isIn(await app.workshop.revisions(anActivity()?.id ?? 'a'));
        if (version) count(await app.workshop.restore(version));
      },
      () => app.workshop.setVisible(anActivity()?.id ?? 'a', rng.next() < 0.5),
      async () => count(await app.workshop.saveLesson({ ...(rng.next() < 0.5 ? aLesson() : {}), title: { en: 'Our day' }, steps: steps() })),
      async () => undoLater(await app.workshop.removeLesson(aLesson()?.id ?? 'none')),
      async () => {
        const mine = tale();
        await Promise.all([mine, { ...mine, title: { en: 'Better' } }].map(async (state) => count(await app.workshop.saveStory(state))));
      },
      async () => {
        const mine = tale();
        const voice = await app.workshop.storeFile(wav(rng.int(1, 9) / 100), 'audio/wav');
        await app.content.cleanUp();
        count(await app.workshop.saveStory({ ...mine, scenes: mine.scenes.map((scene) => (scene.type === 'ending' ? { ...scene, voice: { en: voice } } : scene)) }));
      },
      async () => undoLater(await app.workshop.removeStory(aStory()?.id ?? 'none')),
      async () => {
        const chosen = aStory();
        if (chosen) files.push((await app.workshop.exportStory(chosen)).bytes);
      },
      async () => {
        const chosen = rng.sample(app.workshop.getState().activities, rng.int(1, 3));
        if (chosen.length > 0) files.push((await app.workshop.exportActivities(chosen, rng.next() < 0.5 ? aLesson() : undefined)).bytes);
      },
      async () => {
        const file = isIn(files);
        const opened = file && (await app.openFile(file));
        if (opened?.kind === 'activities') for (const hash of collectHashes(opened.missing)) absent.add(hash);
      },
    ];
    const children: (() => Promise<unknown>)[] = [
      () => app.profiles.create({ name: rng.pick(['Maya', 'Sami', 'Lina']), avatar: AVATAR }),
      async () => app.profiles.select(aChild()?.id ?? null),
      () => app.profiles.playAsGuest(AVATAR),
      async () => {
        const child = aChild();
        if (!child || rng.next() < 0.7) return;
        await app.profiles.remove(child.id);
        promised.delete(child.id);
      },
      async () => {
        const child = aChild();
        if (child) await app.profiles.placeItem(child.id, { rewardId: 'lamp', x: 0.5, y: 0.5, scale: 1, flip: false });
      },
      ...Array.from({ length: 4 }, () => async () => {
        const player = app.profiles.active();
        const played = isIn([...app.workshop.getState().activities, ...app.library.activities()]);
        if (!player || !played) return;
        const play = result(played, { mistakes: rng.int(0, 6), firstTry: rng.int(0, 6) });
        const session = halfway(played, { startedAt: play.startedAt });
        const saving = app.progress.saveSession(session).catch(() => {});
        // Somebody taps twice, and the last round is late.
        const outcomes = await Promise.allSettled([app.progress.finish(play), app.progress.finish(play), app.progress.saveSession(session)]);
        await saving;
        for (const outcome of outcomes.slice(0, 2)) {
          if (outcome.status === 'fulfilled' && outcome.value) keep(player, [played.id, outcome.value.attempt.stars], outcome.value.rewards);
          if (outcome.status === 'rejected' && !isExpected(outcome.reason)) throw outcome.reason;
        }
      }),
      async () => {
        const player = app.profiles.active();
        const rewards = await app.progress.findSurprise(rng.pick(['star', 'shell', 'key']));
        if (player) keep(player, null, rewards);
      },
      async () => {
        const player = app.profiles.active();
        const rewards = await app.progress.finishMission('rocket');
        if (player) keep(player, null, rewards);
      },
      () => app.progress.saveStoryScene('rocket', rng.pick(['launch', 'moon', null])),
      // Few different ones, so that children often paint the same.
      () => app.pictures.keep({ bytes: new TextEncoder().encode(`painting ${rng.int(1, 5)}`), mime: 'image/webp', width: 4, height: 3 }, 'farm'),
      async () => app.pictures.remove(isIn(app.pictures.getState().pictures)?.id ?? 'none'),
    ];
    const content: (() => Promise<unknown>)[] = [
      publish,
      () => app.checkContent(),
      () => app.content.check(),
      () => app.content.install([rng.pick(['zero1-core', 'sea', 'photos'])]),
      () => app.content.remove(rng.pick(['sea', 'photos'])),
      () => app.content.rollback(),
      () => app.content.cleanUp(),
    ];

    /** The promises, at a moment when nobody is doing anything. */
    const expectInOrder = async () => {
      await lookIn();
      const { activities, lessons, stories } = app.workshop.getState();
      const stored = await Promise.all([storage.docs('activities').getAll(), storage.docs('sequences').getAll(), storage.docs('revisions').getAll(), storage.docs('missions').getAll()]);
      expect(byId(activities)).toEqual(stored[0]);
      expect(byId(lessons)).toEqual(stored[1]);
      expect(byId(stories)).toEqual(stored[3]);
      const versions = stored[2];
      expect(versions.filter(({ activityId }) => !activities.some(({ id }) => id === activityId))).toEqual([]);
      for (const { id } of activities) expect(versions.filter(({ activityId }) => activityId === id).length).toBeLessThanOrEqual(20);
      const expectWhole = async ({ id, version }: Activity | Mission, files: FileRef[]) => {
        for (const file of files) {
          if (absent.has(file.hash) || (await app.library.fileBytes(file))) continue;
          throw new Error(`"${id}" (version ${version}) has lost ${picturesIn([file.hash])[0] ?? file.mime}`);
        }
      };
      for (const activity of [...activities, ...versions.map((version) => version.activity)]) await expectWhole(activity, activityFiles(activity));
      for (const one of stories) await expectWhole(one, storyFiles(one));

      const { profiles, activeId } = app.profiles.getState();
      const painted = await storage.docs('pictures').getAll();
      expect(painted.filter(({ profileId }) => !profiles.some(({ id }) => id === profileId))).toEqual([]);
      expect(byId([...app.pictures.getState().pictures])).toEqual(painted.filter(({ profileId }) => profileId === activeId));
      expect(await storage.blobs.missing(painted.map(({ hash }) => hash))).toEqual([]);
      if (activeId) expect(app.progress.getState().attempts).toEqual(await app.progress.attemptsOf(activeId));
      // On a full device the app forgets at the next start who the guest was, and who has played last. Nothing else.
      const childrenIn = (list: readonly Profile[]) => byId(list.filter(({ guest }) => !guest)).map((child) => ({ ...child, lastPlayedAt: '' }));
      expect(childrenIn(profiles)).toEqual(childrenIn(await storage.docs('profiles').getAll()));
      for (const { rewards } of profiles) expect(new Set(rewards.map(({ id }) => id)).size).toBe(rewards.length);
      for (const [id, { stars, rewards }] of promised) {
        const child = profiles.find((profile) => profile.id === id);
        if (!child) continue;
        expect(new Set(rewards).size).toBe(rewards.length);
        expect(child.rewards.map((reward) => reward.id)).toEqual(expect.arrayContaining(rewards));
        const attempts = await app.progress.attemptsOf(id);
        for (const [activityId, best] of stars) expect(Math.max(0, ...attempts.filter((one) => one.activityId === activityId).map((one) => one.stars))).toBeGreaterThanOrEqual(best);
      }
    };

    await publish();
    await start();
    for (let day = 0; day < DAYS; day++) {
      vi.setSystemTime(Date.now() + rng.int(1, 200) * HOUR * rng.pick([0.001, 0.01, 1]));
      if (rng.next() < 0.3) await changeWindow();
      const deeds = Array.from({ length: rng.int(1, 4) }, () => rng.pick(rng.pick([teacher, children, content]))());
      const problems: unknown[] = [];
      const done = Promise.all(deeds.map((deed) => deed.catch((error: unknown) => void (isExpected(error) || problems.push(error)))));
      if (rng.next() < 0.12) {
        // The power goes off in the middle of it.
        await Promise.race([done, new Promise((resolve) => setTimeout(resolve, rng.int(0, 5)))]);
        await start();
      } else {
        await done;
      }
      expect(problems, `day ${day}`).toEqual([]);
      await vi.waitFor(expectInOrder, { timeout: 2000, interval: 5 });
    }

    // In the end there is one window. Everything is there again after a start, and nothing else takes up room.
    isCalm = true;
    computer.isShared = false;
    if (second) second.gate = () => new Promise(() => {});
    app = await computer.start();
    await vi.waitFor(expectInOrder, { timeout: 2000, interval: 5 });
    await app.content.cancel();
    await app.workshop.mend();
    await app.content.cleanUp();
    await expectInOrder();
    const documents = await Promise.all((['activities', 'revisions', 'sequences', 'missions', 'packs', 'previousPacks', 'pictures'] as const).map((name) => storage.docs(name).getAll()));
    const needed = collectHashes(documents);
    expect((await storage.blobs.list()).filter(({ hash }) => !needed.has(hash))).toEqual([]);
  });
});
