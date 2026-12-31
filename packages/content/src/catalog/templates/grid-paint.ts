import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'grid-paint', engineId: 'grid-paint', group: 'creative', preset: {},
    name: text('Colour the squares', 'Colorie les cases', 'لِنُلَوِّنِ الْمُرَبَّعَات'),
    description: text('Colour the squares', 'Colorie les cases', 'لنلون المربعات'),
  },
];

export default templates;
