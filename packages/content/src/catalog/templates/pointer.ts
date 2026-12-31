import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'pointer', engineId: 'pointer', group: 'digital', preset: {},
    name: text('Touch and click', 'Touche et clique', 'لِنَلْمِسْ وَنَنْقُرْ'),
    description: text('Touch and click', 'Touche et clique', 'لنلمس وننقر'),
  },
];

export default templates;
