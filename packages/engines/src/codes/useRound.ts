// What all these games have in common: how help, a shown solution and the end of a round are seen and heard.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useEnding, useLater, useShownSteps, type StageApi, type StageEnv } from '@zero1/engine-sdk';

/** Milliseconds: the last sound rings out before the answer is said, and then there is a moment to look. A voice gets so long at most. */
const ENDING = { before: 450, look: 1300, voice: 6000 };
/** Milliseconds from one step of a solution to the next, and for all steps together, so that there is time to read it out. */
const SHOWN = { step: 600, all: 3500 };

/** Says the answer and ends the round as soon as it is solved. */
export function useSaidEnding(isSolved: boolean, say: () => Promise<unknown>, env: StageEnv, api: StageApi) {
  const [isSaid, setSaid] = useState(false);
  const { wait } = useLater(env.held);
  const tell = useEffectEvent(async () => {
    const { speed } = env;
    await wait(ENDING.before / speed);
    await Promise.race([Promise.all([say(), wait(ENDING.look / speed)]), wait(ENDING.voice)]);
    setSaid(true);
  });
  useEffect(() => {
    if (isSolved) void tell();
  }, [isSolved]);
  useEnding(isSolved, isSaid, env, api);
}

interface Solution {
  /** How many steps are still missing. Without any the answer is only said. */
  steps: number;
  /** A step is there: a sound for it. */
  onStep?(step: number): void;
  say(): Promise<unknown>;
  /** For screen readers. */
  text: string;
}

/** Shows the solution step by step, from what the child has done, and reads it out. Returns how many steps are there by now. */
export function useSolution({ steps, onStep, say, text }: Solution, env: StageEnv, api: StageApi): number {
  const shown = useShownSteps(steps, Math.min(SHOWN.step, (SHOWN.all / Math.max(1, steps)) * env.speed), env);
  const isThere = env.reveal && shown >= steps;
  const begin = useEffectEvent(() => api.announce(text));
  useEffect(() => {
    if (env.reveal) begin();
  }, [env.reveal]);
  const step = useEffectEvent(() => onStep?.(shown - 1));
  useEffect(() => {
    if (shown > 0) step();
  }, [shown]);
  const tell = useEffectEvent(() => void say());
  useEffect(() => {
    if (isThere && !env.held) tell();
    // Behind a menu nothing is said. Afterwards it is said again, because nobody heard the end of it.
  }, [isThere, env.held]);
  return shown;
}

/**
 * A hint helps with what is asked now: a letter of a word, a stone, a digit. `at` says what that is. What comes after it
 * is the child's own again. Returns the number of the hint, or 0 when nobody asked for one here.
 */
export function useHintFor(at: string | number, { hint }: StageEnv): number {
  const [asked, setAsked] = useState({ hint, at });
  if (asked.hint !== hint) setAsked({ hint, at });
  return asked.at === at ? hint : 0;
}

/** What there is to do is also heard: most children who play this cannot read the card yet. */
export function useSaidTask(say: () => Promise<unknown>, { paused }: StageEnv) {
  const isSaid = useRef(false);
  const tell = useEffectEvent(() => {
    isSaid.current = true;
    void say();
  });
  useEffect(() => {
    if (!paused && !isSaid.current) tell();
  }, [paused]);
}

/** Help in words, every time somebody asks for it. Nothing is said when the glow says it all. */
export function useSaidHint(words: string | null, { hint }: StageEnv, api: StageApi) {
  const tell = useEffectEvent(() => words && void api.say(words));
  useEffect(() => {
    if (hint > 0) tell();
  }, [hint]);
}

/** Keys that belong to the whole game, whatever has the focus. Combined with others they are commands of the browser. */
export function useKeys(isActive: boolean, onKey: (event: KeyboardEvent) => boolean) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (onKey(event)) event.preventDefault();
  });
  useEffect(() => {
    if (!isActive) return;
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [isActive]);
}
