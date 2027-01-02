import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-tilting-garden', world: 'game-garden', template: 'roll-the-ball', ages: [5, 9], skills: ['aim-and-steer', 'finding-ways'],
    title: text('The tilting garden', 'Le jardin penché', 'الْحَدِيقَةُ الْمَائِلَة'),
    resources: [],
    preset: { levels: { 1: { rounds: 4 }, 2: { rounds: 5 }, 3: { rounds: 5 } } },
  },
  {
    id: 'mind-the-holes', world: 'game-garden', template: 'roll-the-ball', level: 2, ages: [7, 12], skills: ['aim-and-steer', 'think-ahead'],
    title: text('Mind the holes!', 'Attention aux trous !', 'لِنَحْذَرِ الْحُفَر!'),
    resources: [],
    // Holes from the first level on, and always another game than in `the-tilting-garden`: first a slow ball, then a faster one.
    preset: { levels: { 1: { boards: 'holes', rounds: 4 }, 2: { boards: 'holes', rounds: 5, pace: 'lively' }, 3: { boards: 'tricks', rounds: 5, pace: 'lively' } } },
  },
  {
    id: 'roll-to-ten', world: 'number-kingdom', template: 'roll-in-order', ages: [5, 9], skills: ['number-order', 'count-to-10', 'aim-and-steer'],
    title: text('Roll to ten', 'Roule jusqu’à dix', 'نُدَحْرِجُ حَتَّى عَشَرَة'),
    resources: [],
    preset: { levels: { 2: { rounds: 3, count: 10 }, 3: { rounds: 3, count: 10, counting: ['back', 'one'] } } },
  },
];

export default games;
