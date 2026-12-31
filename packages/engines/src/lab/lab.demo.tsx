import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { lab } from './logic.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={lab} config={{ scene: 'water' }} background="bg-valley" />;
export const Lock = () => <StageHarness view={view} logic={lab} config={{ scene: 'lock' }} background="bg-valley" />;
export const Energy = () => <StageHarness view={view} logic={lab} config={{ scene: 'energy' }} background="bg-city" />;
