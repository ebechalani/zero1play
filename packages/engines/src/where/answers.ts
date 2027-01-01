// The voice of a shown solution, so that also children who cannot read follow it. Treasure hunts use it as well.
import { useEffect, useEffectEvent, useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';

interface Options {
  /** How many steps can be seen by now. */
  shown: number;
  /** What is said about a step, counted from 0. With all vowel marks. */
  textOf(step: number): string;
  env: Pick<StageEnv, 'held'>;
  api: Pick<StageApi, 'say' | 'announce'>;
}

/** Says the newest step that can be seen. A step that came and went while the voice was still busy is left out. */
export function useToldSteps({ shown, textOf, env: { held }, api }: Options) {
  const [told, setTold] = useState(0);
  const [isBusy, setBusy] = useState(false);
  const tell = useEffectEvent(async () => {
    const text = textOf(shown - 1);
    api.announce(text);
    setBusy(true);
    await api.say(text);
    setBusy(false);
  });
  const isNew = shown > told && !held && !isBusy;
  useEffect(() => {
    if (!isNew) return;
    setTold(shown);
    void tell();
  }, [isNew, shown]);
}

/** Says the answer when the solution is shown, and again when a menu lay above it. */
export function useSaidAnswer(text: string, { reveal, held }: Pick<StageEnv, 'reveal' | 'held'>, api: Pick<StageApi, 'say' | 'announce'>) {
  const tell = useEffectEvent(() => {
    api.announce(text);
    void api.say(text);
  });
  useEffect(() => {
    if (reveal && !held && text) tell();
  }, [reveal, held, text]);
}
