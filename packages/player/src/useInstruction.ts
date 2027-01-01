import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Activity, LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useStore } from 'zustand';
import { instructionOf, roundTask } from './game.ts';
import type { Game } from './session.ts';

/** Up to so many letters the instruction stands beside the button for listening. Longer ones need all the room around it. */
const FEW_WORDS = 36;
/** From here on also the friend has to leave some room. */
const MANY_WORDS = 70;

/** What the friend asks for now, and how much room the longest instruction of the game takes. */
export function useInstruction(activity: Activity, game: Game) {
  const { lang, t } = useLocale();
  const { roundIndex, run } = useStore(game);
  // Not the level that the child would begin with: a game that was left goes on at its own.
  const { difficulty } = game;
  // A recorded instruction speaks for the whole game.
  const isOneForAll = Boolean(activity.voice[lang]);
  const instructions = useMemo(
    () => game.rounds().map((round) => instructionOf(activity, game.config, lang, difficulty, isOneForAll ? undefined : round)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- every new run has new rounds
    [activity, game, lang, difficulty, isOneForAll, run],
  );
  const tasks = useMemo(
    () => game.rounds().map((round) => roundTask(activity, game.config, lang, difficulty, round)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- every new run has new rounds
    [activity, game, lang, difficulty, run],
  );
  const wanted = instructions[Math.min(roundIndex, instructions.length - 1)];
  const said = useRef(wanted);
  // The same words again are nothing new to say.
  if (t(said.current) !== t(wanted)) said.current = wanted;
  const [asked, setAsked] = useState<{ question: LocalizedText; round: string } | null>(null);
  // Whoever comes back to a round begins it anew, and hears its first question again.
  useEffect(() => () => setAsked(null), [run, roundIndex]);
  const ask = useCallback(
    (question: LocalizedText) => {
      const now = game.getState();
      setAsked({ question, round: `${now.run}-${now.roundIndex}` });
    },
    [game],
  );
  // A question that came up in this round takes the place of the instruction until the next one.
  const question = asked?.round === `${run}-${roundIndex}` ? asked.question : null;
  // The layout belongs to the game. It does not change with every remark of the friend.
  const length = Math.max(...[...instructions, ...tasks].map((one) => t(one).replace(/\p{M}/gu, '').length));
  return {
    instruction: question ?? said.current,
    recording: question ? null : activity.voice[lang],
    /** Comes after the instruction when somebody else has written it. */
    task: question ? null : (tasks[roundIndex] ?? null),
    words: length > MANY_WORDS ? 'many' : length > FEW_WORDS ? 'some' : 'few',
    ask,
  } as const;
}
