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
 * bubble, and `own` is what somebody has written or recorded for the whole game. And how much room the longest sentence takes.
 * `now` is empty while the words of the game are being changed in the editor: then the bubble shows `own`.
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
  // The words of a teacher take the place of the usual sentence. They cannot say how many eggs it is this time.
  const own: Line | null = hasOwnWords(activity, lang) ? { text: instructionOf(activity, config, lang, difficulty), recording: activity.voice[lang] } : null;
  const isUsual = (text: LocalizedText) => t(text) === t(taskOf(activity, config, difficulty));
  /** At the beginning everything is said, and later only what is new. Whoever has done it by then needs no second sentence. */
  const tell = (when: 'first' | 'later' | 'writing') => {
    const line: Line = own && isUsual(task) ? own : { text: task, isLate: () => game.getState().roundSolved };
    const whole = own && own !== line && (!question || when === 'writing') ? [own, line] : [line];
    return { run, task, own, whole, now: when === 'first' ? whole : when === 'later' ? [line] : [] };
  };
  const [said, setSaid] = useState(() => tell('first'));
  const isSameOwn = said.own?.recording === own?.recording && t(said.own?.text ?? {}) === t(own?.text ?? {});
  // Somebody plays again.
  if (said.run !== run) setSaid(tell('first'));
  // Somebody is writing in the editor. A voice that reads out half a sentence after every letter would only disturb, and the old words are over.
  else if (!isSameOwn) setSaid(tell('writing'));
  // The same words again are nothing new to say.
  else if (t(said.task) !== t(task)) setSaid(tell('later'));
  // The layout belongs to the game. It does not change with every remark of the friend, and not for words that nobody hears.
  const heard = own ? [own.text, ...tasks.filter((text) => !isUsual(text))] : tasks;
  const length = Math.max(...heard.map((text) => t(text).replace(/\p{M}/gu, '').length));
  return {
    instruction: said.whole.at(-1)!.text,
    own: said.own?.text ?? null,
    now: said.now,
    whole: said.whole,
    words: length > MANY_WORDS ? 'many' : length > FEW_WORDS ? 'some' : 'few',
    ask,
  } as const;
}
