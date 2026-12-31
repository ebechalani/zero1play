import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { crane } from './logic.ts';
import { view } from './view.ts';

type Demo = Parameters<typeof StageHarness>[0];
const demo = (config: { items: string[]; levels?: object }, more: Partial<Demo> = {}) => () => <StageHarness view={view} logic={crane} background="bg-factory" config={config} resources={config.items} {...more} />;

const items = ['gear', 'rocket', 'robot', 'light-bulb', 'ball', 'car', 'apple', 'flower', 'drum', 'house'];

export const Game = demo({ items });
/** The largest yard and the most of everything. */
const HUGE = { cols: 6, rows: 4, things: 8, posts: 6, rounds: 3 };
export const Biggest = demo({ items, levels: { 1: { ...HUGE, posts: 0 }, 2: HUGE, 3: { ...HUGE, lines: false } } });
export const Farm = demo({ items: ['cow', 'hen', 'sheep', 'duck', 'horse', 'goat', 'rabbit'] }, { background: 'bg-farm' });
