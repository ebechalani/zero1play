import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-maze', world: 'code-planet', template: 'maze', ages: [4, 12], skills: ['finding-ways'],
    title: text('The maze', 'Le labyrinthe', 'الْمَتَاهَة'),
    resources: [],
  },
];

export default games;
