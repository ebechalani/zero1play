import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'who-takes-the-last-one', world: 'game-garden', template: 'the-last-marble', ages: [5, 10], skills: ['think-ahead'],
    title: text('The sleepy marble', 'La bille endormie', 'الْكُلَّةُ النَّائِمَة'),
    resources: [],
  },
  {
    id: 'three-heaps-of-marbles', world: 'game-garden', template: 'three-heaps', ages: [8, 12], level: 2, skills: ['think-ahead', 'planning'],
    title: text('Three rows of marbles', 'Trois rangées de billes', 'ثَلَاثَةُ صُفُوفٍ مِنَ الْكُلَل'),
    resources: [],
  },
  {
    id: 'one-two-or-three', world: 'number-kingdom', template: 'the-golden-marble', ages: [5, 8], skills: ['think-ahead', 'subtraction-to-10'],
    title: text('One, two or three', 'Une, deux ou trois', 'وَاحِدَةٌ أَوِ اثْنَتَانِ أَوْ ثَلَاث'),
    resources: [],
    // The title promises three at most, also on the last level.
    preset: { levels: { 3: { most: 3 } } },
  },
];

export default games;
