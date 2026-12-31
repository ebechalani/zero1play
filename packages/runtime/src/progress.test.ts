// @vitest-environment happy-dom
import { zCatalog, type Activity } from '@zero1/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { missionsKey, storiesKey } from './profiles.ts';
import { AVATAR, CATALOG, createWorld, farm as farmPack, game, halfway, noRoom, result } from './test-kit.ts';

const world = await createWorld();

/** An app in which Maya plays. */
async function maya() {
  const computer = world.computer();
  const app = await computer.start();
  const { id } = await app.profiles.create({ name: 'Maya', avatar: AVATAR });
  await app.profiles.select(id);
  const [farm, barn, pond] = ['farm', 'barn', 'pond'].map((name) => app.library.activity(name)!);
  return { computer, app, id, farm, barn, pond };
}
const ids = (list: { id: string }[]) => list.map(({ id }) => id);

describe('finishing a game', () => {
  it('stores the play with its stars, and gives what it has earned', async () => {
    const { computer, app, id, farm } = await maya();
    const outcome = await app.progress.finish(result(farm, { missed: ['cow', 'pig', 'cow'], mistakes: 1, firstTry: 5 }));
    expect(outcome!.attempt).toMatchObject({ profileId: id, activityId: 'farm', engineId: 'memory', completed: true, stars: 2, accuracy: 5 / 6, missed: ['cow', 'pig'] });
    expect(ids(outcome!.rewards)).toEqual(['first-game']);
    expect(app.progress.getState().attempts).toEqual([outcome!.attempt]);
    expect(app.profiles.active()!.rewards).toEqual([{ id: 'first-game', earnedAt: expect.any(String), seen: false }]);

    const again = await computer.start();
    expect(again.progress.getState().attempts).toEqual([outcome!.attempt]);
    expect(ids(again.profiles.active()!.rewards)).toEqual(['first-game']);
  });

  it('counts the same play once, however often it is reported', async () => {
    const { computer, app, farm, barn } = await maya();
    const play = result(farm);
    const [first, second] = await Promise.all([app.progress.finish(play), app.progress.finish(play)]);
    expect(ids(first!.rewards)).toEqual(['first-game']);
    expect(second).toEqual({ attempt: first!.attempt, rewards: [], certificate: null });
    const again = await computer.start();
    expect(await again.progress.finish(play)).toEqual({ attempt: first!.attempt, rewards: [], certificate: null });
    expect(await computer.storage.docs('attempts').getAll()).toHaveLength(1);
    // Another game that began at the very same moment is a play of its own.
    await again.progress.finish({ ...play, activity: barn });
    expect(again.progress.getState().attempts).toHaveLength(2);
  });

  it('gives every reward only once, and the next one when it is due', async () => {
    const { app, farm, barn, pond } = await maya();
    const earned = [];
    for (const game of [farm, farm, barn, pond, pond]) earned.push(ids((await app.progress.finish(result(game)))!.rewards));
    expect(earned).toEqual([['first-game'], [], [], ['three-games'], []]);
    expect(ids(app.profiles.active()!.rewards)).toEqual(['first-game', 'three-games']);
    expect(app.progress.getState().attempts).toHaveLength(5);
  });

  it('leaves the presents that welcome everybody to the room, unless a game brings one of them', async () => {
    const hello = (id: string) => ({ id, type: 'furniture' as const, name: { en: id }, description: {}, rule: { kind: 'welcome' as const } });
    const catalog = zCatalog.parse({ rewards: [hello('rug'), hello('lamp'), ...CATALOG.rewards] });
    const app = await (await createWorld([await farmPack(undefined, { catalog })])).computer().start();
    await app.profiles.select((await app.profiles.create({ name: 'Maya', avatar: AVATAR })).id);
    const { rewards } = (await app.progress.finish(result({ ...app.library.activity('farm')!, rewardId: 'lamp' })))!;
    expect(ids(rewards).sort()).toEqual(['first-game', 'lamp']);
    expect(app.profiles.active()!.rewards.map(({ id, seen }) => `${id} ${seen}`).sort()).toEqual(['first-game false', 'lamp false', 'rug false']);
  });

  it('gives the present that a teacher has put into the game, once, and only at its end', async () => {
    const { computer, app, farm, barn } = await maya();
    const own = { ...farm, rewardId: 'explorer' };
    expect(ids((await app.progress.finish(result(own, { completed: false })))!.rewards)).toEqual([]);
    expect(ids((await app.progress.finish(result(own)))!.rewards)).toEqual(['explorer', 'first-game']);
    expect(ids((await app.progress.finish(result(own)))!.rewards)).toEqual([]);
    // Its description says that two surprises were found. That is not how this child got it.
    const again = await computer.start();
    expect(again.profiles.active()!.rewards.map(({ id, gift }) => [id, gift])).toEqual([['explorer', true], ['first-game', undefined]]);
    // One that is due anyway is no gift, and one that does not exist is nothing.
    expect(ids((await again.progress.finish(result({ ...barn, rewardId: 'unknown' })))!.rewards)).toEqual([]);
  });

  it('gives the certificate of a world once, and nothing takes it away again', async () => {
    const inKingdom = (id: string, changes: Partial<Activity> = {}) => game(id, undefined, { worldId: 'kingdom', languages: ['en', 'fr'], ...changes });
    const kingdom = await createWorld([await farmPack(undefined, { activities: [inKingdom('count'), inKingdom('alphabet', { languages: ['ar'] }), inKingdom('sketch', { status: 'draft' }), game('farm')] })]);
    const computer = kingdom.computer();
    const app = await computer.start();
    const { id } = await app.profiles.create({ name: 'Maya', avatar: AVATAR });
    await app.profiles.select(id);
    const [count, farm] = ['count', 'farm'].map((name) => app.library.activity(name)!);
    expect((await app.progress.finish(result(farm), 'en'))!.certificate).toBeNull();
    // Somebody who plays in Arabic finds another game there, and one that is not published yet is nobody's.
    expect((await app.progress.finish(result(count), 'ar'))!.certificate).toBeNull();
    expect((await app.progress.finish(result(count), 'en'))!.certificate).toBe('kingdom');
    expect((await app.progress.finish(result(count), 'en'))!.certificate).toBeNull();
    const won = [{ worldId: 'kingdom', earnedAt: expect.any(String) }];
    expect(app.profiles.active()!.certificates).toEqual(won);

    await app.progress.clearHistory(id);
    const again = await computer.start();
    expect(again.progress.getState().attempts).toEqual([]);
    expect(again.profiles.active()!.certificates).toEqual(won);
  });

  it('gives nothing for a game that was left', async () => {
    const { app, farm } = await maya();
    const { attempt, rewards } = (await app.progress.finish(result(farm, { completed: false, rounds: 1 })))!;
    expect(attempt).toMatchObject({ completed: false, stars: 0 });
    expect(rewards).toEqual([]);
  });

  it('is nobody’s business when nobody plays', async () => {
    const app = await world.computer().start();
    const farm = app.library.activity('farm')!;
    expect(await app.progress.finish(result(farm))).toBeNull();
    expect(await app.progress.finishMission('rocket')).toEqual([]);
    expect(await app.progress.findSurprise('nest')).toEqual([]);
    expect(await app.progress.storyScene('rocket')).toBeNull();
    await app.progress.saveSession(halfway(farm));
    await app.progress.saveStoryScene('rocket', 'moon');
    await app.progress.dropSession('farm');
    expect(app.progress.getState()).toEqual({ attempts: [], sessions: [], missionsDone: [] });
  });
});

describe('a game that was not finished', () => {
  it('goes on after a restart where it stopped', async () => {
    const { computer, app, farm, barn } = await maya();
    const started = halfway(farm, { roundIndex: 1 });
    await app.progress.saveSession(started);
    await app.progress.saveSession({ ...started, roundIndex: 2, missed: ['cow'] });
    await app.progress.saveSession(halfway(barn));
    const again = await computer.start();
    expect(again.progress.getState().sessions).toHaveLength(2);
    expect(again.progress.session('farm')).toMatchObject({ roundIndex: 2, seed: 7, missed: ['cow'], startedAt: started.startedAt });
    expect(again.progress.session('pond')).toBeUndefined();
  });

  it('can be given up', async () => {
    const { computer, app, farm, barn } = await maya();
    await app.progress.saveSession(halfway(farm));
    await app.progress.saveSession(halfway(barn));
    await app.progress.dropSession('farm');
    const before = app.progress.getState();
    await app.progress.dropSession('farm');
    expect(app.progress.getState()).toBe(before);
    expect(app.progress.session('farm')).toBeUndefined();
    const again = await computer.start();
    expect(again.progress.getState().sessions.map(({ activityId }) => activityId)).toEqual(['barn']);
  });

  it('is over once it is finished, even when its last round arrives late', async () => {
    const { computer, app, farm } = await maya();
    const session = halfway(farm);
    await app.progress.saveSession(session);
    const finished = app.progress.finish(result(farm, { startedAt: session.startedAt }));
    const late = app.progress.saveSession({ ...session, roundIndex: 2 });
    await Promise.all([finished, late]);
    expect(app.progress.getState().sessions).toEqual([]);
    const again = await computer.start();
    expect(again.progress.getState().sessions).toEqual([]);
    // Playing it once more is something new.
    await again.progress.saveSession(halfway(farm));
    expect(again.progress.getState().sessions).toHaveLength(1);
  });
});

describe('stories and discoveries', () => {
  it('go on at the scene where the child stopped', async () => {
    const { computer, app } = await maya();
    await app.progress.saveStoryScene('rocket', 'moon');
    void app.progress.saveStoryScene('ocean', 'reef');
    void app.progress.saveStoryScene('rocket', 'mars');
    expect(await app.progress.storyScene('rocket')).toBe('mars');
    const again = await computer.start();
    expect(await again.progress.storyScene('rocket')).toBe('mars');
    expect(await again.progress.storyScene('ocean')).toBe('reef');
    await again.progress.saveStoryScene('rocket', null);
    expect(await again.progress.storyScene('rocket')).toBeNull();
    expect(await again.progress.storyScene('ocean')).toBe('reef');
  });

  it('are different for every child', async () => {
    const { app } = await maya();
    await app.progress.saveStoryScene('rocket', 'moon');
    const sami = await app.profiles.create({ name: 'Sami', avatar: AVATAR });
    const late = app.progress.storyScene('rocket');
    await app.profiles.select(sami.id);
    expect(await late).toBe('moon');
    expect(await app.progress.storyScene('rocket')).toBeNull();
  });

  it('reward a finished story once', async () => {
    const { computer, app } = await maya();
    const [first, second] = await Promise.all([app.progress.finishMission('rocket'), app.progress.finishMission('rocket')]);
    expect(ids(first)).toEqual(['hero']);
    expect(second).toEqual([]);
    expect(await app.progress.finishMission('ocean')).toEqual([]);
    const again = await computer.start();
    expect(again.progress.getState().missionsDone).toEqual(['rocket', 'ocean']);
    expect(await again.progress.finishMission('rocket')).toEqual([]);
    expect(ids(again.profiles.active()!.rewards)).toEqual(['hero']);
  });

  it('can give a present of their own at the end', async () => {
    const { app } = await maya();
    expect(ids(await app.progress.finishMission('ocean', 'explorer'))).toEqual(['explorer']);
    expect(await app.progress.finishMission('ocean', 'explorer')).toEqual([]);
    expect(ids(await app.progress.finishMission('rocket', 'hero'))).toEqual(['hero']);
    expect(app.profiles.active()!.rewards.map(({ id, gift }) => [id, gift])).toEqual([['explorer', true], ['hero', undefined]]);
  });

  it('count every surprise once, also when two are found at the same time', async () => {
    const { computer, app } = await maya();
    const found = await Promise.all([app.progress.findSurprise('nest'), app.progress.findSurprise('nest'), app.progress.findSurprise('egg')]);
    expect(found.map(ids)).toEqual([[], [], ['explorer']]);
    const { profiles } = await computer.start();
    expect(profiles.active()).toMatchObject({ surprises: ['nest', 'egg'], rewards: [{ id: 'explorer' }] });
  });

  it('start from the beginning when their positions are damaged', async () => {
    const { computer, id } = await maya();
    await computer.storage.kv.set(missionsKey(id), { rocket: true });
    await computer.storage.kv.set(storiesKey(id), ['moon']);
    const app = await computer.start();
    expect(app.progress.getState().missionsDone).toEqual([]);
    expect(await app.progress.storyScene('rocket')).toBeNull();
    await app.progress.saveStoryScene('rocket', 'moon');
    expect(await app.progress.storyScene('rocket')).toBe('moon');
    expect(ids(await app.progress.finishMission('rocket'))).toEqual(['hero']);
  });
});

describe('history', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-03-01T08:00:00Z') }));
  afterEach(() => void vi.useRealTimers());
  const DAY = 86_400_000;
  const inDays = (days: number) => vi.setSystemTime(Date.now() + days * DAY);

  it('forgets old plays, but never the stars', async () => {
    const { computer, app, farm, barn, pond } = await maya();
    const { progress } = app;
    const starsOf = (game: Activity) => Math.max(...progress.getState().attempts.filter(({ activityId }) => activityId === game.id).map(({ stars }) => stars));
    await progress.finish(result(farm, { firstTry: 1, mistakes: 9, missed: ['cow'] }));
    await progress.finish(result(farm, { missed: ['pig'] }));
    await progress.finish(result(barn, { completed: false, missed: ['hen'] }));
    await progress.saveSession(halfway(barn, { missed: ['hen'] }));
    inDays(60);
    await progress.finish(result(farm, { firstTry: 2, mistakes: 7, missed: ['duck'] }));
    await progress.finish(result(pond, { completed: false }));
    await progress.saveSession(halfway(pond));
    inDays(40);

    const rewards = app.profiles.active()!.rewards;
    // One bad play of the farm and one of the barn go, and so does a half-finished game. The best play loses its details.
    expect(await progress.forgetOlderThan(90)).toBe(4);
    const { attempts, sessions } = progress.getState();
    expect(attempts.map(({ activityId, stars, missed }) => [activityId, stars, missed])).toEqual([
      ['farm', 3, []],
      ['farm', 1, ['duck']],
      ['pond', 0, []],
    ]);
    expect(starsOf(farm)).toBe(3);
    expect(sessions.map(({ activityId }) => activityId)).toEqual(['pond']);
    expect(app.profiles.active()!.rewards).toBe(rewards);

    const before = progress.getState();
    expect(await progress.forgetOlderThan(90)).toBe(0);
    expect(progress.getState()).toBe(before);
    expect((await computer.start()).progress.getState()).toEqual(before);
  });

  it('is forgotten for every child after the days that a grown-up chose, whenever the app starts', async () => {
    const { computer, app, farm } = await maya();
    await app.progress.finish(result(farm, { completed: false }));
    const sami = await app.profiles.create({ name: 'Sami', avatar: AVATAR });
    await app.profiles.select(sami.id);
    await app.progress.finish(result(farm, { completed: false }));
    inDays(100);
    const second = await computer.start();
    await second.started();
    // Nobody has chosen anything yet.
    expect(await computer.storage.docs('attempts').getAll()).toHaveLength(2);
    second.settings.update({ keepHistoryDays: 90 });

    const third = await computer.start();
    await third.started();
    expect(await computer.storage.docs('attempts').getAll()).toEqual([]);
    expect(third.progress.getState().attempts).toEqual([]);
  });

  it('can be cleared for one child, who keeps the rewards', async () => {
    const { computer, app, id, farm, barn } = await maya();
    await app.progress.finish(result(farm));
    await app.progress.saveSession(halfway(barn));
    const sami = await app.profiles.create({ name: 'Sami', avatar: AVATAR });
    await app.profiles.select(sami.id);
    await app.progress.finish(result(barn));

    await app.progress.clearHistory(id);
    expect(app.progress.getState().attempts).toHaveLength(1);
    expect(await app.progress.attemptsOf(id)).toEqual([]);
    await app.profiles.select(id);
    expect(app.progress.getState()).toMatchObject({ attempts: [], sessions: [] });
    expect(ids(app.profiles.active()!.rewards)).toEqual(['first-game']);
    // The reward is there already, so playing again does not bring it once more.
    expect((await app.progress.finish(result(farm)))!.rewards).toEqual([]);
    await app.progress.clearHistory(id);
    expect(app.progress.getState().attempts).toEqual([]);
    expect(await (await computer.start()).progress.attemptsOf(sami.id)).toHaveLength(1);
  });

  it('is there for the report of a grown-up, oldest first', async () => {
    const { app, id, farm, barn } = await maya();
    await app.progress.finish(result(farm));
    inDays(1);
    await app.progress.finish(result(barn));
    await app.profiles.select(null);
    expect((await app.progress.attemptsOf(id)).map(({ activityId }) => activityId)).toEqual(['farm', 'barn']);
  });
});

describe('a full device', () => {
  it('never leaves a reward without its play, or half of anything else', async () => {
    const { computer, app, farm } = await maya();
    computer.gate = noRoom;
    const [profiles, progress] = [app.profiles.getState(), app.progress.getState()];
    const full = { name: 'StorageFullError' };
    const play = result(farm);
    await expect(app.progress.finish(play)).rejects.toMatchObject(full);
    await expect(app.progress.finishMission('rocket')).rejects.toMatchObject(full);
    await expect(app.progress.findSurprise('nest')).rejects.toMatchObject(full);
    await expect(app.progress.saveStoryScene('rocket', 'moon')).rejects.toMatchObject(full);
    expect(app.profiles.getState()).toBe(profiles);
    expect(app.progress.getState()).toBe(progress);
    expect(await app.progress.storyScene('rocket')).toBeNull();

    computer.gate = null;
    expect(ids((await app.progress.finish(play))!.rewards)).toEqual(['first-game']);
  });

  it('lets a child go on with a game for as long as the app is open', async () => {
    const { computer, app, farm } = await maya();
    computer.gate = noRoom;
    await expect(app.progress.saveSession(halfway(farm))).rejects.toMatchObject({ name: 'StorageFullError' });
    expect(app.progress.session('farm')).toMatchObject({ roundIndex: 1 });
  });
});

describe('damage', () => {
  it('in the history of a child does not keep them from playing', async () => {
    const { computer, app, id, farm } = await maya();
    const sami = await app.profiles.create({ name: 'Sami', avatar: AVATAR });
    await app.profiles.select(sami.id);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    computer.gate = (call, [, child]) => {
      if (call === 'attempts.findBy' && child === id) throw new Error('Unreadable');
    };
    await app.profiles.select(id);
    expect(app.profiles.active()!.name).toBe('Maya');
    expect(app.progress.getState()).toEqual({ attempts: [], sessions: [], missionsDone: [] });
    expect(errors).toHaveBeenCalled();
    expect(ids((await app.progress.finish(result(farm)))!.rewards)).toEqual(['first-game']);
  });
});
