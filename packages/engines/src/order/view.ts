import type { EngineView } from '@zero1/engine-sdk';
import { Editor } from './Editor.tsx';
import type { OrderConfig, OrderRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<OrderConfig, OrderRound> = { engineId: 'order', Stage, Worksheet, ContentEditor: Editor };
