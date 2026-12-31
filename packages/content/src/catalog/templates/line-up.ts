import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'line-up', engineId: 'line-up', group: 'strategy', preset: {},
    name: text('Line them up', 'Aligne les pions', 'لِنَصُفَّ الْقِطَع'),
    description: text('Line them up', 'Aligne les pions', 'لنصف القطع'),
  },
];

export default templates;
