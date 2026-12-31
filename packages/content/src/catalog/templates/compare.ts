import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'compare', engineId: 'compare', group: 'math', preset: {},
    name: text('More or less?', 'Plus ou moins ?', 'أَكْثَرُ أَمْ أَقَلّ؟'),
    description: text('More or less?', 'Plus ou moins ?', 'أكثر أم أقل؟'),
  },
];

export default templates;
