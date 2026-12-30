import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';

/** The voice of the companion beside a picture. Whatever it says last replaces what it said before. */
export function useGuide() {
  const { audio } = useApp();
  const { lang } = useLocale();
  const [talking, setTalking] = useState(false);
  const turn = useRef(0);
  useEffect(
    () => () => {
      turn.current++;
      audio.stopVoice();
    },
    [audio],
  );
  /**
   * `words` are already in the language of the interface, with all vowel marks. When the name of a
   * child is among them, a voice from the internet must not learn it, and says something else.
   */
  const say = useCallback(
    async (words: string, toStrangers?: string) => {
      const own = ++turn.current;
      setTalking(true);
      await audio.say(words, lang, { toStrangers });
      if (turn.current === own) setTalking(false);
    },
    [audio, lang],
  );
  return { talking, say };
}
