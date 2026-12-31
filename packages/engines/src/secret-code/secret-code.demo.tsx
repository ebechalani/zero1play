import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { secretCode } from './logic.ts';
import { view } from './view.ts';

const items = ['cat', 'star', 'owl'];

export const Game = () => <StageHarness view={view} logic={secretCode} config={{ items }} resources={items} background="bg-cyber" />;
export const Treasure = () => <StageHarness view={view} logic={secretCode} config={{}} background="bg-lab" />;
export const Clever = () => <StageHarness view={view} logic={secretCode} config={{ levels: { 1: { tells: 'count', places: 3 }, 2: { tells: 'count' }, 3: { repeats: true } } }} background="bg-lab" />;
export const Largest = () => <StageHarness view={view} logic={secretCode} config={{ levels: { 1: { places: 5, signs: 8 }, 2: { places: 5, signs: 8 }, 3: { places: 5, signs: 8, repeats: true } } }} background="bg-lab" />;
export const NumberGame = () => <StageHarness view={view} logic={secretCode} config={{ mode: 'number' }} background="bg-kingdom" />;
