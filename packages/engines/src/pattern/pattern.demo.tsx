import { demoFile, demoResource, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { pattern, type PatternConfig } from './logic.ts';
import { view } from './view.ts';

const THINGS = ['apple', 'banana', 'cow', 'star', 'butterfly', 'flower', 'fish', 'sun'];

const named = (id: string, en: string, fr: string, ar: string, image = `/art/objects/${id}.svg`) => demoResource({ id, name: { en, fr, ar }, image: demoFile(image) });

/** The longest names of the library. */
const LONG = [
  named('gingerbread', 'Gingerbread man', 'Bonhomme en pain d’épices', 'كَعْكَةُ زَنْجَبِيلٍ'),
  named('stocking', 'Christmas stocking', 'Chaussette de Noël', 'جَوْرَبُ الْمِيلَادِ'),
  named('globe', 'Globe', 'Globe terrestre', 'مُجَسَّمُ الْكُرَةِ الْأَرْضِيَّةِ'),
  named('flag-uae', 'United Arab Emirates', 'Émirats arabes unis', 'اَلْإِمَارَاتُ'),
  named('alien', 'Alien', 'Extraterrestre', 'كَائِنٌ فَضَائِيٌّ'),
  named('light-bulb', 'Light bulb', 'Ampoule', 'مِصْبَاحٌ كَهْرَبَائِيٌّ'),
];
/** One picture has lost its file. */
const LOST = [named('cow', 'Cow', 'Vache', 'بَقَرَةٌ', '/art/objects/nowhere.svg'), 'horse', 'lion'];

type Level = PatternConfig['levels'][1];
/** The shortest and the longest row that a teacher can ask for, and one in between. */
const EXTREMES: Record<1 | 2 | 3, Partial<Level>> = {
  1: { types: ['AB'], gaps: 1, choices: 2 },
  2: { types: ['ABC'], gaps: 3, choices: 5 },
  3: { types: ['ABCD'], gaps: 4, choices: 5 },
};

const game = (mode: PatternConfig['mode'], background: string, resources: readonly (string | ReturnType<typeof named>)[] = THINGS, levels?: Partial<Record<1 | 2 | 3, Partial<Level>>>) => {
  const items = resources.map((resource) => (typeof resource === 'string' ? resource : resource.id));
  return () => <StageHarness view={view} logic={pattern} config={{ mode, items, levels }} resources={resources} background={background} />;
};

export const Game = game('continue', 'bg-lab');
export const Missing = game('missing', 'bg-forest');
export const Extremes = game('continue', 'bg-valley', THINGS, EXTREMES);
export const MissingExtremes = game('missing', 'bg-beach', THINGS, EXTREMES);
export const LongWords = game('continue', 'bg-classroom', LONG, EXTREMES);
export const LostPicture = game('missing', 'bg-beach', LOST);
