import { useMemo, useRef } from 'react';
import type { Activity, Difficulty } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useStore } from 'zustand';
import { instructionOf } from './game.ts';
import type { Game } from './session.ts';

/** Up to so many letters the instruction stands beside the button for listening. Longer ones need all the room around it. */
const FEW_WORDS = 36;
/** From here on also the friend has to leave some room. */
const MANY_WORDS = 70;

/** What the friend asks for in this round, and how much room the longest instruction of the game takes. */
export function useInstruction(activity: Activity, game: Game, difficulty: Difficulty) {
  const { lang, t } = useLocale();
  const { roundIndex, run } = useStore(game);
  // A recorded instruction speaks for the whole game.
  const isOneForAll = Boolean(activity.voice[lang]);
  const instructions = useMemo(
    () => game.rounds().map((round) => instructionOf(activity, game.config, lang, difficulty, isOneForAll ? undefined : round)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- every new run has new rounds
    [activity, game, lang, difficulty, isOneForAll, run],
  );
  const wanted = instructions[Math.min(roundIndex, instructions.length - 1)];
  const said = useRef(wanted);
  // The same words again are nothing new to say.
  if (t(said.current) !== t(wanted)) said.current = wanted;
  // The layout belongs to the game. It does not change with every remark of the friend.
  const length = Math.max(...instructions.map((one) => t(one).replace(/\p{M}/gu, '').length));
  return { instruction: said.current, words: length > MANY_WORDS ? 'many' : length > FEW_WORDS ? 'some' : 'few' } as const;
}
