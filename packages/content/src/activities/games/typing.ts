import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-typing', world: 'computer-island', template: 'typing', ages: [3, 12], skills: ['keyboard-letters'],
    title: text('The keyboard', 'Le clavier', 'لَوْحَةُ الْمَفَاتِيح'),
    resources: [],
  },
];

export default games;
