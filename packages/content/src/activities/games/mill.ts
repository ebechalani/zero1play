import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-mill', world: 'game-garden', template: 'mill', ages: [6, 12], skills: ['board-games'],
    title: text('The mill', 'Le moulin', 'الطَّاحُونَة'),
    resources: [],
  },
];

export default games;
