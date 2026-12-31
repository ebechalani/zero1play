import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-last-marble', world: 'game-garden', template: 'last-marble', ages: [5, 12], skills: ['think-ahead'],
    title: text('The last marble', 'La dernière bille', 'الْكُلَّةُ الْأَخِيرَة'),
    resources: [],
  },
];

export default games;
