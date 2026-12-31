import type { EngineView } from '@zero1/engine-sdk';
import type { LastMarbleConfig, LastMarbleRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<LastMarbleConfig, LastMarbleRound> = { engineId: 'last-marble', Stage };
