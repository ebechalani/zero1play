import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'clock', engineId: 'clock', group: 'math', preset: {},
    name: text('What time is it?', 'Quelle heure est-il ?', 'كَمِ السَّاعَة؟'),
    description: text('What time is it?', 'Quelle heure est-il ?', 'كم الساعة؟'),
  },
];

export default templates;
