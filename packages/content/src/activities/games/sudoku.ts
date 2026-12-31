import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'fruit-sudoku', world: 'logic-lab', template: 'picture-sudoku', ages: [5, 8], skills: ['reasoning', 'observation'],
    title: text('Fruit sudoku', 'Le sudoku des fruits', 'سُودُوكُو الْفَوَاكِه'),
    resources: ['apple', 'banana', 'grapes', 'strawberry', 'pear', 'watermelon', 'pineapple', 'cherry'],
  },
  {
    id: 'shape-sudoku', world: 'logic-lab', template: 'picture-sudoku', ages: [6, 9], skills: ['reasoning', 'shapes'],
    title: text('Shape sudoku', 'Le sudoku des formes', 'سُودُوكُو الْأَشْكَال'),
    resources: [],
    preset: { signs: 'shapes' },
  },
  {
    id: 'the-number-square', world: 'logic-lab', template: 'number-sudoku', ages: [7, 12], skills: ['reasoning'],
    title: text('The number square', 'Le carré des nombres', 'مُرَبَّعُ الْأَعْدَاد'),
    resources: [],
  },
  {
    id: 'secret-sums', world: 'logic-lab', template: 'sudoku-with-cages', ages: [9, 12], skills: ['reasoning', 'mental-maths'],
    title: text('Secret sums', 'Les calculs secrets', 'حِسَابَاتٌ سِرِّيَّة'),
    resources: [],
  },
];

export default games;
