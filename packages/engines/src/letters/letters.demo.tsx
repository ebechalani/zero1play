import { DEMO_IDS, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { letters, type LettersMode } from './logic.ts';
import { view } from './view.ts';

const THINGS = DEMO_IDS.filter((id) => !/^(bg|number|letter)-/.test(id));
const game = (mode: LettersMode) => () => <StageHarness view={view} logic={letters} config={{ mode, items: THINGS }} background="bg-forest" />;

export const Missing = game('missing');
export const Guess = game('guess');
export const InWord = game('in-word');
export const Build = game('build');
