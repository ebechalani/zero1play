import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'alphabet-flight', world: 'letter-forest', template: 'fly-through-the-alphabet', ages: [5, 9], skills: ['alphabet-order', 'letter-recognition'],
    title: text('Letters in the clouds', 'Des lettres dans les nuages', 'حُرُوفٌ فَوْقَ الْغُيُوم'),
    resources: [], background: 'bg-valley',
  },
  {
    id: 'balloon-numbers', world: 'number-kingdom', template: 'fly-through-the-numbers', ages: [4, 7], skills: ['number-order', 'number-recognition'],
    title: text('The number balloon', 'La montgolfière des nombres', 'مُنْطَادُ الْأَعْدَاد'),
    resources: [], preset: { levels: { 2: { craft: 'balloon' }, 3: { craft: 'balloon', highest: 50 } } }, background: 'bg-valley',
  },
  {
    id: 'flight-in-steps', world: 'number-kingdom', template: 'fly-in-steps', ages: [7, 11], skills: ['multiples', 'mental-maths'],
    title: text('Two by two through the sky', 'De deux en deux dans le ciel', 'نَطِيرُ اثْنَيْنِ اثْنَيْن'),
    resources: [], level: 2, background: 'bg-valley',
  },
];

export default games;
