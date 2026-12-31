import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'sums', engineId: 'sums', group: 'math', preset: {},
    name: text('Quick sums', 'Calcul mental', 'الْحِسَابُ الذِّهْنِيّ'),
    description: text('Quick sums', 'Calcul mental', 'الحساب الذهني'),
  },
];

export default templates;
