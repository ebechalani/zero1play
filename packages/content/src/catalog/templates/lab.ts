import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'lab', engineId: 'lab', group: 'science', preset: {},
    name: text('How does it work?', 'Comment ça marche ?', 'كَيْفَ يَعْمَلُ هٰذَا؟'),
    description: text('How does it work?', 'Comment ça marche ?', 'كيف يعمل هذا؟'),
  },
];

export default templates;
