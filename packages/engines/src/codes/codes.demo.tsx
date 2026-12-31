import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { codes } from './logic.ts';
import { view } from './view.ts';

const THINGS = ['sun', 'moon', 'cat', 'dog', 'lion', 'fish', 'star', 'apple'];

export const Game = () => <StageHarness view={view} logic={codes} config={{ mode: 'braille', items: THINGS }} background="bg-cyber" />;
export const Morse = () => <StageHarness view={view} logic={codes} config={{ mode: 'morse', items: THINGS }} background="bg-cyber" />;
export const Roman = () => <StageHarness view={view} logic={codes} config={{ mode: 'roman' }} background="bg-kingdom" />;
export const Lamps = () => <StageHarness view={view} logic={codes} config={{ mode: 'binary' }} background="bg-cyber" />;
/** Whatever a teacher may choose: the longest words, the largest numbers. */
const most = { rounds: 6, max: 3999 };
export const LongNumbers = () => <StageHarness view={view} logic={codes} config={{ mode: 'roman', levels: { 1: { ...most, max: 50 }, 2: most, 3: most } }} background="bg-kingdom" />;
export const LongWords = () => <StageHarness view={view} logic={codes} config={{ mode: 'morse', levels: { 1: { words: true }, 2: { words: true }, 3: { words: true } } }} background="bg-cyber" />;
