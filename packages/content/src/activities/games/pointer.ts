import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-pointer', world: 'computer-island', template: 'pointer', ages: [3, 8], skills: ['mouse-click'],
    title: text('Touch and click', 'Touche et clique', 'لِنَلْمِسْ وَنَنْقُرْ'),
    resources: [],
  },
];

export default games;
