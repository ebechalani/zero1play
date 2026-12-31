import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'chess', engineId: 'chess', group: 'strategy', preset: {},
    name: text('Chess', 'Les échecs', 'الشِّطْرَنْج'),
    description: text('Chess', 'Les échecs', 'الشطرنج'),
  },
];

export default templates;
