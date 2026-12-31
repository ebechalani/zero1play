import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-traffic', world: 'logic-lab', template: 'traffic', ages: [6, 12], skills: ['planning'],
    title: text('Traffic jam', 'L’embouteillage', 'زَحْمَةُ السَّيْر'),
    resources: [],
  },
];

export default games;
