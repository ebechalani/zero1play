import { useCallback, useEffect } from 'react';
import type { SpokenBy } from '@zero1/audio';
import { useLocale, type Translatable } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';

/** The background music of a screen: a track name such as a world id, or null for silence. */
export function useMusic(track: string | null) {
  const { audio } = useApp();
  useEffect(() => audio.music(track), [audio, track]);
}

interface Speak {
  (text: Translatable, values?: Record<string, string | number> & { name?: never }): Promise<SpokenBy>;
  /** With the name of a child. A voice from the internet must not learn it, and says something else. */
  (text: Translatable, values: { name: string }, toStrangers: Translatable): Promise<SpokenBy>;
}

/** Reads interface texts aloud in the language of the interface. */
export function useSpeak(): Speak {
  const { audio } = useApp();
  const { lang, spoken } = useLocale();
  return useCallback(
    (text: Translatable, values?: Record<string, string | number>, toStrangers?: Translatable) =>
      toStrangers ? audio.say(spoken(text, values), lang, { toStrangers: spoken(toStrangers) }) : audio.say(spoken(text, values), lang),
    [audio, lang, spoken],
  );
}
