import type { CORE_IDS } from '../ids.ts';
import { group, type Entry } from './define.ts';

/** Zero to twenty, in this order. */
const WORDS: Entry['words'][] = [
  ['zero', 'zéro', 'صِفْر'],
  ['one', 'un', 'وَاحِد'],
  ['two', 'deux', 'اِثْنَان'],
  ['three', 'trois', 'ثَلَاثَة'],
  ['four', 'quatre', 'أَرْبَعَة'],
  ['five', 'cinq', 'خَمْسَة'],
  ['six', 'six', 'سِتَّة'],
  ['seven', 'sept', 'سَبْعَة'],
  ['eight', 'huit', 'ثَمَانِيَة'],
  ['nine', 'neuf', 'تِسْعَة'],
  ['ten', 'dix', 'عَشَرَة'],
  ['eleven', 'onze', 'أَحَدَ عَشَر'],
  ['twelve', 'douze', 'اِثْنَا عَشَر'],
  ['thirteen', 'treize', 'ثَلَاثَةَ عَشَر'],
  ['fourteen', 'quatorze', 'أَرْبَعَةَ عَشَر'],
  ['fifteen', 'quinze', 'خَمْسَةَ عَشَر'],
  ['sixteen', 'seize', 'سِتَّةَ عَشَر'],
  ['seventeen', 'dix-sept', 'سَبْعَةَ عَشَر'],
  ['eighteen', 'dix-huit', 'ثَمَانِيَةَ عَشَر'],
  ['nineteen', 'dix-neuf', 'تِسْعَةَ عَشَر'],
  ['twenty', 'vingt', 'عِشْرُون'],
];

const entry = (words: Entry['words'], value: number): Entry => ({
  words,
  tags: [String(value), value % 2 === 0 ? 'even' : 'odd', ...(value < 10 ? ['digit'] : [])],
  difficulty: value <= 10 ? 1 : 2,
});

export default group<typeof CORE_IDS['numbers']>(
  { kind: 'number', category: 'numbers', tags: ['number', 'counting', 'maths'], worlds: ['number-kingdom'] },
  Object.fromEntries(WORDS.map((words, value) => [`number-${value}`, entry(words, value)])),
);
