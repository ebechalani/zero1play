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

/** Things that can be heard. */
const loud = (id: string, en: string, fr: string, ar: string) => ({ ...named(id, en, fr, ar), sounds: [demoFile(`/sounds/${id}.wav`, { mime: 'audio/wav' })] });
const LOUD = [
  loud('frog', 'frog', 'grenouille', 'ضِفْدَع'),
  loud('bee', 'bee', 'abeille', 'نَحْلَة'),
  loud('owl', 'owl', 'hibou', 'بُومَة'),
  loud('train', 'train', 'train', 'قِطَار'),
  loud('clock', 'clock', 'horloge', 'سَاعَة'),
  loud('chick', 'chick', 'poussin', 'صُوص'),
  loud('phone', 'phone', 'téléphone', 'هَاتِف'),
];

type Levels = Partial<Record<1 | 2 | 3, Partial<MemoryConfig['levels'][1]>>>;
const always = (pairs: number): Levels => ({ 1: { pairs, rounds: 1 }, 2: { pairs, rounds: 1 }, 3: { pairs, rounds: 1 } });

interface Look {
  background: string;
  things?: readonly (string | Resource)[];
  items?: string[];
  levels?: Levels;
  peek?: boolean;
  against?: MemoryConfig['against'];
  operation?: MemoryConfig['operation'];
  view?: Pick<EngineView<MemoryConfig, MemoryRound>, 'Stage'>;
}
const game = (pairing: MemoryConfig['pairing'], { background, things = THINGS, items = things.map((thing) => (typeof thing === 'string' ? thing : thing.id)), levels, peek, against, operation, view: other = view }: Look) => () =>
  <StageHarness view={other} logic={memory} config={{ pairing, items, levels, peek, against, operation }} resources={things} background={background} />;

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

/* The new kinds of pairs. */
export const Sounds = game('sounds', { background: 'bg-music', things: LOUD });
export const ManySounds = game('sounds', { background: 'bg-music', things: LOUD, levels: { 1: { pairs: 12 }, 2: { pairs: 12 }, 3: { pairs: 12 } } });
export const Letters = game('case', { background: 'bg-forest', things: [] });
export const ManyLetters = game('case', { background: 'bg-forest', things: [], levels: always(12) });
export const Quantity = game('quantity', { background: 'bg-farm' });
export const Balls = game('quantity', { background: 'bg-farm', things: [], levels: { 1: { pairs: 12, upTo: 12 }, 2: { pairs: 12, upTo: 15 }, 3: { pairs: 12, upTo: 20 } } });
export const Plus = game('sum', { background: 'bg-sky', things: [] });
export const Mixed = game('sum', { background: 'bg-sky', things: [], operation: 'mixed', levels: always(12) });

/* For two. */
export const WithFriend = game('same', { background: 'bg-park', against: 'friend' });
export const AgainstZero = game('same', { background: 'bg-park', against: 'zero' });
export const FewForTwo = game('same', { background: 'bg-park', against: 'zero', levels: always(2) });
export const ManyForTwo = game('same', { background: 'bg-park', against: 'friend', levels: always(12) });
export const SumsForTwo = game('sum', { background: 'bg-space', things: [], operation: 'mixed', against: 'zero' });
export const SoundsForTwo = game('sounds', { background: 'bg-music', things: LOUD, against: 'zero' });

/** A theme that is not among those of the demo library. */
const themed = (primary: string, pattern: Theme['pattern']) => ({
  Stage: (props: StageProps<MemoryConfig, MemoryRound>) => <view.Stage {...props} env={{ ...props.env, theme: { palette: { primary }, pattern } as Theme }} />,
});
export const Space = game('same', { background: 'bg-space', view: themed('#47249E', 'stars') });
