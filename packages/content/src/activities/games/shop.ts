import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-shop', world: 'life-city', template: 'shop', ages: [6, 12], skills: ['money'],
    title: text('The shop', 'Le magasin', 'الدُّكَّان'),
    resources: [],
  },
];

export default games;
