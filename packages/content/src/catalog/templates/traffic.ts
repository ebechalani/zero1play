import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'traffic', engineId: 'traffic', group: 'logic', preset: {},
    name: text('Traffic jam', 'L’embouteillage', 'زَحْمَةُ السَّيْر'),
    description: text('Traffic jam', 'L’embouteillage', 'زحمة السير'),
  },
];

export default templates;
