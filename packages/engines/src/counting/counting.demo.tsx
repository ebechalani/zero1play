import type { Resource } from '@zero1/core';
import { demoFile, demoResource, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { counting } from './logic.ts';
import { view } from './view.ts';

const OBJECTS = ['apple', 'duck', 'star', 'strawberry', 'fish', 'rocket', 'cow', 'butterfly', 'robot', 'banana'];

/** The same numbers on every level, for the extremes that a teacher can choose. */
const always = (min: number, max: number, choices = 4) => ({ 1: { min, max, choices, rounds: 5 }, 2: { min, max, choices, rounds: 5 }, 3: { min, max, choices, rounds: 5 } });

const demo = (config: object, background: string, resources?: readonly (string | Resource)[]) => () => (
  <StageHarness view={view} logic={counting} config={{ objects: OBJECTS, ...config }} background={background} resources={resources} />
);

export const Count = demo({ mode: 'count' }, 'bg-beach');
export const Rows = demo({ mode: 'count', layout: 'rows' }, 'bg-farm');
export const Dice = demo({ mode: 'count', layout: 'dice' }, 'bg-valley');
export const Collect = demo({ mode: 'collect' }, 'bg-farm');
export const Add = demo({ mode: 'add' }, 'bg-valley');
export const Subtract = demo({ mode: 'subtract' }, 'bg-forest');

/** The file of the picture is lost, and its name is long. */
const LOST = demoResource({
  id: 'lost',
  name: { en: 'Hot-air balloon', fr: 'Montgolfière multicolore', ar: 'مِنْطَادٌ مُلَوَّنٌ كَبِيرٌ' },
  image: demoFile('/art/objects/not-there.svg'),
});
export const Lost = demo({ mode: 'count', objects: ['lost'] }, 'bg-beach', [LOST]);
export const LostAdd = demo({ mode: 'add', objects: ['lost'] }, 'bg-valley', [LOST]);
export const LostCollect = demo({ mode: 'collect', objects: ['lost'] }, 'bg-beach', [LOST]);

export const Nothing = demo({ mode: 'count', levels: always(0, 1) }, 'bg-beach');
export const SubtractAll = demo({ mode: 'subtract', levels: always(0, 2) }, 'bg-forest');
export const Many = demo({ mode: 'count', levels: always(29, 30, 6) }, 'bg-beach');
export const CollectMany = demo({ mode: 'collect', levels: always(29, 30) }, 'bg-farm');
export const AddMany = demo({ mode: 'add', levels: always(29, 30, 6) }, 'bg-valley');
export const SubtractMany = demo({ mode: 'subtract', levels: always(29, 30, 6) }, 'bg-forest');
