import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'tangram', engineId: 'tangram', group: 'logic', preset: {},
    name: text('Tangram', 'Le tangram', 'التَّانْغْرَام'),
    description: text('Tangram', 'Le tangram', 'التانغرام'),
  },
];

export default templates;
