import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'odd-one-out', engineId: 'odd-one-out', group: 'logic', preset: {},
    name: text('Odd one out', 'Trouve l’intrus', 'الصُّورَةُ الْمُخْتَلِفَة'),
    description: text('Odd one out', 'Trouve l’intrus', 'الصورة المختلفة'),
  },
];

export default templates;
