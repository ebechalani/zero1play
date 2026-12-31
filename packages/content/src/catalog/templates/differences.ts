import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'differences', engineId: 'differences', group: 'logic', preset: {},
    name: text('Spot the difference', 'Le jeu des différences', 'لِنَجِدِ الْفُرُوق'),
    description: text('Spot the difference', 'Le jeu des différences', 'لنجد الفروق'),
  },
];

export default templates;
