import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { train } from './logic.ts';
import { view } from './view.ts';

type Demo = Parameters<typeof StageHarness>[0];
const demo = (config: object, more: Partial<Demo> = {}) => () => <StageHarness view={view} logic={train} background="bg-lab" config={config} {...more} />;

const animals = ['cow', 'horse', 'sheep', 'hen', 'duck', 'goat', 'lion', 'fish', 'butterfly', 'whale', 'crab', 'milk', 'apple', 'banana'];

export const Game = demo({});
export const Pictures = demo({ wagons: 'pictures', items: animals }, { resources: animals, background: 'bg-forest' });
/** Only the two harder tasks, at every level. */
const tasks = (task: string) => demo({ levels: { 1: { first: 2, last: 3, shed: 4, tasks: [task] }, 2: { first: 4, last: 4, tasks: [task] }, 3: { first: 6, last: 6, tasks: [task] } } });
export const Backwards = tasks('backwards');
export const Neighbours = tasks('neighbours');
/** The longest train and the fullest shed, and the shortest and the emptiest. */
const HUGE = { first: 7, last: 7, shed: 10, similar: true, tasks: ['same', 'neighbours'], rounds: 4 };
export const Extremes = demo({ levels: { 1: { first: 2, last: 2, shed: 3, rounds: 2 }, 2: HUGE, 3: HUGE } });
export const FewPictures = demo({ wagons: 'pictures', items: animals.slice(0, 4) }, { resources: animals });
