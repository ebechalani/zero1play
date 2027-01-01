// Who is heard when. The word comes by itself, again after a miss or a hint, and whenever the toy
// is touched. There is one voice at a time: the friend beside the stage always finishes first.
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import type { Resource } from '@zero1/core';
import { useAudio, useCanSpeak } from '@zero1/audio';
import { heard, useLater, type StageApi, type StageEnv } from '@zero1/engine-sdk';

/** Milliseconds until the word comes: when a round begins, and after a picture shook its head. */
const BEGINNING = 500;
const AFTER_MISS = 800;
/** The toy moves for so long when it has only written the word. */
const SIGN = 900;
/** This device can speak, and still nothing was heard: maybe it is the preview of the studio, which is silent until somebody touches it. */
const DOUBT = 2500;

interface ListeningOptions {
  target: Resource | undefined;
  prompt: 'name' | 'sound';
  env: Pick<StageEnv, 'lang' | 'speed' | 'held'>;
  api: Pick<StageApi, 'say' | 'sayResource' | 'playSound'>;
  /** The question is still open, and nobody pressed pause. */
  isAsking: boolean;
}

export interface Listening {
  /** Something can be heard right now, or was just written. */
  isHeard: boolean;
  /** Nothing could be heard: no voice for this language, or the sound is switched off. */
  isSilent: boolean;
  /** Asks at once. */
  ask(): void;
  /** Asks again when the picture has stopped shaking its head. */
  askAgain(): void;
  /** Says the name of the answer. Resolves when it was heard and there was time to look. */
  tell(): Promise<void>;
  /** Whatever was about to be heard is given up, for example because a menu talks now. */
  hush(): void;
}

export function useListening({ target, prompt, env: { lang, speed, held }, api, isAsking }: ListeningOptions): Listening {
  const audio = useAudio();
  const { wait } = useLater(held);
  const [isHeard, setHeard] = useState(false);
  /** Something should have been heard, and was not. */
  const [isLost, setLost] = useState(false);
  const [wish, setWish] = useState({ in: BEGINNING, doubt: DOUBT });
  const newest = useRef(0);
  const hush = useCallback(() => {
    newest.current++;
    setHeard(false);
  }, []);
  useEffect(() => hush, [hush]);
  // Voices may arrive late. Then everything here is looked at once more.
  useCanSpeak(lang);

  const sayName = async () => {
    // The voice may need a while to begin.
    const stopWatching = audio.onSpeaking(setHeard);
    const by = await api.sayResource(target!);
    stopWatching();
    return by !== 'none';
  };
  const playSound = async () => {
    if (prompt === 'name' || target!.sounds.length === 0) return false;
    setHeard(true);
    return api.playSound(target!);
  };

  /** Nobody has to wait for the word when it is clear that nothing will be heard. */
  const isHopeless = () => {
    const { muted, voice } = audio.settings;
    return muted || voice === 0 || !(audio.canSpeak(lang) || target?.audio[lang] || (prompt === 'sound' && target?.sounds.length));
  };
  /** Tries one after the other until something was heard. Whatever is asked for later takes its place. */
  const make = async (ways: (() => Promise<boolean>)[], doubt: number) => {
    const mine = ++newest.current;
    const isNewest = () => mine === newest.current;
    for (const way of ways) {
      // Saying nothing means waiting: for the end of whatever is being said, and for voices that load late.
      await api.say('');
      if (!isNewest()) return;
      if (isHopeless()) break;
      const wasHeard = await way();
      if (!isNewest()) return;
      setHeard(false);
      if (wasHeard) return setLost(false);
    }
    if (!isHopeless()) await wait(doubt / speed);
    if (!isNewest()) return;
    // The toy writes the word, and comes alive for a moment all the same: it has understood.
    setLost(true);
    setHeard(true);
    await wait(SIGN / speed);
    if (isNewest()) setHeard(false);
  };

  // Also when the game goes on after a pause: maybe the sound was switched on or off.
  const begin = useEffectEvent(() => {
    // Twice, because the friend may have cut in. Things without a sound have a name at least.
    if (target) void make([playSound, playSound, sayName, sayName], wish.doubt);
  });
  // Every wish takes the place of the one before, also of a word that was about to come.
  useEffect(() => {
    if (!isAsking) return;
    const timer = setTimeout(begin, wish.in / speed);
    return () => {
      clearTimeout(timer);
      // The word may still wait for the end of the friend's sentence.
      hush();
    };
  }, [isAsking, wish, speed, hush]);

  return {
    isHeard,
    isSilent: isLost || isHopeless(),
    ask: () => setWish({ in: 0, doubt: 0 }),
    askAgain: () => setWish({ in: AFTER_MISS, doubt: DOUBT }),
    tell: () => heard(target && make([sayName, sayName], 0), speed),
    hush,
  };
}
