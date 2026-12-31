import type { EngineView } from '@zero1/engine-sdk';
import type { SecretCodeConfig, SecretCodeRound } from './logic.ts';
import { Stage } from './Stage.tsx';

export const view: EngineView<SecretCodeConfig, SecretCodeRound> = { engineId: 'secret-code', Stage };
