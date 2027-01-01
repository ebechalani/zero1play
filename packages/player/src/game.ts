import { ActivityUnplayable, hasText, type Activity, type Difficulty, type Lang, type LocalizedText } from '@zero1/core';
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

/** What a round asks for, in the words of the engine. Without a round: what all of them have in common. */
export const taskOf = (activity: Activity, config: unknown, difficulty: Difficulty, round?: unknown): LocalizedText =>
  ENGINES[activity.engine.id as keyof typeof ENGINES].instructions(config, difficulty, round as never);

/** What the child is asked to do: the author's words, otherwise those of the engine. In some games they follow the round. */
export const instructionOf = (activity: Activity, config: unknown, lang: Lang, difficulty: Difficulty, round?: unknown): LocalizedText =>
  hasText(activity.instructions, lang) ? activity.instructions : taskOf(activity, config, difficulty, round);
