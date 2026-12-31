import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-draughts', world: 'game-garden', template: 'draughts', ages: [6, 12], skills: ['board-games'],
    title: text('Draughts', 'Le jeu de dames', 'الدَّامَة'),
    resources: [],
  },
];

export default games;
