import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'train', engineId: 'train', group: 'logic', preset: {},
    name: text('Build the train', 'Le petit train', 'لِنُرَكِّبِ الْقِطَار'),
    description: text('Build the train', 'Le petit train', 'لنركب القطار'),
  },
];

export default templates;
