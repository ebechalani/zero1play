import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-compare', world: 'number-kingdom', template: 'compare', ages: [5, 10], skills: ['compare-quantities'],
    title: text('More or less?', 'Plus ou moins ?', 'أَكْثَرُ أَمْ أَقَلّ؟'),
    resources: [],
  },
];

export default games;
