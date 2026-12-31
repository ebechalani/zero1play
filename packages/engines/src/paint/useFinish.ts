import { useEffect, useRef, useState } from 'react';
import { useEnding, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { S } from './strings.ts';

/** So long everybody can look at the picture in its frame. Milliseconds. */
const LOOK = 2200;

export interface Finish {
  /** The picture hangs in its frame. Nobody paints any more. */
  isFramed: boolean;
  /** Counts how often somebody was done with an empty sheet. */
  tooEarly: number;
  finish(sheet: Element | null): void;
}

/** "My picture is ready": it gets a frame, and the round is over. */
export function useFinish({ env, api }: Pick<StageProps, 'env' | 'api'>, isMade: boolean): Finish {
  const { t } = useLocale();
  const [isFramed, setFramed] = useState(false);
  const [wasSeen, setSeen] = useState(false);
  const [tooEarly, setTooEarly] = useState(0);
  const hasEnded = useRef(false);

  const finish = (sheet: Element | null) => {
    if (env.paused || hasEnded.current) return;
    if (!isMade) {
      setTooEarly(tooEarly + 1);
      api.sfx('bump');
      api.announce(t(S.empty));
      return;
    }
    hasEnded.current = true;
    setFramed(true);
    api.attempt({ question: 'made', correct: true });
    api.sparkle(sheet);
    api.announce(t(S.framed));
  };
  useEffect(() => {
    if (!isFramed) return;
    const timer = setTimeout(() => setSeen(true), LOOK / env.speed);
    return () => clearTimeout(timer);
  }, [isFramed, env.speed]);
  useEnding(isFramed, wasSeen, env, api);
  return { isFramed, tooEarly, finish };
}
