import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'sow-and-harvest', world: 'game-garden', template: 'mancala', ages: [5, 9], skills: ['board-games', 'think-ahead'],
    title: text('Sow and harvest', 'Semer et récolter', 'نَزْرَعُ وَنَحْصُد'),
    resources: [],
  },
  {
    // The whole board from the beginning, also for somebody who goes back to the first level.
    id: 'the-seed-game', world: 'game-garden', template: 'mancala', ages: [7, 12], level: 2, skills: ['board-games', 'think-ahead', 'planning'],
    title: text('The seed game', 'Le jeu des graines', 'لُعْبَةُ الْبُذُور'),
    resources: [], preset: { levels: { 1: { cols: 6, rounds: 1 } } },
  },
  {
    id: 'counting-seeds', world: 'number-kingdom', template: 'mancala', ages: [6, 10], skills: ['count-to-10', 'think-ahead'],
    title: text('Counting seeds', 'Compter les graines', 'لِنَعُدَّ الْبُذُور'),
    resources: [], character: 'one', preset: { aloud: true },
  },
];

export default games;
