// What children have done: plays with their stars, rewards, missions and games to go on with.
import {
  earnsCertificate,
  newId,
  newRewards,
  nowIso,
  rewardProgress,
  scoreSession,
  type Attempt,
  type Lang,
  type Library,
  type PlayResult,
  type Profile,
  type Reward,
  type SavedSession,
  type SessionSnapshot,
  type WriteOp,
  type ZeroStorage,
} from '@zero1/core';
import { z } from 'zod';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { missionsKey, storiesKey, type ProfilesStore } from './profiles.ts';

export interface ProgressState {
  /** Everything the active child has played, oldest first. */
  attempts: Attempt[];
  /** Activities the child can continue. */
  sessions: SavedSession[];
  missionsDone: string[];
}

export interface PlayOutcome {
  attempt: Attempt;
  /** Earned just now, for the celebration. */
  rewards: Reward[];
  /** The world whose certificate was won just now. */
  certificate: string | null;
}

export interface ProgressStore extends StoreApi<ProgressState> {
  /** Reads the history of the active profile. Runs by itself when the profile changes. */
  reload(): Promise<void>;
  session(activityId: string): SavedSession | undefined;
  /** Called after every round, so a closed app loses at most one round. */
  saveSession(session: SessionSnapshot): Promise<void>;
  dropSession(activityId: string): Promise<void>;
  /**
   * Stores a play and gives what it has earned. Asked for the same play again, it finds
   * the stored one and gives nothing more. Null when there is nobody to store it for.
   * Games that do not exist in `lang` are not needed for the certificate of a world.
   */
  finish(result: PlayResult, lang?: Lang): Promise<PlayOutcome | null>;
  /** `giftId` is the present that the ending of the story gives. */
  finishMission(missionId: string, giftId?: string | null): Promise<Reward[]>;
  /** The scene where the child stopped, to go on from there. */
  storyScene(missionId: string): Promise<string | null>;
  /** Null forgets it, at the end of the story. */
  saveStoryScene(missionId: string, sceneId: string | null): Promise<void>;
  /** A discovery in a world. Returns new rewards; an empty list when it was found before. */
  findSurprise(surpriseId: string): Promise<Reward[]>;
  /** Everything of one child, for the grown-up's report. */
  attemptsOf(profileId: string): Promise<Attempt[]>;
  /** Deletes plays, stars and half-finished games. Rewards and certificates that were won stay. */
  clearHistory(profileId: string): Promise<void>;
  /**
   * Deletes history older than the chosen number of days. The best play of each
   * activity stays, without its mistakes, because the child's stars are counted from it.
   * Returns how many entries were deleted or shortened.
   */
  forgetOlderThan(days: number): Promise<number>;
}

const NOTHING: ProgressState = { attempts: [], sessions: [], missionsDone: [] };
const zMissions = z.array(z.string()).catch([]);
const zStories = z.record(z.string(), z.string()).catch({});

const byDate = (a: Attempt, b: Attempt) => a.finishedAt.localeCompare(b.finishedAt) || a.startedAt.localeCompare(b.startedAt);
/** Every play has its own start, and one that goes on after a restart keeps it. */
const isSamePlay = (attempt: Attempt, activityId: string, startedAt: string) => attempt.activityId === activityId && attempt.startedAt === startedAt;

export function createProgress(storage: ZeroStorage, profiles: ProfilesStore, library: Library): ProgressStore {
  const store = createStore<ProgressState>(() => NOTHING);
  const sessionId = (profileId: string, activityId: string) => `${profileId}:${activityId}`;
  const attemptsOf = async (profileId: string) => (await storage.docs('attempts').findBy('profileId', profileId)).sort(byDate);
  const isActive = (profileId: string) => profiles.getState().activeId === profileId;
  const missionsOf = async (profileId: string) => {
    const saved = await storage.kv.get(missionsKey(profileId));
    // The list is never deleted while its child is there. So it cannot be read at the moment, and the one in memory counts.
    return saved === undefined && isActive(profileId) ? store.getState().missionsDone : zMissions.parse(saved);
  };
  const storiesOf = async (profileId: string) => zStories.parse(await storage.kv.get(storiesKey(profileId)));

  const read = async (profileId: string | null): Promise<ProgressState> => {
    if (!profileId) return NOTHING;
    const [attempts, sessions, missionsDone] = await Promise.all([
      attemptsOf(profileId),
      storage.docs('sessions').findBy('profileId', profileId),
      missionsOf(profileId),
    ]);
    return { attempts, sessions, missionsDone };
  };

  /**
   * Runs in turn for whoever is playing at the moment of the call, even if somebody else
   * is chosen before it is its turn. Everything a child has done is changed this way.
   */
  const forPlayer = async <T>(otherwise: T, work: (profile: Profile, done: ProgressState) => Promise<T>): Promise<T> => {
    const id = profiles.getState().activeId;
    if (!id) return otherwise;
    return profiles.inTurn(async () => {
      const profile = profiles.getState().profiles.find((entry) => entry.id === id);
      return profile ? work(profile, isActive(id) ? store.getState() : await read(id)) : otherwise;
    });
  };
  /** Shows changes, unless another child has been chosen in the meantime. */
  const show = (profileId: string, changes: Partial<ProgressState>) => {
    if (isActive(profileId)) store.setState(changes);
  };

  /** The profile with the rewards it has just earned or been given, and those that are celebrated now. */
  const reward = (profile: Profile, attempts: Attempt[], missionsDone: string[], giftId?: string | null): { profile: Profile; rewards: Reward[] } => {
    const now = nowIso();
    const facts = { profile, attempts, catalog: library.catalog, activities: library.activities(), missionsDone, gifts: giftId ? [giftId] : [], now };
    const rewards = newRewards(facts);
    if (rewards.length === 0) return { profile, rewards };
    const entries = rewards.map((one) => ({ id: one.id, earnedAt: now, seen: false, ...(rewardProgress(one, facts).earned ? {} : { gift: true as const }) }));
    // The presents that welcome everybody belong to no game. They wait in the child's room.
    const celebrated = rewards.filter(({ id, rule }) => rule.kind !== 'welcome' || id === giftId);
    return { profile: { ...profile, rewards: [...profile.rewards, ...entries] }, rewards: celebrated };
  };

  const api: Omit<ProgressStore, keyof StoreApi<ProgressState>> = {
    reload: () => profiles.inTurn(async () => store.setState(await read(profiles.getState().activeId))),
    session: (activityId) => store.getState().sessions.find((session) => session.activityId === activityId),
    saveSession: (input) =>
      forPlayer(undefined, async (profile, { attempts, sessions }) => {
        // The last round can still be on its way here when its game is already finished.
        if (attempts.some((attempt) => isSamePlay(attempt, input.activityId, input.startedAt))) return;
        const session: SavedSession = { ...input, id: sessionId(profile.id, input.activityId), profileId: profile.id, updatedAt: nowIso() };
        show(profile.id, { sessions: [...sessions.filter(({ id }) => id !== session.id), session] });
        await profiles.write([{ store: 'sessions', put: session }]);
      }),
    dropSession: (activityId) =>
      forPlayer(undefined, async (profile, { sessions }) => {
        const dropped = sessions.find((session) => session.activityId === activityId);
        if (!dropped) return;
        show(profile.id, { sessions: sessions.filter((session) => session !== dropped) });
        await profiles.write([{ store: 'sessions', delete: dropped.id }]);
      }),
    finish: (result, lang) =>
      forPlayer<PlayOutcome | null>(null, async (profile, { attempts, sessions, missionsDone }) => {
        const { activity } = result;
        const known = attempts.find((attempt) => isSamePlay(attempt, activity.id, result.startedAt));
        if (known) return { attempt: known, rewards: [], certificate: null };
        const { accuracy, stars } = scoreSession(result, activity.rules);
        const now = nowIso();
        const attempt: Attempt = {
          id: newId('play'),
          profileId: profile.id,
          activityId: activity.id,
          activityVersion: activity.version,
          engineId: activity.engine.id,
          worldId: activity.worldId,
          skills: activity.skills,
          difficulty: result.difficulty,
          startedAt: result.startedAt,
          finishedAt: now,
          durationMs: result.durationMs,
          completed: result.completed,
          rounds: result.rounds,
          firstTry: result.firstTry,
          questions: result.questions,
          mistakes: result.mistakes,
          hints: result.hints,
          accuracy,
          stars,
          missed: [...new Set(result.missed)],
        };
        const played = [...attempts, attempt];
        const { worldId } = activity;
        const games = library.activities().filter((game) => game.worldId === worldId && game.status === 'published' && (!lang || game.languages.includes(lang)));
        const certificate = worldId && earnsCertificate(worldId, games, played, profile) ? worldId : null;
        const certificates = certificate ? [...profile.certificates, { worldId: certificate, earnedAt: now }] : profile.certificates;
        const { profile: next, rewards } = reward({ ...profile, certificates, lastPlayedAt: now }, played, missionsDone, result.completed ? activity.rewardId : null);
        const session = sessionId(profile.id, activity.id);
        // One transaction: a reward without the play that earned it, or the other way
        // round, can never happen.
        await profiles.write([
          { store: 'attempts', put: attempt },
          { store: 'profiles', put: next },
          { store: 'sessions', delete: session },
        ]);
        const isOpen = sessions.some(({ id }) => id === session);
        show(profile.id, { attempts: played, ...(isOpen ? { sessions: sessions.filter(({ id }) => id !== session) } : {}) });
        profiles.accept(next);
        return { attempt, rewards, certificate };
      }),
    finishMission: (missionId, giftId) =>
      forPlayer<Reward[]>([], async (profile, { attempts, missionsDone }) => {
        const done = missionsDone.includes(missionId) ? missionsDone : [...missionsDone, missionId];
        const { profile: next, rewards } = reward(profile, attempts, done, giftId);
        if (done === missionsDone && rewards.length === 0) return rewards;
        await profiles.write([
          { kv: missionsKey(profile.id), value: done },
          { store: 'profiles', put: next },
        ]);
        show(profile.id, { missionsDone: done });
        profiles.accept(next);
        return rewards;
      }),
    storyScene: (missionId) => forPlayer<string | null>(null, async ({ id }) => (await storiesOf(id))[missionId] ?? null),
    saveStoryScene: (missionId, sceneId) =>
      forPlayer(undefined, async ({ id }) => {
        const { [missionId]: _, ...others } = await storiesOf(id);
        await profiles.write([{ kv: storiesKey(id), value: sceneId ? { ...others, [missionId]: sceneId } : others }]);
      }),
    findSurprise: (surpriseId) =>
      forPlayer<Reward[]>([], async (profile, { attempts, missionsDone }) => {
        if (profile.surprises.includes(surpriseId)) return [];
        const { profile: next, rewards } = reward({ ...profile, surprises: [...profile.surprises, surpriseId] }, attempts, missionsDone);
        await profiles.write([{ store: 'profiles', put: next }]);
        profiles.accept(next);
        return rewards;
      }),
    attemptsOf,
    clearHistory: (profileId) =>
      profiles.inTurn(async () => {
        const { attempts, sessions } = await read(profileId);
        if (attempts.length + sessions.length === 0) return;
        await profiles.write([
          ...attempts.map(({ id }): WriteOp => ({ store: 'attempts', delete: id })),
          ...sessions.map(({ id }): WriteOp => ({ store: 'sessions', delete: id })),
        ]);
        show(profileId, { attempts: [], sessions: [] });
      }),
    forgetOlderThan: (days) =>
      profiles.inTurn(async () => {
        const limit = new Date(Date.now() - days * 86_400_000).toISOString();
        const [attempts, sessions] = await Promise.all([storage.docs('attempts').getAll(), storage.docs('sessions').getAll()]);
        const best = new Map<string, Attempt>();
        for (const attempt of attempts.sort(byDate)) {
          const key = `${attempt.profileId} ${attempt.activityId}`;
          if (attempt.stars > 0 && attempt.stars >= (best.get(key)?.stars ?? 0)) best.set(key, attempt);
        }
        const kept = new Set(best.values());
        const ops = [
          ...attempts
            .filter(({ finishedAt }) => finishedAt < limit)
            .flatMap((attempt): WriteOp[] => {
              if (!kept.has(attempt)) return [{ store: 'attempts', delete: attempt.id }];
              return attempt.missed.length > 0 ? [{ store: 'attempts', put: { ...attempt, missed: [] } }] : [];
            }),
          ...sessions.filter(({ updatedAt }) => updatedAt < limit).map(({ id }): WriteOp => ({ store: 'sessions', delete: id })),
        ];
        if (ops.length === 0) return 0;
        await profiles.write(ops);
        store.setState(await read(profiles.getState().activeId));
        return ops.length;
      }),
  };

  profiles.beforeSwitch(async (id) => {
    // Playing without a history is better than not playing. Whoever plays already keeps the one in memory.
    const known = id && isActive(id) ? store.getState() : NOTHING;
    const next = await read(id).catch((error: unknown) => {
      console.error('The history of a child could not be read.', error);
      return known;
    });
    return () => store.setState(next);
  });
  return Object.assign(store, api);
}
