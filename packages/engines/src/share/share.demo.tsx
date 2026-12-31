import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { share } from './logic.ts';
import { view } from './view.ts';

const items = ['cookie', 'strawberry', 'ball', 'pencil', 'cherry', 'apple'];
const everywhere = (settings: object) => ({ 1: settings, 2: settings, 3: settings });
const demo = (config: object, background: string) => () => <StageHarness view={view} logic={share} resources={items} config={{ items, ...config }} background={background} />;

export const Game = demo({}, 'bg-kingdom');
export const HowMany = demo({ mode: 'how-many', levels: { 1: { most: 12 }, 2: { most: 24 }, 3: { most: 50 } } }, 'bg-kingdom');
export const Birthday = demo({ levels: { 1: { wishes: 'birthday' }, 2: { wishes: 'birthday' }, 3: { wishes: 'all' } } }, 'bg-city');
/** The most that a teacher can wish for. */
export const Most = demo({ levels: everywhere({ friends: 6, most: 50, hasRest: true, wishes: 'all', rounds: 4 }) }, 'bg-games');
export const MostNumbers = demo({ mode: 'how-many', levels: everywhere({ friends: 6, most: 50, hasRest: true, choices: 5, hasSum: true, rounds: 4 }) }, 'bg-games');
/** Two friends and a mountain of things: the fullest plates. */
export const Two = demo({ levels: everywhere({ friends: 2, most: 50, hasRest: true, wishes: 'all', rounds: 4 }) }, 'bg-games');
