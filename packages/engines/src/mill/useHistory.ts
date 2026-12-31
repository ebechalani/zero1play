// One sentence about the past, after the last match. The kit completes a round as soon as it has said
// how the match went, so that has to wait until the sentence was heard as well.
import { useEffect, useLayoutEffect, useState } from 'react';
import { heard, type StageApi, type StageEnv } from '@zero1/engine-sdk';

interface Teller {
  /** For the kit. It is the same one in all rounds, because the kit remembers the partner by it. */
  api: StageApi;
  onComplete(): void;
}
const TELLERS = new WeakMap<StageApi, Teller>();
function tellerFor(api: StageApi): Teller {
  let teller = TELLERS.get(api);
  if (!teller) {
    const made: Teller = { api: { ...api, complete: () => made.onComplete() }, onComplete: api.complete };
    TELLERS.set(api, (teller = made));
  }
  return teller;
}

/** Milliseconds. So long the sentence can be read, also when no voice is heard. */
const READING = 3500;

/** `sentence` is null when nothing is told. Give the `api` that comes back to the kit. */
export function useHistory(sentence: string | null, { paused, speed }: StageEnv, api: StageApi) {
  const teller = tellerFor(api);
  const [isTelling, setTelling] = useState(false);
  useLayoutEffect(() => {
    teller.onComplete = () => (sentence === null ? api.complete() : setTelling(true));
  }, [teller, sentence, api]);
  useEffect(() => {
    if (!isTelling || paused || sentence === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reading = new Promise((resolve) => (timer = setTimeout(resolve, READING / speed)));
    let isGone = false;
    void heard(Promise.all([api.say(sentence), reading]), speed).then(() => isGone || api.complete());
    return () => {
      isGone = true;
      clearTimeout(timer);
    };
  }, [isTelling, paused, speed, sentence, api]);
  return { isTelling, api: teller.api };
}
