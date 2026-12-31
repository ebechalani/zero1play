import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { mapColors } from './logic.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={mapColors} config={{}} />;
