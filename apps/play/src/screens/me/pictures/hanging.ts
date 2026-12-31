// Paintings on the wall of the child's room. There each of them is a thing like a present, under the id of the picture.
import { useMemo } from 'react';
import { newId, type AlbumPicture, type LocalizedText, type Profile, type Reward } from '@zero1/core';
import { pictureFile, useApp, usePictures } from '@zero1/runtime';
import { freeSpot, MOST_THINGS, moveTo, type Placed } from '../room/placing.ts';
import { hangAsPainting, thingOf } from '../room/things.ts';
import { useRewards, type RewardState } from '../room/useRewards.ts';
import { useNameOf } from './album.ts';

const presents = new WeakMap<AlbumPicture, { name: LocalizedText; reward: Reward }>();
const paintings = new WeakMap<Reward, AlbumPicture>();
/** The painting behind a thing of the room, if it is one. */
export const paintingOf = (reward: Reward) => paintings.get(reward);

/** A painting as something for the room. The same one each time, so that nothing is drawn anew. */
function asPresent(picture: AlbumPicture, name: LocalizedText): Reward {
  const known = presents.get(picture);
  if (known?.name === name) return known.reward;
  const reward: Reward = { id: picture.id, type: 'decoration', name, description: name, rule: { kind: 'welcome' }, image: pictureFile(picture), order: 0, enabled: true };
  hangAsPainting(reward, picture);
  presents.set(picture, { name, reward });
  paintings.set(reward, picture);
  return reward;
}

/** Everything of the album, for the room: it shows those that hang there. */
export function usePaintings(): RewardState[] {
  const pictures = usePictures((state) => state.pictures);
  const nameOf = useNameOf();
  return useMemo(() => pictures.map((picture) => ({ reward: asPresent(picture, nameOf(picture)), earned: true, have: 1, need: 1 })), [pictures, nameOf]);
}

/** Hangs a painting where the wall is free, and takes it down again. */
export function useHanging({ id }: Profile) {
  const { profiles } = useApp();
  const rewards = useRewards();
  const album = usePaintings();
  return {
    async hang(picture: AlbumPicture): Promise<'done' | 'full'> {
      const present = album.find(({ reward }) => reward.id === picture.id)?.reward;
      const { items } = profiles.active()!.room;
      if (!present || items.length >= MOST_THINGS) return 'full';
      const known = new Map([...rewards, ...album].map(({ reward }) => [reward.id, reward]));
      const room = items.flatMap((item): Placed[] => {
        const thing = known.has(item.rewardId) ? thingOf(known.get(item.rewardId)!) : null;
        return thing ? [{ item, thing }] : [];
      });
      const fresh = { id: newId('item', 8), rewardId: picture.id, x: 0.5, y: 0.3, scale: 1, flip: false };
      const { id: _, ...item } = moveTo(fresh, freeSpot(thingOf(present)!, room));
      await profiles.placeItem(id, item);
      return 'done';
    },
    async takeDown(picture: AlbumPicture): Promise<'done'> {
      await profiles.update(id, ({ room }) => ({ room: { ...room, items: room.items.filter(({ rewardId }) => rewardId !== picture.id) } }));
      return 'done';
    },
  };
}
