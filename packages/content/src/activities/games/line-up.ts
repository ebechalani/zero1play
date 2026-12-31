import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-line-up', world: 'game-garden', template: 'line-up', ages: [4, 12], skills: ['think-ahead'],
    title: text('Line them up', 'Aligne les pions', 'لِنَصُفَّ الْقِطَع'),
    resources: [],
  },
];

export default games;
