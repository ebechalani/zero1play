import type { EngineView } from '@zero1/engine-sdk';
import type { MapColorsConfig, MapColorsRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<MapColorsConfig, MapColorsRound> = { engineId: 'map-colors', Stage };
