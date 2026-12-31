import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { pointer, type PointerConfig } from './logic.ts';
import { view } from './view.ts';

const ANIMALS = ['duck', 'butterfly', 'frog', 'cat', 'bee', 'rabbit', 'dog', 'parrot', 'snail', 'fish'];
const FAMILIES = ['cow', 'sheep', 'horse', 'hen', 'apple', 'banana', 'strawberry', 'pear', 'orange'];
const play = (config: Partial<PointerConfig>, background: string) => () => <StageHarness view={view} logic={pointer} config={config} background={background} />;

export const Touch = play({ mode: 'touch', items: ANIMALS }, 'bg-farm');
export const Wipe = play({ mode: 'wipe', items: ANIMALS }, 'bg-forest');
export const Foam = play({ mode: 'wipe', items: ANIMALS, blanket: 'bubbles' }, 'bg-studio');
export const Tap = play({ mode: 'tap', items: ANIMALS, blanket: 'snow' }, 'bg-winter');
export const Double = play({ mode: 'double', items: ANIMALS, blanket: 'doors' }, 'bg-beach');
export const Sides = play({ mode: 'sides', items: FAMILIES }, 'bg-beach');
export const Zoom = play({ mode: 'zoom', items: ['ladybug', 'bee', 'strawberry', 'cherry', 'snail', 'apple', 'butterfly', 'lemon'] }, 'bg-beach');
export const Hands = play({ mode: 'both-hands' }, 'bg-valley');
