import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'letters', engineId: 'letters', group: 'language', preset: {},
    name: text('Play with letters', 'Joue avec les lettres', 'لِنَلْعَبْ بِالْحُرُوف'),
    description: text('Play with letters', 'Joue avec les lettres', 'لنلعب بالحروف'),
  },
];

export default templates;
