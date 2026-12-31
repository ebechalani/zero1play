import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-sums', world: 'number-kingdom', template: 'sums', ages: [6, 12], skills: ['mental-maths'],
    title: text('Quick sums', 'Calcul mental', 'الْحِسَابُ الذِّهْنِيّ'),
    resources: [],
  },
];

export default games;
