import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-odd-one-out', world: 'logic-lab', template: 'odd-one-out', ages: [4, 8], skills: ['reasoning'],
    title: text('Odd one out', 'Trouve l’intrus', 'الصُّورَةُ الْمُخْتَلِفَة'),
    resources: [],
  },
];

export default games;
