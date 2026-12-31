import type { EngineView } from '@zero1/engine-sdk';
import type { QuizConfig, QuizRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<QuizConfig, QuizRound> = { engineId: 'quiz', Stage };
