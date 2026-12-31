import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { MOMENT, S } from './strings.ts';
import { momentAt } from './day.ts';
import { laterWords, timeWords } from './words.ts';

/** Everything that is said about a time. */
export function useVoice(env: StageEnv, api: StageApi) {
  const { t, spoken } = useLocale();
  const [isHeard, setHeard] = useState(false);
  const words = (time: number) => timeWords(time, env.lang);
  return {
    isHeard,
    /** What is written. The vowel marks follow the wish of the reader. */
    write: (time: number) => t(words(time)),
    writeLater: (minutes: number) => t(laterWords(minutes, env.lang)),
    say: (time: number) => void api.say(words(time)),
    sayThatIs: (time: number) => void api.say(spoken(S.thatIs, { time: words(time) })),
    sayHands: () => void api.say(spoken(S.hands)),
    sayMoment: (time: number) => void api.say(spoken(MOMENT[momentAt(time)])),
    ask: (time: number, add: number) => void api.say(spoken(S.ask, { time: words(time), later: laterWords(add, env.lang) })),
    /** The last word of the round. */
    end(time: number, isLater = false) {
      const text = { time: words(time) };
      api.announce(t(isLater ? S.willBe : S.itIs, { time: t(text.time) }));
      void heard(api.say(spoken(isLater ? S.willBe : S.itIs, text)), env.speed).then(() => setHeard(true));
    },
  };
}

/** Says something once, as soon as the game may be played. */
export function useGreeting({ paused, reveal }: StageEnv, greet: () => void) {
  const isDone = useRef(false);
  const say = useEffectEvent(greet);
  const isReady = !paused && !reveal;
  useEffect(() => {
    if (!isReady || isDone.current) return;
    isDone.current = true;
    say();
  }, [isReady]);
}

/** Says something when somebody asks for the first hint. */
export function useHintWord({ hint, reveal }: StageEnv, tell: () => void) {
  const say = useEffectEvent(tell);
  const isFirst = hint === 1 && !reveal;
  useEffect(() => {
    if (isFirst) say();
  }, [isFirst]);
}
