import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { pilot } from './logic.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={pilot} config={{ mode: 'land' }} />;
export const Planets = () => <StageHarness view={view} logic={pilot} config={{ mode: 'planets' }} />;
export const Submarine = () => <StageHarness view={view} logic={pilot} config={{ mode: 'submarine' }} />;
