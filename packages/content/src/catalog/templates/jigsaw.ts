import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'jigsaw', engineId: 'jigsaw', group: 'logic', preset: {},
    name: text('Jigsaw puzzle', 'Le puzzle', 'تَرْكِيبُ الصُّورَة'),
    description: text('Jigsaw puzzle', 'Le puzzle', 'تركيب الصورة'),
  },
];

export default templates;
