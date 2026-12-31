import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'maze', engineId: 'maze', group: 'coding', preset: {},
    name: text('The maze', 'Le labyrinthe', 'الْمَتَاهَة'),
    description: text('The maze', 'Le labyrinthe', 'المتاهة'),
  },
];

export default templates;
