import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-train', world: 'logic-lab', template: 'train', ages: [4, 9], skills: ['visual-memory'],
    title: text('Build the train', 'Le petit train', 'لِنُرَكِّبِ الْقِطَار'),
    resources: [],
  },
];

export default games;
