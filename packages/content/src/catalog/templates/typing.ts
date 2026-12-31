import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'typing', engineId: 'typing', group: 'digital', preset: {},
    name: text('The keyboard', 'Le clavier', 'لَوْحَةُ الْمَفَاتِيح'),
    description: text('The keyboard', 'Le clavier', 'لوحة المفاتيح'),
  },
];

export default templates;
