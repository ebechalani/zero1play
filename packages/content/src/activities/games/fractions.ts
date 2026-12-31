import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-fractions', world: 'number-kingdom', template: 'fractions', ages: [7, 12], skills: ['fractions'],
    title: text('Fractions', 'Les fractions', 'الْكُسُور'),
    resources: [],
  },
];

export default games;
