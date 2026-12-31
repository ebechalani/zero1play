import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-secret-code', world: 'digital-heroes', template: 'secret-code', ages: [6, 12], skills: ['secret-codes'],
    title: text('Crack the code', 'Perce le code', 'لِنَكْشِفِ الرَّمْز'),
    resources: [],
  },
];

export default games;
