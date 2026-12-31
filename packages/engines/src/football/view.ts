import type { EngineView } from '@zero1/engine-sdk';
import type { FootballConfig, FootballRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<FootballConfig, FootballRound> = { engineId: 'football', Stage };
