import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'last-marble', engineId: 'last-marble', group: 'strategy', preset: {},
    name: text('The last marble', 'La dernière bille', 'الْكُلَّةُ الْأَخِيرَة'),
    description: text('The last marble', 'La dernière bille', 'الكلة الأخيرة'),
  },
];

export default templates;
