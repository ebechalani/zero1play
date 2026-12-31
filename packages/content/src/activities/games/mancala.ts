import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-mancala', world: 'game-garden', template: 'mancala', ages: [6, 12], skills: ['board-games'],
    title: text('Mancala', 'L’awalé', 'الْمَنْقَلَة'),
    resources: [],
  },
];

export default games;
