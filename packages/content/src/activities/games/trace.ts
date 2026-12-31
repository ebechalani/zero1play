import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-trace', world: 'letter-forest', template: 'trace', ages: [3, 8], skills: ['letter-writing'],
    title: text('Trace the line', 'Suis le tracé', 'لِنَتْبَعِ الْخَطّ'),
    resources: [],
  },
];

export default games;
