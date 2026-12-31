import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'trace', engineId: 'trace', group: 'language', preset: {},
    name: text('Trace the line', 'Suis le tracé', 'لِنَتْبَعِ الْخَطّ'),
    description: text('Trace the line', 'Suis le tracé', 'لنتبع الخط'),
  },
];

export default templates;
