import { useCallback, useEffect } from 'react';
import type { SpokenBy } from '@zero1/audio';
import { useLocale, type Translatable } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';

/** The background music of a screen: a track name such as a world id, or null for silence. */
export function useMusic(track: string | null) {
  const { audio } = useApp();
  useEffect(() => audio.music(track), [audio, track]);
}

/** Reads interface texts aloud in the language of the interface. */
export function useSpeak(): (text: Translatable, values?: Record<string, string | number>) => Promise<SpokenBy> {
  const { audio } = useApp();
  const { lang, spoken } = useLocale();
  return useCallback((text, values) => audio.say(spoken(text, values), lang), [audio, lang, spoken]);
}
