import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { clock } from './logic.ts';
import { view } from './view.ts';

const demo = (config: object, background = 'bg-city') => () => <StageHarness view={view} logic={clock} config={config} background={background} />;
const everywhere = (level: object) => ({ levels: { 1: level, 2: level, 3: level } });

export const Game = demo({});
export const Turn = demo({ mode: 'set' });
export const Later = demo({ mode: 'later' });
export const Words = demo(everywhere({ look: 'words' }));
export const TurnWords = demo({ mode: 'set', ...everywhere({ look: 'words' }) });
export const LaterWords = demo({ mode: 'later', ...everywhere({ look: 'words', answer: 'choose' }) });
export const SetDigits = demo(everywhere({ answer: 'set', day: true }));
export const Bare = demo(everywhere({ numbers: 'none', ring: false }));
