import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'music', engineId: 'music', group: 'creative', preset: {},
    name: text('Make music', 'Joue de la musique', 'لِنَعْزِفِ الْمُوسِيقَى'),
    description: text('Make music', 'Joue de la musique', 'لنعزف الموسيقى'),
  },
];

export default templates;
