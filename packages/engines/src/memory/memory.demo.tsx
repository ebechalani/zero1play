import type { Resource, Theme } from '@zero1/core';
import type { EngineView, StageProps } from '@zero1/engine-sdk';
import { demoFile, demoResource, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { memory, type MemoryConfig, type MemoryRound } from './logic.ts';
import { view } from './view.ts';

const THINGS = ['cow', 'apple', 'robot', 'sun', 'lion', 'butterfly', 'strawberry', 'rainbow', 'fish', 'elephant', 'banana', 'owl', 'watermelon', 'rocket'];

const named = (id: string, en: string, fr: string, ar: string, image = `/art/objects/${id}.svg`) => demoResource({ id, name: { en, fr, ar }, image: demoFile(image) });

/** The longest names of the library. */
const LONG = [
  named('gingerbread', 'gingerbread man', 'bonhomme en pain d’épices', 'كَعْكَةُ زَنْجَبِيل'),
  named('globe', 'globe', 'globe terrestre', 'مُجَسَّمُ الْكُرَةِ الْأَرْضِيَّة'),
  named('thermometer', 'thermometer', 'thermomètre', 'مِيزَانُ حَرَارَة'),
  named('alien', 'alien', 'extraterrestre', 'كَائِنٌ فَضَائِيّ'),
  named('screwdriver', 'screwdriver', 'tournevis', 'مِفَكّ'),
  named('light-bulb', 'light bulb', 'ampoule', 'مِصْبَاحٌ كَهْرَبَائِيّ'),
  named('speaker', 'speaker', 'haut-parleur', 'مُكَبِّرُ صَوْت'),
  named('eggplant', 'eggplant', 'aubergine', 'بَاذِنْجَانَة'),
];
/** One picture has lost its file, and one is not in the library at all. */
const LOST = [named('cow', 'cow', 'vache', 'بَقَرَة', '/art/objects/nowhere.svg'), 'sun'];

type Levels = Partial<MemoryConfig['levels']>;
const always = (pairs: number): Levels => ({ 1: { pairs, rounds: 1 }, 2: { pairs, rounds: 1 }, 3: { pairs, rounds: 1 } });

interface Look {
  background: string;
  things?: readonly (string | Resource)[];
  items?: string[];
  levels?: Levels;
  peek?: boolean;
  view?: Pick<EngineView<MemoryConfig, MemoryRound>, 'Stage'>;
}
const game = (pairing: MemoryConfig['pairing'], { background, things = THINGS, items = things.map((thing) => (typeof thing === 'string' ? thing : thing.id)), levels, peek, view: other = view }: Look) => () =>
  <StageHarness view={other} logic={memory} config={{ pairing, items, levels, peek }} resources={things} background={background} />;

/** Nobody can tell their shadows apart. */
const ALIKE = [named('flag-france', 'France', 'France', 'فَرَنْسَا'), named('flag-italy', 'Italy', 'Italie', 'إِيطَالِيَا'), 'sun'];

/* The three templates. */
export const Pictures = game('same', { background: 'bg-beach' });
export const Shadows = game('shadow', { background: 'bg-forest' });
export const Words = game('word', { background: 'bg-valley' });

/* The fewest cards, without a look at the start. The most cards, and the longest words. */
export const ShadowsAlike = game('shadow', { background: 'bg-farm', things: ALIKE, peek: false });
export const Few = game('shadow', { background: 'bg-farm', levels: always(2), peek: false });
export const Many = game('same', { background: 'bg-jungle', levels: always(12) });
export const ManyWords = game('word', { background: 'bg-valley', levels: always(12) });
export const LongWords = game('word', { background: 'bg-classroom', things: LONG });
/* With `&words=1` they stand below the pictures. */
export const LongNames = game('same', { background: 'bg-classroom', things: LONG });

export const Nothing = game('word', { background: 'bg-winter', things: LOST, items: ['cow', 'sun', 'unicorn'] });

/** A theme that is not among those of the demo library. */
const themed = (primary: string, pattern: Theme['pattern']) => ({
  Stage: (props: StageProps<MemoryConfig, MemoryRound>) => <view.Stage {...props} env={{ ...props.env, theme: { palette: { primary }, pattern } as Theme }} />,
});
export const Space = game('same', { background: 'bg-space', view: themed('#47249E', 'stars') });
