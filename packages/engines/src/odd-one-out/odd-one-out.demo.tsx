import { demoFile, demoResource, StageHarness } from '@zero1/engine-sdk/harness.ts';
import { oddOneOut } from './logic.ts';
import { view } from './view.ts';

const PICTURES = ['cow', 'sheep', 'horse', 'lion', 'elephant', 'giraffe', 'fish', 'whale', 'dolphin', 'octopus', 'apple', 'strawberry', 'banana', 'lemon', 'pear', 'car', 'bus', 'train', 'boat', 'drum', 'guitar', 'trumpet'];

const loud = (id: string, category: string, en: string, fr: string, ar: string) => ({
  ...demoResource({ id, name: { en, fr, ar }, image: demoFile(`/art/objects/${id}.svg`) }),
  category,
  sounds: [demoFile(`/sounds/${id}.wav`, { mime: 'audio/wav' })],
});
const LOUD = [
  loud('drum', 'music', 'drum', 'tambour', 'طَبْلَة'), loud('guitar', 'music', 'guitar', 'guitare', 'جِيتَار'), loud('piano', 'music', 'piano', 'piano', 'بِيَانُو'), loud('trumpet', 'music', 'trumpet', 'trompette', 'بُوق'),
  loud('car', 'transport', 'car', 'voiture', 'سَيَّارَة'), loud('train', 'transport', 'train', 'train', 'قِطَار'), loud('helicopter', 'transport', 'helicopter', 'hélicoptère', 'مِرْوَحِيَّة'), loud('airplane', 'transport', 'airplane', 'avion', 'طَائِرَة'),
  loud('bee', 'animals', 'bee', 'abeille', 'نَحْلَة'), loud('owl', 'animals', 'owl', 'hibou', 'بُومَة'), loud('frog', 'animals', 'frog', 'grenouille', 'ضِفْدَع'), loud('chick', 'animals', 'chick', 'poussin', 'كَتْكُوت'),
];

const six = { 1: { things: 6 }, 2: { things: 6 }, 3: { things: 6 } };
const only = (...rules: string[]) => ({ 1: { rules }, 2: { rules }, 3: { rules } });

export const Pictures = () => <StageHarness view={view} logic={oddOneOut} config={{ items: PICTURES }} resources={PICTURES} background="bg-lab" />;
export const Figures = () => <StageHarness view={view} logic={oddOneOut} config={{ by: 'rule' }} background="bg-lab" />;
export const Sounds = () => <StageHarness view={view} logic={oddOneOut} config={{ by: 'sound', items: LOUD.map(({ id }) => id) }} resources={LOUD} background="bg-forest" />;
/** The most things that a teacher can choose. */
export const Six = () => <StageHarness view={view} logic={oddOneOut} config={{ by: 'rule', levels: six }} background="bg-beach" />;
export const SixPictures = () => <StageHarness view={view} logic={oddOneOut} config={{ items: PICTURES, levels: six }} resources={PICTURES} background="bg-beach" />;
/** A teacher's own mix: nobody else knows what they have in common. */
export const Strangers = () => <StageHarness view={view} logic={oddOneOut} config={{ items: ['car', 'cow', 'banana', 'drum'], others: ['fish', 'sun'] }} resources={[...PICTURES, 'sun']} background="bg-farm" />;
export const Mirrors = () => <StageHarness view={view} logic={oddOneOut} config={{ by: 'rule', levels: only('mirror', 'ten') }} background="bg-lab" />;
