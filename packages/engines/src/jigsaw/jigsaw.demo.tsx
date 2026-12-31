import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { jigsaw } from './logic.ts';
import { view } from './view.ts';

const scenes = ['bg-farm', 'bg-beach', 'bg-space', 'bg-jungle', 'bg-city', 'bg-winter'];
const things = ['cow', 'lion', 'apple', 'owl', 'fish', 'pineapple'];

export const Game = () => <StageHarness view={view} logic={jigsaw} config={{ items: scenes }} background="bg-lab" />;
export const Things = () => <StageHarness view={view} logic={jigsaw} config={{ items: things }} background="bg-lab" />;
export const Slide = () => <StageHarness view={view} logic={jigsaw} config={{ items: scenes, mode: 'slide' }} background="bg-lab" />;
export const SlideThings = () => <StageHarness view={view} logic={jigsaw} config={{ items: things, mode: 'slide' }} background="bg-lab" />;
