import { useEffect, useEffectEvent } from 'react';
import type { StageApi } from '@zero1/engine-sdk';

export interface Show {
  /** What happens when, in milliseconds from the start. */
  cues: { at: number; run(): void }[];
  end: number;
  onEnd(): void;
}

export interface ShowOptions {
  /** False during a pause. Afterwards everything is shown from the beginning. */
  isOn: boolean;
  /** Another number starts it again. */
  turn: number;
  /** Milliseconds before it begins. */
  lead?: number;
  speed: number;
  api: Pick<StageApi, 'say'>;
  /** What is played, asked for in the moment in which it begins. */
  perform(): Show;
  /** The show was left in the middle: nothing sounds any more. */
  onLeave(): void;
}

/** Plays music for the child, as soon as nobody talks any more. */
export function useShow({ isOn, turn, lead = 500, speed, api, perform, onLeave }: ShowOptions): void {
  const start = useEffectEvent(perform);
  const leave = useEffectEvent(onLeave);
  useEffect(() => {
    if (!isOn) return;
    let isOver = false;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const begin = async () => {
      // Saying nothing means waiting for the end of whatever is being said.
      await api.say('');
      if (isOver) return;
      const { cues, end, onEnd } = start();
      const finish = () => {
        isOver = true;
        onEnd();
      };
      timers = [...cues.map(({ at, run }) => setTimeout(run, at / speed)), setTimeout(finish, end / speed)];
    };
    timers = [setTimeout(begin, lead / speed)];
    return () => {
      timers.forEach(clearTimeout);
      if (!isOver) leave();
      isOver = true;
    };
  }, [isOn, turn, lead, speed, api]);
}

/** Does something a moment later, unless the game is paused. Another `about` starts the wait again. */
export function useLater(isOn: boolean, ms: number, run: () => void, about?: number | null): void {
  const now = useEffectEvent(run);
  useEffect(() => {
    if (!isOn) return;
    const timer = setTimeout(now, ms);
    return () => clearTimeout(timer);
  }, [isOn, ms, about]);
}
