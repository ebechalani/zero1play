import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { scales } from './logic.ts';
import { view } from './view.ts';

/** From heavy to light. */
const items = ['watermelon', 'pineapple', 'pear', 'apple', 'lemon', 'strawberry', 'cherry'];
const everywhere = (settings: object) => ({ 1: settings, 2: settings, 3: settings });
const demo = (config: object) => () => <StageHarness view={view} logic={scales} resources={items} config={{ items, ...config }} background="bg-science" />;

export const Game = demo({});
export const Numbers = demo({ mode: 'numbers' });
export const Weigh = demo({ mode: 'weigh' });
export const Ounces = demo({ mode: 'weigh', units: 'imperial' });
/** The most that a teacher can wish for. */
export const MostThings = demo({ levels: everywhere({ sorts: 2, most: 10 }) });
export const MostNumbers = demo({ mode: 'numbers', levels: everywhere({ max: 100, pieces: 7, both: true, hasSums: true }) });
