import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-tower', world: 'logic-lab', template: 'tower', ages: [5, 12], skills: ['planning'],
    title: text('The tower', 'La tour', 'الْبُرْج'),
    resources: [],
  },
];

export default games;
