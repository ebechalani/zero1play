import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'map-colors', engineId: 'map-colors', group: 'logic', preset: {},
    name: text('Colour the map', 'Colorie la carte', 'لِنُلَوِّنِ الْخَرِيطَة'),
    description: text('Colour the map', 'Colorie la carte', 'لنلون الخريطة'),
  },
];

export default templates;
