import { ActivityUnplayable, hasText, pickText, type Activity, type Difficulty, type Lang, type LocalizedText } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { createGame, type Game, type GameOptions } from './session.ts';
import { K } from './texts.ts';

export type OpenedGame = { game: Game; issue?: undefined } | { game?: undefined; issue: LocalizedText };

/** Prepares an activity with the engines of this app. Explains kindly when it cannot be played. */
export function openGame(options: Omit<GameOptions, 'engines'>): OpenedGame {
  try {
    const game = createGame({ ...options, engines: ENGINES });
    return game.getState().roundCount > 0 ? { game } : { issue: K.picturesMissing };
  } catch (error) {
    if (error instanceof ActivityUnplayable) return { issue: error.issue.message };
    throw error;
  }
}

/** Whether the author says in this language what to do. A recorded voice speaks for the whole game. */
export const hasOwnWords = ({ instructions, voice }: Activity, lang: Lang) => Boolean(voice[lang]) || hasText(instructions, lang);

/** What the child is asked to do: the author's words, otherwise those of the engine. In some games they follow the round. */
export function instructionOf(activity: Activity, config: unknown, lang: Lang, difficulty: Difficulty, round?: unknown): LocalizedText {
  if (hasText(activity.instructions, lang)) return activity.instructions;
  return ENGINES[activity.engine.id as keyof typeof ENGINES].instructions(config, difficulty, round as never);
}

/** What only this round asks for, such as how many eggs. Whoever wrote or recorded one sentence for the whole game could not say it, so the friend adds it. */
export function roundTask(activity: Activity, config: unknown, lang: Lang, difficulty: Difficulty, round: unknown): LocalizedText | null {
  if (!hasOwnWords(activity, lang)) return null;
  const engine = ENGINES[activity.engine.id as keyof typeof ENGINES];
  const task = engine.instructions(config, difficulty, round as never);
  return pickText(task, lang) === pickText(engine.instructions(config, difficulty), lang) ? null : task;
}
