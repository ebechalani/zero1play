import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'where', engineId: 'where', group: 'language', preset: {},
    name: text('Where is it?', 'Où est-ce ?', 'أَيْنَ هُوَ؟'),
    description: text('Where is it?', 'Où est-ce ?', 'أين هو؟'),
  },
];

export default templates;
