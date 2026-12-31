import type { EngineView } from '@zero1/engine-sdk';
import type { ShopConfig, ShopRound } from './logic.ts';
import { Stage } from './Stage.tsx';
import { Worksheet } from './Worksheet.tsx';

export const view: EngineView<ShopConfig, ShopRound> = { engineId: 'shop', Stage, Worksheet };
