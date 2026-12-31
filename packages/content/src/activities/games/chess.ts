import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-chess', world: 'game-garden', template: 'chess', ages: [7, 12], skills: ['board-games'],
    title: text('Chess', 'Les échecs', 'الشِّطْرَنْج'),
    resources: [],
  },
];

export default games;
