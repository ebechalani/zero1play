import { demoFile, demoResource, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { listenSelect, type ListenConfig } from './logic.ts';
import { view } from './view.ts';

const THINGS = ['cow', 'horse', 'lion', 'elephant', 'butterfly', 'octopus', 'apple', 'banana', 'strawberry', 'watermelon', 'sun', 'star', 'rainbow', 'flower'];

const named = (id: string, en: string, fr: string, ar: string, image = `/art/objects/${id}.svg`) => demoResource({ id, name: { en, fr, ar }, image: demoFile(image) });
const loud = (id: string, en: string, fr: string, ar: string, sound = `/sounds/${id}.wav`) => ({ ...named(id, en, fr, ar), sounds: [demoFile(sound, { mime: 'audio/wav' })] });

/** Things that can be heard. */
const LOUD = [
  loud('drum', 'drum', 'tambour', 'طَبْلَةٌ'),
  loud('guitar', 'guitar', 'guitare', 'جِيتَارٌ'),
  loud('piano', 'piano', 'piano', 'بِيَانُو'),
  loud('trumpet', 'trumpet', 'trompette', 'بُوقٌ'),
  loud('car', 'car', 'voiture', 'سَيَّارَةٌ'),
  loud('train', 'train', 'train', 'قِطَارٌ'),
  loud('helicopter', 'helicopter', 'hélicoptère', 'مِرْوَحِيَّةٌ'),
  loud('bee', 'bee', 'abeille', 'نَحْلَةٌ'),
  loud('owl', 'owl', 'hibou', 'بُومَةٌ'),
  loud('frog', 'frog', 'grenouille', 'ضِفْدَعٌ'),
  loud('clock', 'clock', 'horloge', 'سَاعَةٌ'),
];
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
  named('drum', 'drum', 'tambour', 'طَبْلَة'),
];
/** One picture has lost its file, and one thing its sound. */
const LOST = [named('cow', 'cow', 'vache', 'بَقَرَة', '/art/objects/nowhere.svg'), 'horse', 'lion', 'sun', 'star', 'apple'];
const SILENT = [loud('drum', 'drum', 'tambour', 'طَبْلَةٌ', '/sounds/nowhere.wav'), loud('bee', 'bee', 'abeille', 'نَحْلَةٌ', '/sounds/nowhere.wav')];

type Levels = Partial<Record<1 | 2 | 3, Partial<ListenConfig['levels'][1]>>>;
/** The fewest and the most that a teacher can choose. */
const EXTREMES: Levels = { 1: { choices: 2 }, 2: { choices: 7 }, 3: { choices: 9 } };
/** Numbers in between. */
const OTHERS: Levels = { 1: { choices: 5 }, 2: { choices: 8 }, 3: { choices: 9, rounds: 20 } };

type Things = readonly (string | ReturnType<typeof named>)[];
const game = (config: Partial<Omit<ListenConfig, 'levels'>> & { levels?: Levels }, background: string, resources: Things = THINGS) => {
  const items = resources.map((resource) => (typeof resource === 'string' ? resource : resource.id));
  return () => <StageHarness view={view} logic={listenSelect} config={{ items, ...config }} resources={resources} background={background} />;
};

export const Names = game({}, 'bg-farm');
export const Sounds = game({ prompt: 'sound' }, 'bg-city', LOUD);
export const WithWord = game({ showWord: true }, 'bg-valley');

export const Extremes = game({ levels: EXTREMES }, 'bg-forest');
export const Others = game({ levels: OTHERS }, 'bg-beach');
export const LongWords = game({ showWord: true, levels: EXTREMES }, 'bg-winter', LONG);
export const LostPicture = game({ levels: EXTREMES }, 'bg-beach', LOST);
export const LostSounds = game({ prompt: 'sound' }, 'bg-lab', SILENT);
