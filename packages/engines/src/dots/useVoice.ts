// The voice of the game. Whoever draws quickly hears only some of the dots, but whole words.
import { useEffect, useRef } from 'react';
import { useLater, type StageApi, type StageEnv } from '@zero1/engine-sdk';

/** A word that is still being said may keep the next one waiting, but not for long. */
const PATIENCE = 2500;

export function useVoice(api: Pick<StageApi, 'say'>, { held }: Pick<StageEnv, 'held'>) {
  const { wait } = useLater(held);
  const voice = useRef<{ isBusy: boolean; next: string | null }>({ isBusy: false, next: null });
  // Whoever leaves in the middle of a number does not hear the next one somewhere else.
  useEffect(() => {
    voice.current = { isBusy: false, next: null };
    return () => {
      voice.current = { isBusy: true, next: null };
    };
  }, []);

  const tell = async (words: string) => {
    if (voice.current.isBusy) {
      voice.current.next = words;
      return;
    }
    voice.current = { isBusy: true, next: null };
    await Promise.race([api.say(words), wait(PATIENCE)]);
    const { next } = voice.current;
    voice.current = { isBusy: false, next: null };
    if (next !== null) void tell(next);
  };
  return {
    tell: (words: string) => void tell(words),
    /** The picture has its own name to say. What still waits is not wanted any more. */
    hush() {
      voice.current = { isBusy: true, next: null };
    },
  };
}
