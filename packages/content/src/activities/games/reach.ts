import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-reach', world: 'number-kingdom', template: 'reach', ages: [7, 12], skills: ['mental-maths'],
    title: text('Reach the number', 'Atteins le nombre', 'لِنَصِلْ إِلَى الْعَدَد'),
    resources: [],
  },
];

export default games;
