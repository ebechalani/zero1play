// Letters find their places, one after the other. The game with a gap and the one with mixed letters share this.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { nameOfSign } from '../typing/names.ts';
import { S } from './strings.ts';
import { fits, type Letter } from './words.ts';

interface FillOptions {
  env: StageEnv;
  api: StageApi;
  resourceId: string;
  letters: readonly Letter[];
  /** The empty places, in the order in which they wait. */
  gaps: readonly number[];
  /** The whole word is one question. Otherwise every letter is one. */
  isWord: boolean;
  /** So many wrong letters in a round are only a slip. */
  slips: number;
  /** A letter that belongs to another gap may go there at once. */
  isAnyOrder: boolean;
}

/** One step higher with every letter: do re mi sol la. */
const TUNE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86];

export function useFill({ env, api, resourceId, letters, gaps, isWord, slips, isAnyOrder }: FillOptions) {
  const { t, lang } = useLocale();
  const [filled, setFilled] = useState<ReadonlySet<number>>(() => new Set());
  const [shake, setShake] = useState(0);
  const [isHeard, setHeard] = useState(false);
  const missed = useRef(0);
  const questionOf = (at: number) => (isWord ? 'word' : `gap-${at}`);
  // Fast typing comes before the next picture on the screen.
  const now = useRef<ReadonlySet<number>>(filled);

  const isDone = gaps.every((at) => filled.has(at));
  /** The last letter arrives, and then the word closes ranks. */
  const [isClosed, setClosed] = useState(false);
  useEffect(() => {
    if (!isDone) return;
    const timer = setTimeout(() => setClosed(true), env.reducedMotion ? 0 : 520 / env.speed);
    return () => clearTimeout(timer);
  }, [isDone, env.reducedMotion, env.speed]);
  const isPaused = env.paused || env.reveal || isDone;
  const next = gaps.find((at) => !filled.has(at));
  useEnding(isDone, isHeard, env, api);

  const resource = env.resource(resourceId);
  const speak = () => (resource ? api.sayResource(resource) : Promise.resolve('none' as const));
  const greet = useEffectEvent(() => void speak());
  useEffect(() => greet(), []);
  useEffect(() => {
    if (env.reveal || env.hint > 0) greet();
  }, [env.reveal, env.hint]);

  /** Where a letter goes. A tile has to be the very letter, a key may leave out an accent. */
  const placeOf = (sign: string, isTile: boolean): number | undefined => {
    const open = gaps.filter((at) => !now.current.has(at));
    const isRight = (at: number) => (isTile ? letters[at].sign.toLowerCase() === sign : fits(sign, letters[at].sign));
    return (isAnyOrder ? open : open.slice(0, 1)).find(isRight);
  };
  const refuse = (sign: string) => {
    const at = gaps.find((gap) => !now.current.has(gap));
    if (at === undefined) return;
    setShake((count) => count + 1);
    if (missed.current++ < slips) api.sfx('retry');
    else api.attempt({ question: questionOf(at), correct: false, resourceId });
    api.announce(t(S.tryAgain, { letter: nameOfSign(sign, lang) }));
  };
  const accept = (at: number) => {
    now.current = new Set(now.current).add(at);
    setFilled(now.current);
    const isLast = gaps.every((gap) => now.current.has(gap));
    if (isLast || !isWord) api.attempt({ question: questionOf(at), correct: true, resourceId });
    if (!isLast) {
      api.sfx('drop');
      api.note(TUNE[(now.current.size - 1) % TUNE.length], { instrument: 'marimba', volume: 0.7 });
    }
    api.announce(t(S.fits, { letter: nameOfSign(letters[at].sign, lang) }));
    if (isLast) void heard(speak(), env.speed).then(() => setHeard(true));
  };
  return { filled: env.reveal ? new Set(gaps) : filled, next: env.reveal ? undefined : next, shake, isDone, isWhole: isClosed || env.reveal, isPaused, resource, speak, placeOf, accept, refuse };
}
