import { useEffect, useRef, useState } from 'react';
import { MUSIC_TRACKS } from '@zero1/audio';
import type { Profile } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { useSpeak } from '../../../app/sound.ts';
import { useLibraryContent } from '../../../parts/activities.ts';
import { perform } from './reactions.ts';
import type { Act } from './things.ts';
import type { Piece } from './useRoom.ts';

const SOUNDS = {
  glow: 'pick', stretch: 'bump', hop: 'drop', roll: 'whoosh', sway: 'flip', swing: 'flip', squash: 'bump', wobble: 'turn', launch: 'whoosh', wave: 'step',
} as const satisfies Record<Act, string>;

/** What happens when somebody touches a thing in the room: it moves, some shine or sound, and its name is spoken. */
export function useTouch(player: Profile) {
  const { audio } = useApp();
  const library = useLibraryContent();
  const { lang, spoken } = useLocale();
  const speak = useSpeak();
  const [lit, setLit] = useState<ReadonlySet<string>>(new Set());
  /** How often each thing was touched, so that hearts and bubbles fly up again. */
  const [touches, setTouches] = useState<Record<string, number>>({});
  const tune = useRef(0);
  const turn = useRef(0);
  useEffect(() => () => void turn.current++, []);

  const sayName = async ({ thing, reward }: Piece) => {
    const own = ++turn.current;
    // A parrot repeats what it hears most.
    if (reward.art === 'pet-parrot' && player.name) return void (await audio.say(`${player.name}! ${player.name}!`, lang, { toStrangers: spoken(reward.name) }));
    await speak(reward.name);
    const file = thing.sound && library.resource(thing.sound)?.sounds[0];
    const url = file && (await library.fileUrl(file).catch(() => null));
    // Only if nobody has touched anything else or left the room in the meantime.
    if (url && turn.current === own) await audio.playUrl(url);
  };
  const touch = (piece: Piece, element: Element) => {
    const { item, thing, reward } = piece;
    audio.sfx(SOUNDS[thing.act]);
    perform(element, thing.act);
    setTouches((counts) => ({ ...counts, [item.id]: (counts[item.id] ?? 0) + 1 }));
    if (thing.light) setLit((on) => (on.has(item.id) ? new Set([...on].filter((id) => id !== item.id)) : new Set([...on, item.id])));
    if (reward.art === 'deco-music-box') audio.music(MUSIC_TRACKS[++tune.current % MUSIC_TRACKS.length]);
    void sayName(piece);
  };
  /** All lamps go on in the evening and out in the morning. */
  const lightUp = (lamps: readonly Piece[]) => setLit(new Set(lamps.map(({ item }) => item.id)));
  return { lit, touches, touch, lightUp };
}
