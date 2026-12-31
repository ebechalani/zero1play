import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { mancala } from './logic.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={mancala} config={{}} background="bg-forest" />;
export const Aloud = () => <StageHarness view={view} logic={mancala} config={{ aloud: true }} background="bg-forest" />;
