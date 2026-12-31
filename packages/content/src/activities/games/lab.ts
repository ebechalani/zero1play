import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-lab', world: 'science-valley', template: 'lab', ages: [5, 12], skills: ['energy'],
    title: text('How does it work?', 'Comment ça marche ?', 'كَيْفَ يَعْمَلُ هٰذَا؟'),
    resources: [],
  },
];

export default games;
