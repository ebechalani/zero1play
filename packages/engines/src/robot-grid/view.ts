import type { EngineView } from '@zero1/engine-sdk';
import { Editor } from './Editor.tsx';
import type { RobotConfig, RobotRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<RobotConfig, RobotRound> = { engineId: 'robot-grid', Stage, Worksheet, ContentEditor: Editor };
