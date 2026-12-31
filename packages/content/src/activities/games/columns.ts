import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-columns', world: 'number-kingdom', template: 'columns', ages: [7, 12], skills: ['written-sums'],
    title: text('Sums in columns', 'Pose l’opération', 'الْحِسَابُ الْعَمُودِيّ'),
    resources: [],
  },
];

export default games;
