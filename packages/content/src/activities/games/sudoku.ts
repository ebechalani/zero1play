import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-sudoku', world: 'logic-lab', template: 'sudoku', ages: [5, 12], skills: ['reasoning'],
    title: text('Sudoku', 'Le sudoku', 'السُّودُوكُو'),
    resources: [],
  },
];

export default games;
