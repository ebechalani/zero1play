import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'fractions', engineId: 'fractions', group: 'math', preset: {},
    name: text('Fractions', 'Les fractions', 'الْكُسُور'),
    description: text('Fractions', 'Les fractions', 'الكسور'),
  },
];

export default templates;
