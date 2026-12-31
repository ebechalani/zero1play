import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'secret-code', engineId: 'secret-code', group: 'logic', preset: {},
    name: text('Crack the code', 'Perce le code', 'لِنَكْشِفِ الرَّمْز'),
    description: text('Crack the code', 'Perce le code', 'لنكشف الرمز'),
  },
];

export default templates;
