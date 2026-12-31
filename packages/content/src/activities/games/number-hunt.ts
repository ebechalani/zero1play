import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-number-hunt', world: 'number-kingdom', template: 'number-hunt', ages: [7, 12], skills: ['multiples'],
    title: text('Number hunt', 'Chasse aux nombres', 'صَيْدُ الْأَعْدَاد'),
    resources: [],
  },
];

export default games;
