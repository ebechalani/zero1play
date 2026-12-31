import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'map', engineId: 'map', group: 'science', preset: {},
    name: text('On the map', 'Sur la carte', 'عَلَى الْخَرِيطَة'),
    description: text('On the map', 'Sur la carte', 'على الخريطة'),
  },
];

export default templates;
