import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

/** Things whose names are short in at least two of our languages. */
const SHORT_NAMES = [
  'sun', 'moon', 'star', 'rain', 'tree', 'cat', 'dog', 'lion', 'bear', 'tiger', 'horse', 'sheep', 'bread', 'milk', 'honey',
  'house', 'bed', 'key', 'boat', 'bus', 'train', 'book', 'ball', 'soap', 'eye', 'hand', 'foot', 'mouse', 'robot', 'wheel',
];

const games: ActivitySeed[] = [
  {
    id: 'zero-and-one-lamps', world: 'digital-heroes', template: 'light-the-lamps', ages: [6, 12], skills: ['secret-codes'],
    title: text('Zero and One’s lamps', 'Les lampes de Zéro et Un', 'مَصَابِيحُ صِفْرٍ وَوَاحِد'),
    resources: [],
  },
  {
    id: 'dots-you-can-read', world: 'digital-heroes', template: 'read-with-fingers', ages: [6, 12], skills: ['secret-codes'],
    title: text('Dots you can read', 'Des points à lire', 'نِقَاطٌ نَقْرَؤُهَا'),
    resources: SHORT_NAMES,
  },
  {
    id: 'the-telegraph', world: 'digital-heroes', template: 'short-and-long', ages: [7, 12], skills: ['secret-codes'],
    title: text('The telegraph', 'Le télégraphe', 'التِّلِغْرَاف'),
    resources: SHORT_NAMES,
  },
  {
    id: 'numbers-of-the-romans', world: 'number-kingdom', template: 'roman-numerals', ages: [8, 12], skills: ['number-recognition'],
    title: text('Numbers of the Romans', 'Les nombres des Romains', 'أَعْدَادُ الرُّومَان'),
    resources: [],
  },
];

export default games;
