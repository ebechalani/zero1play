import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { order } from './logic.ts';
import { view } from './view.ts';

const game = (config: Record<string, unknown>, background: string) => () => <StageHarness view={view} logic={order} config={config} background={background} />;
/** The same for all levels. */
const levels = (level: Record<string, unknown>) => ({ 1: level, 2: level, 3: level });

export const Numbers = game({ mode: 'numbers' }, 'bg-valley');
export const Negative = game({ mode: 'numbers', kind: 'negative' }, 'bg-valley');
export const Decimal = game({ mode: 'numbers', kind: 'decimal' }, 'bg-valley');
export const Letters = game({ mode: 'letters' }, 'bg-forest');
export const Sentence = game({ mode: 'sentence' }, 'bg-forest');
export const Own = game({ mode: 'sentence', own: { en: ['Milo and Zoe ride to the very big castle today.', 'Too short.'] } }, 'bg-classroom');
export const Story = game({ mode: 'story' }, 'bg-beach');
export const History = game({ mode: 'history' }, 'bg-classroom');
export const Longest = game({ mode: 'numbers', kind: 'decimal', levels: levels({ count: 8, max: 1000 }) }, 'bg-space');
export const LongestWords = game({ mode: 'letters', levels: levels({ count: 8, letters: 'words' }) }, 'bg-space');
/** One story after the other, all of them with all their pictures. */
export const AllStories = game({ mode: 'story', levels: levels({ count: 6, rounds: 12 }) }, 'bg-valley');
