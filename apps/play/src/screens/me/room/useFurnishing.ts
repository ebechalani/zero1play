import { useEffect, useState, type PointerEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { newId, type Reward, type RoomItem } from '@zero1/core';
import { useLocale, type Translatable } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { useSpeak } from '../../../app/sound.ts';
import { STEP } from './Handles.tsx';
import { paintingOf } from '../pictures/hanging.ts';
import { freeSpot, MOST_THINGS, moveTo, nudge, replace, settle, sizesOf, takeOut, toFront, type Point } from './placing.ts';
import { K } from './strings.ts';
import { thingOf, type Thing } from './things.ts';
import { placeIn } from './units.ts';
import { useHand } from './useHand.ts';
import type { RewardState } from './useRewards.ts';
import type { Piece, RoomControls } from './useRoom.ts';

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** An Arabic keyboard has other letters on the same keys. */
const isKey = ({ key, code }: KeyboardEvent, letter: string) => key.toLowerCase() === letter || (key > '\u007f' && code === `Key${letter.toUpperCase()}`);

const freshItem = (reward: Reward): RoomItem => ({ id: newId('item', 8), rewardId: reward.id, x: 0.5, y: 0.8, scale: 1, flip: false });

interface FurnishingOptions {
  isFurnishing: boolean;
  room: RoomControls;
  rewards: RewardState[];
  view: RefObject<HTMLElement | null>;
  scene: RefObject<HTMLElement | null>;
  drawer: RefObject<HTMLElement | null>;
  tapMode: boolean;
  /** Something came out of the drawer. */
  onUnwrap(rewardId: string): void;
}

/** Everything one can do to the things in the room: with a finger, the mouse, single taps or the keyboard. */
export function useFurnishing({ isFurnishing, room, rewards, view, scene, drawer, tapMode, onUnwrap }: FurnishingOptions) {
  const { audio } = useApp();
  const { t } = useLocale();
  const speak = useSpeak();
  const { pieces } = room;
  const [selected, setSelected] = useState<string | null>(null);
  /** A present that waits for a place, after a tap. */
  const [chosen, setChosen] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** Where something was let go. From there it drops to its place. */
  const [released] = useState(() => new Map<string, Point>());
  const picked = pieces.find(({ item }) => item.id === selected);
  // What happened is news for a moment only. A present that waits for a place goes on waiting.
  useEffect(() => {
    if (!note || chosen) return;
    const timer = setTimeout(() => setNote(null), 4000);
    return () => clearTimeout(timer);
  }, [note, chosen]);

  const tell = (text: Translatable, values?: Record<string, string>) => {
    setNote(t(text, values));
    void speak(text, values);
  };
  /** Moves the focus to a thing in the room, or to the drawer if there is none. */
  const focus = (id?: string) => {
    const thing = scene.current?.querySelector<HTMLElement>(`[data-thing="${id}"]`);
    (thing ?? drawer.current?.querySelector<HTMLElement>('[aria-selected="true"]'))?.focus({ preventScroll: true });
  };
  const select = (id: string | null) => {
    setChosen(null);
    setNote(null);
    setSelected(id);
  };
  const choose = (piece: Piece) => {
    if (piece.item.id === picked?.item.id) return select(null);
    audio.sfx('pick');
    select(piece.item.id);
    focus(piece.item.id);
  };

  const letDown = (item: RoomItem, thing: Thing, isNew: boolean) => {
    if (isNew && room.count >= MOST_THINGS) {
      audio.sfx('close');
      return tell(K.full);
    }
    const next = settle({ item, thing }, pieces);
    // The last one that was moved lies on top of the others.
    const others = replace(pieces, next).filter(({ id }) => id !== item.id);
    room.change([...others, next]);
    if (isNew) onUnwrap(item.rewardId);
    audio.sfx('drop');
    select(item.id);
  };
  /** The present goes to a free place in the part of the room that is on the screen. */
  const placeFreely = (reward: Reward) => {
    const thing = thingOf(reward);
    if (!thing) return;
    const { left, right } = view.current!.getBoundingClientRect();
    const [from, to] = [left, right].map((x) => placeIn(scene.current!, { x, y: 0 }).x);
    const item = moveTo(freshItem(reward), freeSpot(thing, pieces, { from, to }));
    letDown(item, thing, true);
    return item.id;
  };
  const putAway = ({ item, reward }: Piece) => {
    const at = pieces.findIndex((piece) => piece.item.id === item.id);
    const neighbour = pieces[at + 1] ?? pieces[at - 1];
    audio.sfx('close');
    room.change(takeOut(pieces, item.id));
    select(null);
    setNote(t(paintingOf(reward) ? K.inAlbum : K.isBack, { thing: t(reward.name) }));
    focus(neighbour?.item.id);
  };
  const resize = ({ item, thing }: Piece, factor: number) => {
    const { min, max } = sizesOf(thing);
    const scale = Math.min(max, Math.max(min, Math.round(item.scale * factor * 1000) / 1000));
    if (scale === item.scale) return;
    audio.sfx('pick', { rate: factor > 1 ? 1.15 : 0.85 });
    // It grows where it stands, and only gives way at the edges of the room.
    room.change(replace(pieces, nudge({ thing, item: { ...item, scale } }, pieces, 0, 0)));
  };
  const turnAround = ({ item, thing }: Piece) => {
    audio.sfx('turn');
    room.change(replace(pieces, nudge({ thing, item: { ...item, flip: !item.flip } }, pieces, 0, 0)));
  };
  const bringToFront = ({ item }: Piece) => {
    audio.sfx('pick');
    room.change(toFront(pieces, item.id));
  };
  const undo = () => {
    setNote(null);
    room.undo();
  };

  /* ---------- fingers and mice ---------- */

  /** A tap in the room, on a thing or on an empty place. */
  const tap = (piece: Piece | null, at: Point) => {
    const waiting = rewards.find(({ reward }) => reward.id === chosen)?.reward;
    const thing = waiting && thingOf(waiting);
    if (waiting && thing) return letDown(moveTo(freshItem(waiting), at), thing, true);
    // With taps instead of dragging, every second tap is a place, also on another thing.
    if (picked && (tapMode ? piece?.item.id !== picked.item.id : !piece)) return letDown(moveTo(picked.item, at), picked.thing, false);
    if (piece) choose(piece);
    else select(null);
  };
  /** A tap on a present in the drawer. The second one puts it where there is space. */
  const tapNew = (reward: Reward) => {
    if (chosen === reward.id) return void placeFreely(reward);
    audio.sfx('pick');
    select(null);
    setChosen(reward.id);
    tell(K.tapPlace, { thing: t(reward.name) });
  };
  const hand = useHand({
    view,
    scene,
    drawer,
    room: pieces,
    tapMode,
    onTake: ({ isNew, reward }) => {
      audio.sfx('pick');
      if (isNew) void speak(reward.name);
      select(null);
    },
    onTap: (held, at) => (held?.isNew ? tapNew(held.reward) : tap(held, at)),
    onDrop: ({ item, thing, isNew }, spot, corner) => {
      released.set(item.id, corner);
      letDown(moveTo(item, spot), thing, isNew);
    },
    onAway: (held) => (held.isNew ? audio.sfx('close') : putAway(held)),
  });
  /** A pointer went down in the room. */
  const take = (event: PointerEvent, piece: Piece | undefined) => hand.take(event, piece ? { ...piece, isNew: false } : null);
  /** A pointer went down on a present in the drawer. */
  const takeNew = (event: PointerEvent, reward: Reward) => {
    const thing = thingOf(reward);
    if (thing) hand.take(event, { item: freshItem(reward), thing, reward, isNew: true });
  };

  /* ---------- keys ---------- */

  /** Chosen in the drawer with a key. From now on the arrows move it. */
  const placeWithKeys = (reward: Reward) => {
    void speak(reward.name);
    focus(flushSync(() => placeFreely(reward)));
  };
  const press = (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && isKey(event, 'z')) {
      event.preventDefault();
      return undo();
    }
    // The first time it lets go of the thing, the second time it leads back to the drawer.
    if (event.key === 'Escape') {
      select(null);
      return focus(picked?.item.id);
    }
    const id = (event.target as Element).closest<HTMLElement>('[data-thing]')?.dataset.thing;
    const piece = pieces.find(({ item }) => item.id === id);
    if (!piece || event.ctrlKey || event.metaKey || event.altKey) return;
    const arrow = ARROWS[event.key];
    if (arrow) {
      const step = event.shiftKey ? 80 : 20;
      room.change(replace(pieces, nudge(piece, pieces, arrow[0] * step, arrow[1] * step)), `move ${piece.item.id}`);
      select(piece.item.id);
    } else if (event.key === '+' || event.key === '=') resize(piece, STEP);
    else if (event.key === '-') resize(piece, 1 / STEP);
    else if (isKey(event, 'f')) turnAround(piece);
    else if (event.key === 'Delete' || event.key === 'Backspace') putAway(piece);
    else return;
    event.preventDefault();
  };
  // On the window, because undo can take away the thing that has the focus.
  useEffect(() => {
    if (!isFurnishing) return;
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  });

  return {
    picked,
    chosen,
    released,
    held: hand.held,
    picture: hand.picture,
    landing: hand.landing,
    isOverDrawer: hand.isOverDrawer,
    hint: hand.isOverDrawer && hand.held && !hand.held.isNew ? t(paintingOf(hand.held.reward) ? K.toAlbum : K.putBack) : note,
    take,
    takeNew,
    placeWithKeys,
    choose,
    letGo: () => select(null),
    resize,
    turnAround,
    bringToFront,
    putAway,
    undo,
  };
}
