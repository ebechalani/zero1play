import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-quiz', world: 'letter-forest', template: 'quiz', ages: [6, 12], skills: ['reading-words'],
    title: text('Question time', 'À toi de répondre', 'سُؤَالٌ وَجَوَاب'),
    resources: [],
  },
];

export default games;
