import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'crane', engineId: 'crane', group: 'coding', preset: {},
    name: text('The crane', 'La grue', 'الرَّافِعَة'),
    description: text('The crane', 'La grue', 'الرافعة'),
  },
];

export default templates;
