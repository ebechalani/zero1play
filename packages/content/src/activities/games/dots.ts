import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-dots', world: 'number-kingdom', template: 'dots', ages: [4, 9], skills: ['number-order'],
    title: text('Join the dots', 'Relie les points', 'لِنَصِلْ بَيْنَ النِّقَاط'),
    resources: [],
  },
];

export default games;
