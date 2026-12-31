// Who speaks when. A card tells its things one after the other, and whoever opens the next one does
// not have to wait for the end.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import type { InstrumentId } from './pools.ts';
import { lengthOf, TUNES } from './tunes.ts';

type Step = () => Promise<unknown>;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export interface Telling {
  /** Takes the place of whatever is being told. Resolves when everything was told, or something else began. */
  tell(...steps: Step[]): Promise<void>;
  stop(): void;
  /** A tune as a step. Whatever carries `data-beat` hops with its notes. */
  tune(id: string): Step;
  isTelling: boolean;
}

export function useTelling(env: Pick<StageEnv, 'paused' | 'speed' | 'reducedMotion'>, api: StageApi): Telling {
  const newest = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [isTelling, setTelling] = useState(false);

  const silence = () => {
    newest.current++;
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const hop = () => {
    if (env.reducedMotion) return;
    for (const one of document.querySelectorAll('[data-beat]')) one.animate([{ transform: 'none' }, { transform: 'translateY(-4%) rotate(-3deg) scale(1.05)' }, { transform: 'none' }], { duration: 190, easing: 'ease-out' });
  };
  const play = (id: string): Step => async () => {
    const notes = TUNES[id as InstrumentId];
    // Whoever still talks finishes first.
    await api.say('');
    for (const { at, pitch, seconds, instrument, volume } of notes) {
      timers.current.push(
        setTimeout(() => {
          api.note(pitch, { instrument, seconds, volume });
          hop();
        }, at),
      );
    }
    await wait(lengthOf(notes));
  };
  const stop = useEffectEvent(() => {
    silence();
    setTelling(false);
  });
  // A pause ends the story. It can be asked for again.
  useEffect(() => {
    if (env.paused) stop();
  }, [env.paused]);
  useEffect(() => () => silence(), []);

  return {
    isTelling,
    tune: play,
    stop: () => {
      silence();
      setTelling(false);
    },
    async tell(...steps) {
      silence();
      const mine = newest.current;
      setTelling(true);
      for (const step of steps) {
        await step();
        if (mine !== newest.current) return;
        await wait(220 / env.speed);
        if (mine !== newest.current) return;
      }
      setTelling(false);
    },
  };
}
