import { newId, nowIso, zProfile, type Lang, type Profile, type RoomItem, type WriteOp, type ZeroStorage } from '@zero1/core';
import { createQueue } from '@zero1/core/storage/queue.ts';
import { createStore, type StoreApi } from 'zustand/vanilla';

const ACTIVE_KEY = 'active-profile';
export const MAX_PROFILES = 40;

/** Where the finished missions of a child are kept. */
export const missionsKey = (profileId: string) => `missions-done:${profileId}`;
/** Where a child stopped in each story. */
export const storiesKey = (profileId: string) => `stories:${profileId}`;

export interface ProfilesState {
  profiles: Profile[];
  activeId: string | null;
}

export interface NewProfile {
  name: string;
  avatar: Profile['avatar'];
  companion?: string;
  age?: number | null;
  lang?: Lang | null;
  guest?: boolean;
}

export interface ProfilesStore extends StoreApi<ProfilesState> {
  active(): Profile | null;
  create(input: NewProfile): Promise<Profile>;
  /** Changes a profile. A function receives the newest state, so quick changes never overwrite each other. */
  update(id: string, change: Partial<Profile> | ((profile: Profile) => Partial<Profile>)): Promise<Profile>;
  /** Makes somebody the active child. That works on a full device as well, where only the next start does not know it. */
  select(id: string | null): Promise<void>;
  /** Deletes the profile and everything it did on this device. */
  remove(id: string): Promise<void>;
  /**
   * Starts a fresh visit without a name. What the previous guest did is deleted. Never
   * rejects because of a full device: the guest is then forgotten when the app closes.
   */
  playAsGuest(avatar: Profile['avatar']): Promise<Profile>;
  placeItem(id: string, item: Omit<RoomItem, 'id'>): Promise<void>;
  /** Replaces a profile in memory after another part of the app has saved it. */
  accept(profile: Profile): void;
  /** Runs work that changes something about a child, one piece after the other. Work inside must not call anything here that does the same. */
  inTurn<T>(work: () => Promise<T>): Promise<T>;
  /**
   * Prepares something for a child before it becomes the active one. What `prepare`
   * resolves to is called at the moment of the change, so nobody ever sees a mixture.
   */
  beforeSwitch(prepare: (id: string | null) => Promise<() => void>): void;
}

export async function createProfiles(storage: ZeroStorage): Promise<ProfilesStore> {
  const docs = storage.docs('profiles');
  const profiles = (await docs.getAll()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const activeId = (await storage.kv.get<string>(ACTIVE_KEY)) ?? null;
  const store = createStore<ProfilesState>(() => ({
    profiles,
    activeId: profiles.some((profile) => profile.id === activeId) ? activeId : null,
  }));
  const queue = createQueue();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => queue('profiles', work);
  const preparations: ((id: string | null) => Promise<() => void>)[] = [];

  const find = (id: string) => {
    const profile = store.getState().profiles.find((entry) => entry.id === id);
    if (!profile) throw new Error('This profile does not exist any more.');
    return profile;
  };
  const accept = (profile: Profile) =>
    store.setState((state) =>
      state.profiles.includes(profile) ? state : { profiles: state.profiles.map((entry) => (entry.id === profile.id ? profile : entry)) },
    );
  const newProfile = (input: NewProfile): Profile => {
    const now = nowIso();
    return zProfile.parse({ ...input, id: newId('child'), name: input.name.trim().slice(0, 24), createdAt: now, lastPlayedAt: now });
  };

  // The parts that follow run in turn already.
  const switchTo = async (id: string | null, also: Partial<ProfilesState> = {}) => {
    const show = id === store.getState().activeId ? [] : await Promise.all(preparations.map((prepare) => prepare(id)));
    store.setState({ activeId: id, ...also });
    for (const change of show) change();
  };
  /** Playing matters more than remembering who played last, so this never fails. */
  const remember = async (id: string | null, also: () => Promise<WriteOp[]> = async () => []) => {
    try {
      await storage.atomic([...(await also()), { kv: ACTIVE_KEY, value: id ?? undefined }]);
    } catch (error) {
      console.error('It could not be saved who is playing.', error);
    }
  };
  /** Everything that a child has left on this device. */
  const traces = async (id: string): Promise<WriteOp[]> => {
    const [attempts, sessions] = await Promise.all([
      storage.docs('attempts').findBy('profileId', id),
      storage.docs('sessions').findBy('profileId', id),
    ]);
    return [
      { store: 'profiles', delete: id },
      ...attempts.map((attempt): WriteOp => ({ store: 'attempts', delete: attempt.id })),
      ...sessions.map((session): WriteOp => ({ store: 'sessions', delete: session.id })),
      { kv: missionsKey(id), value: undefined },
      { kv: storiesKey(id), value: undefined },
    ];
  };

  const api: Omit<ProfilesStore, keyof StoreApi<ProfilesState>> = {
    active: () => store.getState().profiles.find((profile) => profile.id === store.getState().activeId) ?? null,
    accept,
    inTurn,
    beforeSwitch: (prepare) => void preparations.push(prepare),
    create: (input) =>
      inTurn(async () => {
        const profile = newProfile(input);
        await docs.put(profile);
        store.setState((state) => ({ profiles: [...state.profiles, profile] }));
        return profile;
      }),
    update: (id, change) =>
      inTurn(async () => {
        const before = find(id);
        const next = zProfile.parse({ ...before, ...(typeof change === 'function' ? change(before) : change), id });
        // Shown at once and saved behind it; a failed save puts the old state back.
        accept(next);
        try {
          await docs.put(next);
        } catch (error) {
          accept(before);
          throw error;
        }
        return next;
      }),
    select: (id) =>
      inTurn(async () => {
        const profile = id === null ? null : { ...find(id), lastPlayedAt: nowIso() };
        await switchTo(id);
        if (profile) accept(profile);
        await remember(id, async () => (profile ? [{ store: 'profiles', put: profile }] : []));
      }),
    remove: (id) =>
      inTurn(async () => {
        const { activeId: active } = store.getState();
        const isActive = active === id;
        await storage.atomic([...(await traces(id)), ...(isActive ? [{ kv: ACTIVE_KEY, value: undefined }] : [])]);
        await switchTo(isActive ? null : active, { profiles: store.getState().profiles.filter((profile) => profile.id !== id) });
      }),
    playAsGuest: (avatar) =>
      inTurn(async () => {
        const profile = newProfile({ name: '', avatar, guest: true });
        const { profiles: all } = store.getState();
        // In one step from guest to guest. A screen without a player would invite one more.
        await switchTo(profile.id, { profiles: [...all.filter(({ guest }) => !guest), profile] });
        await remember(profile.id, async () => {
          const previous = await Promise.all(all.filter(({ guest }) => guest).map(({ id }) => traces(id)));
          return [...previous.flat(), { store: 'profiles', put: profile }];
        });
        return profile;
      }),
    async placeItem(id, item) {
      await api.update(id, ({ room }) => ({ room: { ...room, items: [...room.items, { ...item, id: newId('item', 8) }] } }));
    },
  };
  return Object.assign(store, api);
}
