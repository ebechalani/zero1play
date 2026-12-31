import { useEffect, useMemo, useRef, useState } from 'react';
import type { Profile, Reward, RoomItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { useToast } from '@zero1/ui';
import { tidy, type Placed } from './placing.ts';
import { createSaver } from './saver.ts';
import { K, S } from './strings.ts';
import { thingOf } from './things.ts';
import type { RewardState } from './useRewards.ts';

type Room = Profile['room'];
/** Something that stands in the room. */
export interface Piece extends Placed {
  reward: Reward;
}

const STEPS_BACK = 50;

export interface RoomControls {
  wallpaper: string;
  pieces: Piece[];
  /** How many things the profile keeps, also those whose present is missing in the library at the moment. */
  count: number;
  /** Steps with the same name in a row count as one for undo, such as a held arrow key. */
  change(items: RoomItem[], step?: string): void;
  paper(wallpaper: string): void;
  undo(): void;
  canUndo: boolean;
}

/** The room of a child. Every change is on the screen at once and saved behind it. */
export function useRoom(player: Profile, rewards: RewardState[]): RoomControls {
  const app = useApp();
  const { t } = useLocale();
  const toast = useToast();
  const [state, setState] = useState(() => ({ room: player.room, past: [] as Room[], step: '' }));
  const newest = useRef(state);
  /** What is on the screen is not saved yet. */
  const isAhead = useRef(false);
  const [save] = useState(() =>
    createSaver<Room>(
      async (room) => {
        await app.profiles.update(player.id, { room });
        if (newest.current.room === room) isAhead.current = false;
      },
      (error) => {
        console.error('The room could not be saved.', error);
        toast.error(t(K.notSaved), { message: t(S.notSavedText) });
      },
    ),
  );

  const byId = useMemo(() => new Map(rewards.map(({ reward }) => [reward.id, reward])), [rewards]);
  const { items, wallpaper } = state.room;
  const pieces = useMemo(() => {
    const known = piecesOf(items, byId);
    const inOrder = tidy(known);
    return inOrder.every((item, index) => item === known[index].item) ? known : piecesOf(inOrder, byId);
  }, [items, byId]);

  // Another window of the app can furnish the same room.
  useEffect(() => {
    if (isAhead.current || looksLike(player.room, newest.current.room)) return;
    newest.current = { room: player.room, past: [], step: '' };
    setState(newest.current);
  }, [player.room]);

  const show = (next: typeof state) => {
    newest.current = next;
    isAhead.current = true;
    setState(next);
    save(next.room);
  };
  const change = (part: Partial<Room>, step = '') => {
    const { room, past, step: before } = newest.current;
    show({ room: { ...room, ...part }, past: step && step === before ? past : [...past.slice(1 - STEPS_BACK), room], step });
  };
  return {
    wallpaper,
    pieces,
    count: items.length,
    change: (next, step) => {
      // What the library does not know today stays in the profile and comes back with it.
      const unknown = newest.current.room.items.filter(({ rewardId }) => !byId.has(rewardId));
      change({ items: [...unknown, ...next] }, step);
    },
    paper: (paper) => change({ wallpaper: paper }),
    undo: () => {
      const { past } = newest.current;
      const room = past.at(-1);
      if (room) show({ room, past: past.slice(0, -1), step: '' });
    },
    canUndo: state.past.length > 0,
  };
}

/** Every change of the profile makes a new room, mostly with the same things. */
const looksLike = (room: Room, other: Room) =>
  room.wallpaper === other.wallpaper &&
  room.items.length === other.items.length &&
  room.items.every((item, index) => (Object.keys(item) as (keyof RoomItem)[]).every((key) => item[key] === other.items[index][key]));

function piecesOf(items: readonly RoomItem[], byId: ReadonlyMap<string, Reward>): Piece[] {
  return items.flatMap((item) => {
    const reward = byId.get(item.rewardId);
    const thing = reward && thingOf(reward);
    return thing ? [{ item, thing, reward }] : [];
  });
}
