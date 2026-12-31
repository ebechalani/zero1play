import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'share', engineId: 'share', group: 'math', preset: {},
    name: text('Share fairly', 'Partage équitable', 'لِنَتَقَاسَمْ بِالتَّسَاوِي'),
    description: text('Share fairly', 'Partage équitable', 'لنتقاسم بالتساوي'),
  },
];

export default templates;
