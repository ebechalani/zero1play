// The shown solution: the cards that are still missing fly into their places, one after the other.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useShownSteps, type StageEnv } from '@zero1/engine-sdk';
import { cardId, fly } from './moves.ts';

/** Milliseconds from one card to the next. A long row goes faster, because the player goes on after a while. */
const STEP = 620;
/** All cards have taken off after this, so that the last one has landed in time on a busy computer too. */
const ALL = 4800;

interface AnswerOptions {
  table: RefObject<HTMLDivElement | null>;
  /** The cards that the child has not placed, in a right order. */
  missing: readonly number[];
  env: StageEnv;
  onBegin(): void;
  /** A card takes off for its place. */
  onStep(card: number): void;
}

/** How many of the missing cards lie in their places by now. */
export function useAnswer({ table, missing, env, onBegin, onStep }: AnswerOptions): number {
  const shown = useShownSteps(missing.length, Math.min(STEP, (ALL / Math.max(1, missing.length)) * env.speed), env);
  const [laid, setLaid] = useState(0);
  const flying = useRef<{ card: number; from: DOMRect | undefined }[]>([]);

  const begin = useEffectEvent(onBegin);
  useEffect(() => {
    if (env.reveal) begin();
  }, [env.reveal]);

  const lay = useEffectEvent(() => {
    if (shown <= laid) return;
    // On a slow computer there can be several at once.
    flying.current = missing.slice(laid, shown).map((card) => ({ card, from: table.current?.querySelector(`[data-piece="${cardId(card)}"]`)?.getBoundingClientRect() }));
    setLaid(shown);
  });
  useEffect(() => lay(), [shown]);

  const land = useEffectEvent(() => {
    const all = flying.current;
    flying.current = [];
    for (const { card, from } of all) fly(from, table.current?.querySelector(`[data-target] [data-piece="${cardId(card)}"]`)?.parentElement ?? null, env);
    if (all.length > 0) onStep(all.at(-1)!.card);
  });
  useLayoutEffect(() => land(), [laid]);
  return env.reveal ? laid : 0;
}
