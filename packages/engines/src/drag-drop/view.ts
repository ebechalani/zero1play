import type { EngineView } from '@zero1/engine-sdk';
import { Editor } from './Editor.tsx';
import type { DragConfig, DragRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<DragConfig, DragRound> = { engineId: 'drag-drop', Stage, Worksheet, ContentEditor: Editor };
