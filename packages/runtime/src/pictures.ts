// The album: what each child has painted, to look at, save, print and hang up.
import { newId, nowIso, sha256, type AlbumPicture, type FileRef, type KeptPicture, type Profile, type WriteOp, type ZeroStorage } from '@zero1/core';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { HeldFiles } from './held-files.ts';
import type { ProfilesStore } from './profiles.ts';

/** So many pictures of a child stay. After that a new one takes the place of the oldest. */
export const MAX_PICTURES = 60;

export interface PicturesState {
  /** The pictures of the active child, newest first. */
  pictures: AlbumPicture[];
}

export interface PicturesStore extends StoreApi<PicturesState> {
  /**
   * Puts a picture into an album: that of `painterId`, or of the active child. A picture can still be
   * on its way out of a game when somebody else has begun to play, so a game says who has painted it.
   * Null when there is nobody to keep it for. On a full device it rejects with a StorageFullError,
   * and the album stays as it was.
   */
  keep(picture: KeptPicture, activityId: string, painterId?: string): Promise<AlbumPicture | null>;
  /** Throws a picture of the active child away, also from the wall of the room. */
  remove(id: string): Promise<void>;
}

/** The file of a picture, for everything that shows files. */
export const pictureFile = ({ hash, mime, bytes, width, height }: AlbumPicture): FileRef => ({ hash, mime, bytes, width, height });

/** Larger than that of every picture so far, also within the same millisecond and when the clock was set back. */
const nextOrder = (newest: AlbumPicture | undefined) => Math.max(Date.now(), (newest?.order ?? 0) + 1);
const newestFirst = (a: AlbumPicture, b: AlbumPicture) => b.order - a.order;

/** Is it on the wall of the room? A picture hangs there under its own id, in the place of a reward. */
export const isHung = ({ room }: Pick<Profile, 'room'>, { id }: AlbumPicture) => room.items.some(({ rewardId }) => rewardId === id);

/** Takes pictures off the wall of the room. */
function withoutPictures(profile: Profile, gone: AlbumPicture[]): Profile {
  if (!gone.some((picture) => isHung(profile, picture))) return profile;
  const items = profile.room.items.filter(({ rewardId }) => !gone.some(({ id }) => id === rewardId));
  return { ...profile, room: { ...profile.room, items } };
}

/** What has to go before one more fits in: the oldest, and those on the wall last of all. */
function outgrown(album: AlbumPicture[], profile: Profile): AlbumPicture[] {
  const oldestFirst = album.toReversed();
  const byWorth = [...oldestFirst.filter((picture) => !isHung(profile, picture)), ...oldestFirst.filter((picture) => isHung(profile, picture))];
  return byWorth.slice(0, Math.max(0, album.length + 1 - MAX_PICTURES));
}

export interface PicturesOptions {
  storage: ZeroStorage;
  profiles: ProfilesStore;
  held: HeldFiles;
  /** Deletes the files of pictures that are gone, unless somebody else needs them. */
  forget(hashes: string[]): Promise<void>;
}

export async function createPictures({ storage, profiles, held, forget }: PicturesOptions): Promise<PicturesStore> {
  const isActive = (profileId: string) => profiles.getState().activeId === profileId;
  const read = async (profileId: string | null) => (profileId ? (await storage.docs('pictures').findBy('profileId', profileId)).sort(newestFirst) : []);
  /** Without an album one can still play, so this never keeps anybody from it. */
  const readOr = (known: AlbumPicture[], id: string | null) =>
    read(id).catch((error: unknown) => {
      console.error('The album of a child could not be read.', error);
      return known;
    });
  const pictures = await readOr([], profiles.getState().activeId);
  const store = createStore<PicturesState>(() => ({ pictures }));
  const albumOf = (profileId: string) => (isActive(profileId) ? store.getState().pictures : read(profileId));
  /** If this fails, the next clean-up gets the files. */
  const tidy = (hashes: string[]) => forget(hashes).catch((error: unknown) => console.error('Files of the album could not be deleted yet.', error));

  const api: Omit<PicturesStore, keyof StoreApi<PicturesState>> = {
    async keep({ bytes, mime, width, height }, activityId, painterId) {
      // Decided now, because somebody else can be chosen before it is stored.
      const profileId = painterId ?? profiles.getState().activeId;
      if (!profileId) return null;
      const hash = await sha256(bytes);
      const release = held.hold([hash]);
      let gone: string[] = [];
      try {
        // First the file, then the picture that needs it. So no frame in the album is ever empty.
        await storage.blobs.put(hash, { bytes, mime });
        return await profiles.inTurn(async () => {
          const profile = profiles.getState().profiles.find(({ id }) => id === profileId);
          if (!profile) {
            gone = [hash];
            return null;
          }
          const before = await albumOf(profileId);
          // The very same picture once more is still one picture. It moves to the front, and stays on the wall of the room.
          const same = before.find((other) => other.hash === hash);
          const picture: AlbumPicture = { id: same?.id ?? newId('picture'), profileId, activityId, at: nowIso(), order: nextOrder(before[0]), hash, mime, bytes: bytes.length, width, height };
          const others = before.filter((other) => other.hash !== hash);
          const old = outgrown(others, profile);
          const owner = withoutPictures(profile, old);
          await profiles.write([
            { store: 'pictures', put: picture },
            ...old.map(({ id }): WriteOp => ({ store: 'pictures', delete: id })),
            // A guest may not be stored yet, and nobody would find the album of somebody unknown.
            { store: 'profiles', put: owner },
          ]);
          if (isActive(profileId)) store.setState({ pictures: [picture, ...others.filter((other) => !old.includes(other))] });
          profiles.accept(owner);
          gone = old.map((other) => other.hash);
          return picture;
        });
      } catch (error) {
        gone = [hash];
        throw error;
      } finally {
        release();
        if (gone.length > 0) await tidy(gone);
      }
    },
    async remove(id) {
      const gone = await profiles.inTurn(async () => {
        const { pictures: before } = store.getState();
        const picture = before.find((one) => one.id === id);
        const profile = profiles.active();
        if (!picture || !profile) return null;
        await profiles.write([{ store: 'pictures', delete: id }]);
        store.setState({ pictures: before.filter((one) => one !== picture) });
        const owner = withoutPictures(profile, [picture]);
        profiles.accept(owner);
        // Apart, because a full device can delete something but not write. The room leaves out what is not in the album.
        if (owner !== profile) await profiles.write([{ store: 'profiles', put: owner }]).catch(() => {});
        return picture;
      });
      if (gone) await tidy([gone.hash]);
    },
  };

  profiles.beforeSwitch(async (id) => {
    const next = await readOr(id && isActive(id) ? store.getState().pictures : [], id);
    return () => store.setState({ pictures: next });
  });
  return Object.assign(store, api);
}
