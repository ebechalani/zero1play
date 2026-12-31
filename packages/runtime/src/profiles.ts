import { newId, nowIso, zProfile, type Lang, type Profile, type RoomItem, type WriteOp, type ZeroStorage } from '@zero1/core';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { createTurns } from './turns.ts';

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
   * Plays without a name. There is one guest at most, who keeps everything until a grown-up
   * deletes it, so the next visit goes on with it. Never rejects because of a full device:
   * a new guest is then forgotten when the app closes.
   */
  playAsGuest(avatar: Profile['avatar']): Promise<Profile>;
  placeItem(id: string, item: Omit<RoomItem, 'id'>): Promise<void>;
  /** Replaces a profile in memory after another part of the app has saved it. */
  accept(profile: Profile): void;
  /** Runs work that changes something about a child, one piece after the other. Work inside must not call anything here that does the same. */
  inTurn<T>(work: () => Promise<T>): Promise<T>;
  /** Stores what such work has changed, all of it or nothing. */
  write(ops: WriteOp[]): Promise<void>;
  /**
   * Prepares something for a child before it becomes the active one. What `prepare`
   * resolves to is called at the moment of the change, so nobody ever sees a mixture.
   */
  beforeSwitch(prepare: (id: string | null) => Promise<() => void>): void;
}

/** `forget` deletes the files of somebody who is gone, unless somebody else needs them. */
export async function createProfiles(storage: ZeroStorage, forget: (hashes: string[]) => Promise<void>): Promise<ProfilesStore> {
  const read = async () => (await storage.docs('profiles').getAll()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  /** Children that a full device has no room for. They are gone when the app closes. */
  const unsaved = new Set<string>();
  /** Another window has changed something. A child who was deleted there does not go on playing here. */
  const reload = async () => {
    const stored = await read();
    const { profiles: before, activeId: playing } = store.getState();
    const all = [...stored, ...before.filter(({ id }) => unsaved.has(id))];
    await switchTo(all.some(({ id }) => id === playing) ? playing : null, { profiles: all }, true);
  };
  const { take: inTurn, write: writeAll } = await createTurns(storage, 'profiles', reload);
  const write = async (ops: WriteOp[]) => {
    await writeAll(ops);
    for (const op of ops) if ('put' in op && op.store === 'profiles') unsaved.delete(op.put.id);
  };

  const profiles = await read();
  const activeId = (await storage.kv.get<string>(ACTIVE_KEY)) ?? null;
  const store = createStore<ProfilesState>(() => ({
    profiles,
    activeId: profiles.some((profile) => profile.id === activeId) ? activeId : null,
  }));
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
  const switchTo = async (id: string | null, also: Partial<ProfilesState> = {}, isNews = id !== store.getState().activeId) => {
    const show = isNews ? await Promise.all(preparations.map((prepare) => prepare(id))) : [];
    store.setState({ activeId: id, ...also });
    for (const change of show) change();
  };
  /** Playing matters more than remembering who played last, so this never fails. */
  const remember = async (id: string | null, profile: Profile | null) => {
    try {
      await write([...(profile ? [{ store: 'profiles', put: profile } as const] : []), { kv: ACTIVE_KEY, value: id ?? undefined }]);
    } catch (error) {
      console.error('It could not be saved who is playing.', error);
    }
  };
  /** Everything that a child has left on this device. */
  const traces = async (id: string): Promise<{ ops: WriteOp[]; files: string[] }> => {
    const [attempts, sessions, pictures] = await Promise.all([
      storage.docs('attempts').findBy('profileId', id),
      storage.docs('sessions').findBy('profileId', id),
      storage.docs('pictures').findBy('profileId', id),
    ]);
    const ops: WriteOp[] = [
      { store: 'profiles', delete: id },
      ...attempts.map((attempt): WriteOp => ({ store: 'attempts', delete: attempt.id })),
      ...sessions.map((session): WriteOp => ({ store: 'sessions', delete: session.id })),
      ...pictures.map((picture): WriteOp => ({ store: 'pictures', delete: picture.id })),
      { kv: missionsKey(id), value: undefined },
      { kv: storiesKey(id), value: undefined },
    ];
    return { ops, files: pictures.map(({ hash }) => hash) };
  };

  const api: Omit<ProfilesStore, keyof StoreApi<ProfilesState>> = {
    active: () => store.getState().profiles.find((profile) => profile.id === store.getState().activeId) ?? null,
    accept,
    inTurn,
    write,
    beforeSwitch: (prepare) => void preparations.push(prepare),
    create: (input) =>
      inTurn(async () => {
        const profile = newProfile(input);
        await write([{ store: 'profiles', put: profile }]);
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
          await write([{ store: 'profiles', put: next }]);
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
        await remember(id, profile);
      }),
    async remove(id) {
      const files = await inTurn(async () => {
        const { activeId: active } = store.getState();
        const isActive = active === id;
        const left = await traces(id);
        await write([...left.ops, ...(isActive ? [{ kv: ACTIVE_KEY, value: undefined }] : [])]);
        await switchTo(isActive ? null : active, { profiles: store.getState().profiles.filter((profile) => profile.id !== id) });
        return left.files;
      });
      // The child is gone in any case. If this fails, the next clean-up gets the files.
      if (files.length > 0) await forget(files).catch((error: unknown) => console.error('The files of a child could not be deleted yet.', error));
    },
    playAsGuest: (avatar) =>
      inTurn(async () => {
        const { profiles: all } = store.getState();
        const known = all.find(({ guest }) => guest);
        const profile = known ? { ...known, lastPlayedAt: nowIso() } : newProfile({ name: '', avatar, guest: true });
        await switchTo(profile.id, { profiles: known ? all.map((one) => (one === known ? profile : one)) : [...all, profile] });
        if (!known) unsaved.add(profile.id);
        await remember(profile.id, profile);
        return profile;
      }),
    async placeItem(id, item) {
      await api.update(id, ({ room }) => ({ room: { ...room, items: [...room.items, { ...item, id: newId('item', 8) }] } }));
    },
  };
  return Object.assign(store, api);
}
