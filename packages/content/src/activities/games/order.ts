import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'number-parade', world: 'number-kingdom', template: 'numbers-in-order', ages: [5, 9], skills: ['number-order'],
    title: text('Number parade', 'Le train des nombres', 'قِطَارُ الْأَعْدَاد'),
    resources: [],
  },
  {
    id: 'letters-in-a-row', world: 'letter-forest', template: 'letters-in-order', ages: [5, 8], skills: ['alphabet-order'],
    title: text('Letters in a row', 'La chenille des lettres', 'يَرَقَةُ الْحُرُوف'),
    resources: [],
  },
  {
    id: 'words-in-a-row', world: 'letter-forest', template: 'make-a-sentence', ages: [6, 11], skills: ['sentences'],
    title: text('Words in a row', 'Des mots qui se suivent', 'كَلِمَاتٌ تَصِيرُ جُمْلَة'),
    resources: [],
  },
  {
    id: 'what-comes-first', world: 'life-city', template: 'tell-the-story', ages: [4, 9], skills: ['daily-life'],
    title: text('What comes first?', 'Qu’est-ce qui vient d’abord ?', 'مَاذَا يَأْتِي أَوَّلًا؟'),
    resources: [],
  },
  {
    id: 'the-boy-who-read-with-his-fingers', world: 'discovery-world', template: 'long-ago', ages: [8, 12], skills: ['history'],
    title: text('The boy who read with his fingers', 'Le garçon qui lisait avec ses doigts', 'الْوَلَدُ الَّذِي قَرَأَ بِأَصَابِعِه'),
    // The boy of the title comes first.
    preset: { histories: ['braille', 'messages', 'travel', 'space'] }, rules: { rounds: 4, shuffle: false },
    resources: [],
  },
];

export default games;
