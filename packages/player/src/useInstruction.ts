import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Activity, LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useStore } from 'zustand';
import type { Line } from './companion.ts';
import { hasOwnWords, instructionOf, taskOf } from './game.ts';
import type { Game } from './session.ts';

/** Up to so many letters the instruction stands beside the button for listening. Longer ones need all the room around it. */
const FEW_WORDS = 36;
/** From here on also the friend has to leave some room. */
const MANY_WORDS = 70;

/**
 * What the friend asks for: `now` by itself, `whole` when somebody wants to hear it again. `instruction` stands in the
 * bubble. And how much room the longest sentence of the game takes.
 */
export function useInstruction(activity: Activity, game: Game) {
  const { lang, t } = useLocale();
  const { roundIndex, run } = useStore(game);
  // Not the level that the child would begin with: a game that was left goes on at its own.
  const { config, difficulty } = game;
  const tasks = useMemo(
    () => game.rounds().map((round) => taskOf(activity, config, difficulty, round)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- every new run has new rounds
    [activity, game, config, difficulty, run],
  );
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
  // A question that came up in this round takes the place of the task until the next one.
  const question = asked?.round === `${run}-${roundIndex}` ? asked.question : null;
  const task = question ?? tasks[Math.min(roundIndex, tasks.length - 1)];
  const [said, setSaid] = useState({ run, task, isFirst: true });
  if (said.run !== run) setSaid({ run, task, isFirst: true });
  // The same words again are nothing new to say.
  else if (t(said.task) !== t(task)) setSaid({ run, task, isFirst: false });
  // What somebody has written or recorded for the whole game is heard once, at its beginning. It cannot say how many eggs
  // it is this time, so the friend adds that. Whoever has done it by then needs no second sentence.
  const own: Line | null = hasOwnWords(activity, lang) ? { text: instructionOf(activity, config, lang, difficulty), recording: activity.voice[lang] } : null;
  const now = useMemo(
    () => {
      const line: Line = { text: said.task, isLate: () => game.getState().roundSolved };
      if (!own || !said.isFirst) return [line];
      return t(said.task) === t(taskOf(activity, config, difficulty)) ? [own] : [own, line];
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the editor makes new objects all the time, and only other words are something new
    [game, said, own && t(own.text), own?.recording],
  );
  // The layout belongs to the game. It does not change with every remark of the friend.
  const length = Math.max(...[...tasks, ...(own ? [own.text] : [])].map((text) => t(text).replace(/\p{M}/gu, '').length));
  return {
    instruction: now.at(-1)!.text,
    now,
    whole: own && !question && !said.isFirst ? [own, ...now] : now,
    words: length > MANY_WORDS ? 'many' : length > FEW_WORDS ? 'some' : 'few',
    ask,
  } as const;
}
