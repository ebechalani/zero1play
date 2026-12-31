import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'a-star-from-dots', world: 'number-kingdom', template: 'join-the-next-dot', ages: [3, 5], skills: ['observation', 'mouse-click', 'mouse-move'],
    title: text('A star from dots', 'Une étoile en points', 'نَجْمَةٌ مِنَ النِّقَاط'),
    resources: [],
    preset: { first: 'star' },
    background: 'bg-space',
  },
  {
    id: 'dot-to-dot', world: 'number-kingdom', template: 'join-the-numbers', ages: [4, 8], skills: ['number-order', 'number-recognition', 'count-to-20'],
    title: text('Dot to dot', 'De point en point', 'مِنْ نُقْطَةٍ إِلَى نُقْطَة'),
    resources: [],
  },
  {
    id: 'count-in-steps', world: 'number-kingdom', template: 'join-in-steps', ages: [7, 11], skills: ['multiples', 'number-order', 'times-tables'],
    title: text('Count in steps', 'Compter par bonds', 'لِنَعُدَّ بِالْقَفْز'),
    resources: [],
  },
  {
    id: 'alphabet-dots', world: 'letter-forest', template: 'join-the-letters', ages: [5, 9], skills: ['alphabet-order', 'letter-recognition', 'capitals'],
    title: text('Alphabet dots', 'Les points de l’alphabet', 'نِقَاطُ حُرُوفِ الْهِجَاء'),
    resources: [],
  },
];

export default games;
