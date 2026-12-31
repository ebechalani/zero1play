import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-crane', world: 'robotics-factory', template: 'crane', ages: [4, 10], skills: ['machines'],
    title: text('The crane', 'La grue', 'الرَّافِعَة'),
    resources: [],
  },
];

export default games;
