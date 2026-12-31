import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'mix', engineId: 'mix', group: 'science', preset: {},
    name: text('Mix the colours', 'Mélange les couleurs', 'لِنَمْزُجِ الْأَلْوَان'),
    description: text('Mix the colours', 'Mélange les couleurs', 'لنمزج الألوان'),
  },
];

export default templates;
