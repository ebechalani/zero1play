// Not built yet: this frame only keeps the place of the game.
import { forLevel, type EngineLogic } from '@zero1/core';
import { z } from 'zod';
import { startingConfig, zLevels } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';

const zSecretCodeConfig = z.object({
  levels: zLevels({ rounds: z.number().int().min(1).max(20) }, { 1: { rounds: 3 }, 2: { rounds: 4 }, 3: { rounds: 5 } }),
});
export type SecretCodeConfig = z.output<typeof zSecretCodeConfig>;

/** Plain data only. */
export interface SecretCodeRound {
  number: number;
}

export const secretCode: EngineLogic<SecretCodeConfig, SecretCodeRound> = {
  id: 'secret-code',
  version: '1.0.0',
  name: text('Crack the code', 'Perce le code', 'لِنَكْشِفِ الرَّمْز'),
  description: text('Crack the code', 'Perce le code', 'لنكشف الرمز'),
  schema: zSecretCodeConfig,

  createConfig: ({ catalog, preset }) => zSecretCodeConfig.parse(startingConfig('secret-code', catalog, preset)),
  instructions: () => text('Crack the code', 'Perce le code', 'لِنَكْشِفِ الرَّمْز'),
  resourceIds: () => [],
  slots: [],
  settings: [],
  validate: () => [],
  plan: (config, { difficulty, rules }) => Array.from({ length: rules.rounds ?? forLevel(config.levels, difficulty).rounds }, (_, number) => ({ number })),
  suggest: () => ({ ideas: [], missing: [] }),
  printable: () => false,
};
