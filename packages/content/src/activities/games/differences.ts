import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-differences', world: 'logic-lab', template: 'differences', ages: [4, 10], skills: ['observation'],
    title: text('Spot the difference', 'Le jeu des différences', 'لِنَجِدِ الْفُرُوق'),
    resources: [],
  },
];

export default games;
