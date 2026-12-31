import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'columns', engineId: 'columns', group: 'math', preset: {},
    name: text('Sums in columns', 'Pose l’opération', 'الْحِسَابُ الْعَمُودِيّ'),
    description: text('Sums in columns', 'Pose l’opération', 'الحساب العمودي'),
  },
];

export default templates;
