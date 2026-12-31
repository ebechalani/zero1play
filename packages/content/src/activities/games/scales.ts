import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-scales', world: 'science-valley', template: 'scales', ages: [5, 12], skills: ['weighing'],
    title: text('The scales', 'La balance', 'الْمِيزَان'),
    resources: [],
  },
];

export default games;
