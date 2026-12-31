import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-discover', world: 'discovery-world', template: 'discover', ages: [4, 11], skills: ['animals-of-the-world'],
    title: text('Discover', 'Découvre', 'لِنَكْتَشِفْ'),
    resources: [],
  },
];

export default games;
