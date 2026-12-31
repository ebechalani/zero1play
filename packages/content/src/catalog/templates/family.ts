import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'family', engineId: 'family', group: 'language', preset: {},
    name: text('The family tree', 'L’arbre de la famille', 'شَجَرَةُ الْعَائِلَة'),
    description: text('The family tree', 'L’arbre de la famille', 'شجرة العائلة'),
  },
];

export default templates;
