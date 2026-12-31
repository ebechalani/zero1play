import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'reach', engineId: 'reach', group: 'math', preset: {},
    name: text('Reach the number', 'Atteins le nombre', 'لِنَصِلْ إِلَى الْعَدَد'),
    description: text('Reach the number', 'Atteins le nombre', 'لنصل إلى العدد'),
  },
];

export default templates;
