import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Lang } from '@zero1/core';
import { createAudioEngine } from './engine.ts';
import { createSilentEngine } from './silent.ts';
import type { AudioEngine } from './types.ts';

const AudioEngineContext = createContext<AudioEngine>(createSilentEngine());

/** Which of these a browser accepts as permission for sound differs, so all of them ask. */
const TOUCHES = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const;

/** Gives screens access to the sounds, and turns them on with the first touch. Makes its own engine when none is given. */
export function AudioProvider({ engine, children }: { engine?: AudioEngine; children: ReactNode }) {
  const [own] = useState(() => engine ?? createAudioEngine());
  const audio = engine ?? own;

  useEffect(() => {
    // Keeps listening: a phone call can take the sound away, and the next touch brings it back.
    const unlock = () => audio.unlock();
    for (const type of TOUCHES) window.addEventListener(type, unlock, { capture: true, passive: true });
    return () => {
      for (const type of TOUCHES) window.removeEventListener(type, unlock, { capture: true });
    };
  }, [audio]);

  return <AudioEngineContext value={audio}>{children}</AudioEngineContext>;
}

/** The audio engine. Silent outside an AudioProvider, so components can be tested without one. */
export function useAudio(): AudioEngine {
  return useContext(AudioEngineContext);
}

/** Can this device speak the language without a recording? Follows voices that load late. */
export function useCanSpeak(lang: Lang): boolean {
  const audio = useAudio();
  const subscribe = useCallback((changed: () => void) => audio.onVoicesChanged(changed), [audio]);
  return useSyncExternalStore(subscribe, () => audio.canSpeak(lang), () => false);
}

/** True while a voice is speaking, for example to move the lips of a mascot. */
export function useSpeaking(): boolean {
  const audio = useAudio();
  const subscribe = useCallback((changed: () => void) => audio.onSpeaking(changed), [audio]);
  return useSyncExternalStore(subscribe, () => audio.speaking, () => false);
}
