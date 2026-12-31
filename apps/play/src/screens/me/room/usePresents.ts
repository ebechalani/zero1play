import { useEffect, useState } from 'react';
import { nowIso, type Profile, type Reward } from '@zero1/core';
import { useApp } from '@zero1/runtime';
import { useLibraryContent } from '../../../parts/activities.ts';
import { ROOM_TYPES } from './things.ts';
import { useUnclaimed } from './useRewards.ts';

/** More than this many dialogs in a row are no party any more. The others wait in the drawer with a star. */
const MOST = 3;
const FOR_THE_ROOM: readonly string[] = [...ROOM_TYPES, 'wallpaper'];

/** What each child has not taken out of the drawer yet. Kept until the app closes. */
const untouched = new Map<string, ReadonlySet<string>>();

/** Hands over what a child has won since the last visit, once. */
export function usePresents(player: Profile) {
  const app = useApp();
  const library = useLibraryContent();
  const unclaimed = useUnclaimed();
  // Looked at once, when the child enters.
  const [news] = useState(() => {
    const unseen = player.rewards.filter(({ seen }) => !seen).map(({ id }) => id);
    return [...unclaimed, ...unseen.flatMap((id) => library.catalog.rewards.find((reward) => reward.id === id) ?? [])];
  });
  // What was unwrapped at the end of a game only lies in the drawer, with a star.
  const [party, setParty] = useState<Reward[]>(() => {
    const opened = new Set(player.rewards.filter((entry) => entry.opened).map(({ id }) => id));
    return news.filter(({ id }) => !opened.has(id)).slice(-MOST);
  });
  const [fresh, setFresh] = useState<ReadonlySet<string>>(
    () => new Set([...(untouched.get(player.id) ?? []), ...news.filter(({ type }) => FOR_THE_ROOM.includes(type)).map(({ id }) => id)]),
  );
  useEffect(() => void untouched.set(player.id, fresh), [player.id, fresh]);

  const finish = () => {
    setParty([]);
    const now = nowIso();
    app.profiles
      .update(player.id, ({ rewards }) => ({
        rewards: [
          ...rewards.map((entry) => (entry.seen ? entry : { ...entry, seen: true })),
          ...unclaimed.filter(({ id }) => !rewards.some((entry) => entry.id === id)).map(({ id }) => ({ id, earnedAt: now, seen: true })),
        ],
      }))
      // Then the same presents are celebrated once more next time, which nobody minds.
      .catch((error: unknown) => console.error('It could not be saved that the presents were seen.', error));
  };
  // With nothing to unwrap, everything has been seen as soon as the child is here.
  useEffect(() => {
    if (party.length === 0 && news.length > 0) finish();
  }, []);
  const takeOut = (id: string) => setFresh((before) => (before.has(id) ? new Set([...before].filter((other) => other !== id)) : before));
  return { party, finish, fresh, takeOut };
}
