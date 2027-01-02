import { useEffect, useRef, useState } from 'react';
import { useEnding, useLater, type KeptPicture, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { S } from './strings.ts';

/** So long everybody can look at the picture in its frame. Milliseconds. */
const LOOK = 2200;
/** Longer than this nobody waits for the album. The picture still gets there. */
const PATIENCE = 6000;

export interface Finish {
  /** The picture hangs in its frame. Nobody paints any more. */
  isFramed: boolean;
  /** Counts how often somebody was done with an empty sheet. */
  tooEarly: number;
  finish(sheet: Element | null): void;
}

/** "My picture is ready": it gets a frame and a place in the album, and the round is over. */
export function useFinish({ env, api }: Pick<StageProps, 'env' | 'api'>, isMade: boolean, pictureOf: (sheet: Element) => Promise<KeptPicture>): Finish {
  const { t } = useLocale();
  const [isFramed, setFramed] = useState(false);
  const [wasSeen, setSeen] = useState(false);
  const [isKept, setKept] = useState(false);
  const framed = useRef<Element>(null);
  const [tooEarly, setTooEarly] = useState(0);
  const hasEnded = useRef(false);
  const { later } = useLater(env.held);

  const finish = (sheet: Element | null) => {
    if (!sheet || env.paused || hasEnded.current) return;
    if (!isMade) {
      setTooEarly(tooEarly + 1);
      api.sfx('bump');
      void api.say(S.empty);
      return;
    }
    hasEnded.current = true;
    framed.current = sheet;
    setFramed(true);
    api.attempt({ question: 'made', correct: true });
    api.sparkle(sheet);
    api.announce(t(S.framed));
  };
  useEffect(() => {
    if (!isFramed) return;
    return later(() => setSeen(true), LOOK / env.speed);
  }, [isFramed, later, env.speed]);
  useEffect(() => {
    if (!isFramed) return;
    // A moment later: what another finger still held has to be on the paper as well.
    const made = Promise.resolve(framed.current!).then(pictureOf);
    // Whoever leaves in this moment has painted the picture all the same.
    api.keep(made);
    const goOn = () => setKept(true);
    made.then(goOn, goOn);
    const timer = setTimeout(() => setKept(true), PATIENCE);
    return () => clearTimeout(timer);
    // Once, when the picture hangs.
  }, [isFramed]);
  useEnding(isFramed, wasSeen && isKept, env, api);
  return { isFramed, tooEarly, finish };
}
