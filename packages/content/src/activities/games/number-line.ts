import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-number-line', world: 'number-kingdom', template: 'number-line', ages: [5, 11], skills: ['number-line'],
    title: text('On the number line', 'Sur la droite des nombres', 'عَلَى خَطِّ الْأَعْدَاد'),
    resources: [],
  },
];

export default games;
