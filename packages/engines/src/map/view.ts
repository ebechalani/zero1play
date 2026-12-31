import type { EngineView } from '@zero1/engine-sdk';
import type { MapConfig, MapRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<MapConfig, MapRound> = { engineId: 'map', Stage, Worksheet };
