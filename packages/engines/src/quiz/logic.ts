// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zQuizConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type QuizConfig = z.output<typeof zQuizConfig>;

/** Plain data only. */
export interface QuizRound {
  number: number;
}

export const quiz: EngineLogic<QuizConfig, QuizRound> = {
  id: 'quiz',
  version: '1.0.0',
  name: text('Question time', 'À toi de répondre', 'سُؤَالٌ وَجَوَاب'),
  description: text('Question time', 'À toi de répondre', 'سؤال وجواب'),
  schema: zQuizConfig,

  createConfig: ({ catalog, preset }) => zQuizConfig.parse(startingConfig('quiz', catalog, preset)),
  instructions: () => text('Question time', 'À toi de répondre', 'سُؤَالٌ وَجَوَاب'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
