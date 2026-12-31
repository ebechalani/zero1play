import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { maze } from './logic.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={maze} config={{}} />;
