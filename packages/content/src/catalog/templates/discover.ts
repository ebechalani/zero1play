import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'discover', engineId: 'discover', group: 'science', preset: {},
    name: text('Discover', 'Découvre', 'لِنَكْتَشِفْ'),
    description: text('Discover', 'Découvre', 'لنكتشف'),
  },
];

export default templates;
