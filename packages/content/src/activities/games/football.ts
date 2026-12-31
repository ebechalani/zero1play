import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'goal', world: 'game-garden', template: 'kick-the-ball', ages: [4, 8], skills: ['aim-and-steer'],
    title: text('Goal!', 'But !', 'هَدَف!'),
    resources: [],
  },
  {
    id: 'around-the-cones', world: 'game-garden', template: 'kick-the-ball', level: 2, ages: [6, 12], skills: ['aim-and-steer'],
    title: text('Around the cones', 'Entre les cônes', 'بَيْنَ الْأَقْمَاع'),
    resources: [],
    // Many cones, and a keeper who only watches: here it is the way that matters.
    preset: { levels: { 1: { toys: 2 }, 2: { toys: 5, way: 'watches' }, 3: { toys: 6 } } },
  },
  {
    id: 'you-shoot-i-catch', world: 'game-garden', template: 'goalkeeper-for-two', ages: [5, 12], skills: ['aim-and-steer', 'take-turns'],
    title: text('You shoot, I catch', 'Tu tires, j’arrête', 'تَسْدِيدٌ وَالْتِقَاط'),
    resources: [],
  },
];

export default games;
