import type { EngineView } from '@zero1/engine-sdk';
import { Editor } from './Editor.tsx';
import type { QuizConfig, QuizRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<QuizConfig, QuizRound> = { engineId: 'quiz', Stage, Worksheet, ContentEditor: Editor };
