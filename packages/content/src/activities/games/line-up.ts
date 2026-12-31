import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'three-in-a-row', world: 'game-garden', template: 'three-in-a-row', ages: [4, 9], skills: ['think-ahead'],
    title: text('Three in a row', 'Trois en ligne', 'ثَلَاثَةٌ فِي صَفّ'),
    resources: [],
  },
  {
    id: 'four-in-a-row', world: 'game-garden', template: 'four-in-a-row', ages: [6, 12], level: 2, mastery: true, skills: ['think-ahead', 'planning'],
    title: text('Four in a row', 'Quatre en ligne', 'أَرْبَعَةٌ فِي صَفّ'),
    resources: [],
  },
];

export default games;
