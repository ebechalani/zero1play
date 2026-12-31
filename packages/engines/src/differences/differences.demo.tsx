// The real facts of the library decide who flies and who swims, so the demos use them.
import type { Resource } from '@zero1/core';
import { CORE_RESOURCES } from '@zero1/content/resources/index.ts';
import { demoFile, demoResource, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { differences } from './logic.ts';
import { view } from './view.ts';

const library = (ids: readonly string[]): Resource[] =>
  ids.flatMap((id) => {
    const seed = CORE_RESOURCES.find((one) => one.id === id);
    if (!seed) return [];
    const { ages, ...facts } = seed;
    return [demoResource({ ...facts, ageRange: ages, image: seed.rig ? null : demoFile(`/art/${seed.kind === 'background' ? 'backgrounds' : 'objects'}/${id}.svg`) } as Parameters<typeof demoResource>[0])];
  });

const demo = (things: readonly string[], places: readonly string[], config: object = {}, background = 'bg-lab') => () => (
  <StageHarness view={view} logic={differences} config={{ items: things, places, ...config }} resources={library([...things, ...places])} background={background} />
);

const FARM = ['cow', 'horse', 'sheep', 'hen', 'chick', 'duck', 'goat', 'rabbit', 'donkey', 'dog', 'cat', 'tractor', 'tree', 'house', 'flower', 'mushroom', 'butterfly', 'bee', 'cloud', 'kite', 'balloon', 'airplane'];
const SEA = ['fish', 'whale', 'octopus', 'turtle', 'crab', 'dolphin'];
const SPACE = ['rocket', 'planet', 'moon', 'star', 'telescope', 'earth', 'robot', 'antenna', 'drone'];
const WILD = ['lion', 'elephant', 'giraffe', 'monkey', 'zebra', 'tiger', 'crocodile', 'snake', 'frog', 'butterfly', 'parrot', 'bee', 'tree', 'mushroom', 'flower', 'tent'];

export const Game = demo(FARM, ['bg-farm']);
export const Sea = demo(SEA, ['bg-underwater']);
export const Space = demo(SPACE, ['bg-space'], {}, 'bg-cyber');
export const Detail = demo(WILD, ['bg-jungle', 'bg-desert', 'bg-valley'], { mode: 'detail', levels: { 1: { rounds: 5 }, 2: { rounds: 6 }, 3: { rounds: 7 } } });

/** As much as a teacher can ask for. */
const FULL = { things: 14, changes: 7, rounds: 6 };
export const Fullest = demo([...FARM, ...WILD], ['bg-kingdom', 'bg-city'], { levels: { 1: FULL, 2: FULL, 3: FULL } });
/** Three pictures without a scene. */
export const Fewest = demo(['cow', 'tree', 'balloon'], []);
export const FewestDetail = demo(['cow', 'tree', 'balloon'], [], { mode: 'detail' });

/** Pictures that are not there: nothing may wait for them for ever. */
const lost = ['cow', 'tree', 'balloon', 'dog'].map((id) => demoResource({ id, name: { en: id, fr: id, ar: id }, image: demoFile(`/art/objects/${id}-gone.svg`) }));
export const Missing = () => <StageHarness view={view} logic={differences} config={{ items: lost.map(({ id }) => id), levels: { 1: { changes: 5 } } }} resources={lost} />;
