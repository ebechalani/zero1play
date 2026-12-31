import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'sudoku', engineId: 'sudoku', group: 'logic', preset: {},
    name: text('Sudoku', 'Le sudoku', 'السُّودُوكُو'),
    description: text('Sudoku', 'Le sudoku', 'السودوكو'),
  },
];

export default templates;
