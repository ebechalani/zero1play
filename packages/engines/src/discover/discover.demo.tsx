import { demoFile, demoResource, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { discover, type DiscoverConfig } from './logic.ts';
import { view } from './view.ts';

const FARM = ['cow', 'sheep', 'hen', 'horse', 'chick', 'duck', 'goat', 'rabbit', 'donkey', 'dog', 'cat', 'bee'];
const THINGS = ['apple', 'banana', 'strawberry', 'watermelon', 'cow', 'horse', 'lion', 'elephant', 'butterfly', 'octopus', 'sun', 'star', 'rainbow', 'flower'];
const noisy = (id: string, en: string, fr: string, ar: string) => demoResource({ id, kind: 'animal', name: { en, fr, ar }, image: demoFile(`/art/objects/${id}.svg`), sounds: [demoFile(`/sounds/${id}.wav`, { mime: 'audio/wav' })] });

const game = (config: Partial<Omit<DiscoverConfig, 'levels'>>, background: string, resources?: Parameters<typeof StageHarness>[0]['resources']) => () =>
  <StageHarness view={view} logic={discover} config={config} background={background} resources={resources} />;

export const Game = game({ topic: 'pictures', items: FARM }, 'bg-farm');
export const Planets = game({ topic: 'planets' }, 'bg-space');
export const Music = game({ topic: 'music' }, 'bg-desert');
export const Colours = game({ topic: 'colours' }, 'bg-studio');
export const Words = game({ topic: 'words', items: THINGS }, 'bg-forest');
export const TwoLanguages = game({ topic: 'words', items: THINGS, second: 'fr' }, 'bg-forest');
export const Sounds = game({ topic: 'pictures', items: ['bee', 'frog', 'owl', 'chick', 'cow'] }, 'bg-valley', [
  noisy('bee', 'bee', 'abeille', 'نَحْلَة'), noisy('frog', 'frog', 'grenouille', 'ضِفْدَع'), noisy('owl', 'owl', 'hibou', 'بُومَة'), noisy('chick', 'chick', 'poussin', 'صُوص'), 'cow',
]);
