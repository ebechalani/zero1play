import type { EngineView } from '@zero1/engine-sdk';
import { Editor } from './Editor.tsx';
import type { SortingConfig, SortingRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<SortingConfig, SortingRound> = { engineId: 'sorting', Stage, Worksheet, ContentEditor: Editor };
