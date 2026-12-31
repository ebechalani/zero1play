import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'mancala', engineId: 'mancala', group: 'strategy', preset: {},
    name: text('Mancala', 'L’awalé', 'الْمَنْقَلَة'),
    description: text('Mancala', 'L’awalé', 'المنقلة'),
  },
];

export default templates;
