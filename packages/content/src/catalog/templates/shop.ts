import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'shop', engineId: 'shop', group: 'math', preset: {},
    name: text('The shop', 'Le magasin', 'الدُّكَّان'),
    description: text('The shop', 'Le magasin', 'الدكان'),
  },
];

export default templates;
