import type { EngineView } from '@zero1/engine-sdk';
import type { MapColorsConfig, MapColorsRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<MapColorsConfig, MapColorsRound> = { engineId: 'map-colors', Stage, Worksheet };
