import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'mill', engineId: 'mill', group: 'strategy', preset: {},
    name: text('The mill', 'Le moulin', 'الطَّاحُونَة'),
    description: text('The mill', 'Le moulin', 'الطاحونة'),
  },
];

export default templates;
