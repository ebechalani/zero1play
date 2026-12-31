import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { shop } from './logic.ts';
import { view } from './view.ts';

const items = ['apple', 'banana', 'bread', 'ice-cream', 'ball', 'teddy-bear', 'kite', 'backpack', 'shoe', 'hat'];
const everywhere = (settings: object) => ({ 1: settings, 2: settings, 3: settings });
const demo = (config: object) => () => <StageHarness view={view} logic={shop} resources={items} config={{ items, ...config }} background="bg-city" />;

export const Game = demo({});
export const Change = demo({ mode: 'change' });
export const Basket = demo({ mode: 'basket' });
export const Spend = demo({ mode: 'basket', levels: { 1: { tasks: ['spend'] }, 2: { tasks: ['spend'] }, 3: { tasks: ['spend'] } } });
export const Play = demo({ levels: { 2: { money: 'play' }, 3: { money: 'play' } } });
export const Dollars = demo({ levels: { 1: { money: 'dollar' }, 2: { money: 'dollar', cents: true }, 3: { money: 'dollar' } } });
export const Pounds = demo({ levels: { 1: { money: 'lira' }, 2: { money: 'lira' }, 3: { money: 'lira' } } });
export const PoundsChange = demo({ mode: 'change', levels: { 1: { money: 'lira' }, 2: { money: 'lira' }, 3: { money: 'lira' } } });
/** The most that a teacher can wish for. */
export const Most = demo({ levels: everywhere({ money: 'dollar', cents: true, max: 100, pieces: 12, hasSum: true, few: true }) });
export const MostBasket = demo({ mode: 'basket', levels: everywhere({ money: 'lira', max: 100, goods: 6, hasSum: false, tasks: ['spend', 'one', 'total'] }) });
