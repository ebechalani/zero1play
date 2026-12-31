import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'quiz', engineId: 'quiz', group: 'language', preset: {},
    name: text('Question time', 'À toi de répondre', 'سُؤَالٌ وَجَوَاب'),
    description: text('Question time', 'À toi de répondre', 'سؤال وجواب'),
  },
];

export default templates;
