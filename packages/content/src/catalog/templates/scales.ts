import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'scales', engineId: 'scales', group: 'math', preset: {},
    name: text('The scales', 'La balance', 'الْمِيزَان'),
    description: text('The scales', 'La balance', 'الميزان'),
  },
];

export default templates;
