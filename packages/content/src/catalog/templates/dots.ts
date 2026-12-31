import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'dots', engineId: 'dots', group: 'math', preset: {},
    name: text('Join the dots', 'Relie les points', 'لِنَصِلْ بَيْنَ النِّقَاط'),
    description: text('Join the dots', 'Relie les points', 'لنصل بين النقاط'),
  },
];

export default templates;
