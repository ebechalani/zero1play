import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, type StageApi, type StageEnv } from '@zero1/engine-sdk';

/** Asks the question as soon as the game may be played, and says the last word of the round. */
export function useVoice({ paused, reveal, speed }: StageEnv, api: StageApi, question: string) {
  const [isHeard, setHeard] = useState(false);
  const isAsked = useRef(false);
  const ask = useEffectEvent(() => void api.say(question));
  const isReady = !paused && !reveal;
  useEffect(() => {
    if (!isReady || isAsked.current) return;
    isAsked.current = true;
    ask();
  }, [isReady]);
  return {
    isHeard,
    say: (text: string) => void api.say(text),
    ask: () => void api.say(question),
    end(text: string) {
      api.announce(text);
      void heard(api.say(text), speed).then(() => setHeard(true));
    },
  };
}
