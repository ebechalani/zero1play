import { demoFile, demoResource, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { matchWords, type WordsConfig } from './logic.ts';
import { view } from './view.ts';

const THINGS = ['cow', 'horse', 'lion', 'elephant', 'butterfly', 'octopus', 'apple', 'banana', 'strawberry', 'watermelon', 'sun', 'star', 'rainbow', 'flower'];

const named = (id: string, en: string, fr: string, ar: string, image = `/art/objects/${id}.svg`) => demoResource({ id, name: { en, fr, ar }, image: demoFile(image) });

/** The longest names of the library. */
const LONG = [
  named('gingerbread', 'gingerbread man', "bonhomme en pain d'épices", 'كَعْكَةُ زَنْجَبِيل'),
  named('stocking', 'Christmas stocking', 'chaussette de Noël', 'جَوْرَبُ الْمِيلَاد'),
  named('globe', 'globe', 'globe terrestre', 'مُجَسَّمُ الْكُرَةِ الْأَرْضِيَّة'),
  named('flag-uae', 'United Arab Emirates', 'Émirats arabes unis', 'الْإِمَارَات'),
  named('flag-usa', 'United States', 'États-Unis', 'الْوِلَايَاتُ الْمُتَّحِدَة'),
  named('light-bulb', 'light bulb', 'ampoule', 'مِصْبَاحٌ كَهْرَبَائِيّ'),
  named('alien', 'alien', 'extraterrestre', 'كَائِنٌ فَضَائِيّ'),
  named('speaker', 'speaker', 'haut-parleur', 'مُكَبِّرُ صَوْت'),
];
/** One picture has lost its file. */
const LOST = [named('cow', 'cow', 'vache', 'بَقَرَة', '/art/objects/nowhere.svg'), 'horse', 'lion', 'sun', 'star', 'apple'];

type Levels = Partial<Record<1 | 2 | 3, Partial<WordsConfig['levels'][1]>>>;
/** The fewest and the most that a teacher can choose, and the usual number in between. */
const EXTREMES: Levels = { 1: { choices: 2, rounds: 6 }, 2: { choices: 4, rounds: 6 }, 3: { choices: 6, rounds: 6 } };

const game = (mode: WordsConfig['mode'], background: string, resources: readonly (string | ReturnType<typeof named>)[] = THINGS, levels?: Levels) => {
  const items = resources.map((resource) => (typeof resource === 'string' ? resource : resource.id));
  return () => <StageHarness view={view} logic={matchWords} config={{ mode, items, levels }} resources={resources} background={background} />;
};

export const FindTheWord = game('picture-to-word', 'bg-forest');
export const FindThePicture = game('word-to-picture', 'bg-valley');
export const Connect = game('connect', 'bg-classroom');

export const FindTheLongWord = game('picture-to-word', 'bg-forest', LONG, EXTREMES);
export const FindTheLongPicture = game('word-to-picture', 'bg-valley', LONG, EXTREMES);
export const ConnectLong = game('connect', 'bg-classroom', LONG, { ...EXTREMES, 1: { choices: 2 } });

export const FindTheWordOfNothing = game('picture-to-word', 'bg-beach', LOST, EXTREMES);
export const ConnectNothing = game('connect', 'bg-beach', LOST);
