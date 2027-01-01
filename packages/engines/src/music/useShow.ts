import { useCallback, useEffect, useEffectEvent, useRef } from 'react';
import { ANSWER_TIME, type StageApi } from '@zero1/engine-sdk';

/** Milliseconds that the first words of the friend may take before a solution, and the look around when it is over. */
const WORDS = 2600;
const LOOKING = 700;
/** Nobody waits longer than this for a voice: for one sentence, and for several that follow each other. */
const PATIENCE = { one: 5000, all: 10_000 };
/** A shown solution is over before the player goes on, also a long one at half speed. */
export const SOLUTION = ANSWER_TIME - WORDS - LOOKING;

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
  /** Milliseconds for all of it. When it would take longer, it is played faster. */
  most?: number;
  /** Resolves when nobody talks any more. See `useWords`. */
  silence(): Promise<unknown>;
  /** What is played, asked for in the moment in which it begins. */
  perform(): Show;
  /** The show was left in the middle: nothing sounds any more. */
  onLeave(): void;
}

/**
 * The words of the stage itself. New words cut off older ones, and even saying nothing does, so whoever wants to play
 * music waits for `silence`: first for the words of the stage, and then for those of the friend.
 */
export function useWords(api: Pick<StageApi, 'say'>) {
  const last = useRef<Promise<unknown>>(Promise.resolve());
  const say = useCallback((text: string) => void (last.current = api.say(text)), [api]);
  const silence = useCallback(async () => {
    const after = (ms: number) => new Promise((go) => setTimeout(go, ms));
    const end = after(PATIENCE.all);
    let words: Promise<unknown>;
    // Newer words, such as a hint, end the ones before. Then those have to be heard as well.
    do {
      words = last.current;
      await Promise.race([words, after(PATIENCE.one), end]);
    } while (words !== last.current);
    await api.say('');
  }, [api]);
  return { say, silence };
}

/** Plays music for the child, as soon as nobody talks any more. */
export function useShow({ isOn, turn, lead = 500, speed, most = Infinity, silence, perform, onLeave }: ShowOptions): void {
  const start = useEffectEvent(perform);
  const leave = useEffectEvent(onLeave);
  const isShort = most < Infinity;
  useEffect(() => {
    if (!isOn) return;
    let isOver = false;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const begin = async () => {
      const words = silence();
      await (isShort ? Promise.race([words, new Promise((go) => setTimeout(go, WORDS - lead))]) : words);
      if (isOver) return;
      const { cues, end, onEnd } = start();
      const finish = () => {
        isOver = true;
        onEnd();
      };
      const slow = Math.min(1 / speed, most / end);
      timers = [...cues.map(({ at, run }) => setTimeout(run, at * slow)), setTimeout(finish, end * slow)];
    };
    timers = [setTimeout(begin, isShort ? lead : lead / speed)];
    return () => {
      timers.forEach(clearTimeout);
      if (!isOver) leave();
      isOver = true;
    };
  }, [isOn, turn, lead, speed, most, isShort, silence]);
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
