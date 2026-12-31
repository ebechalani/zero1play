import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-jigsaw', world: 'logic-lab', template: 'jigsaw', ages: [3, 10], skills: ['puzzles'],
    title: text('Jigsaw puzzle', 'Le puzzle', 'تَرْكِيبُ الصُّورَة'),
    resources: [],
  },
];

export default games;
