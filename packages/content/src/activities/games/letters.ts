import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-letters', world: 'letter-forest', template: 'letters', ages: [5, 10], skills: ['spelling'],
    title: text('Play with letters', 'Joue avec les lettres', 'لِنَلْعَبْ بِالْحُرُوف'),
    resources: [],
  },
];

export default games;
