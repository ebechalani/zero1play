import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'draughts', engineId: 'draughts', group: 'strategy', preset: {},
    name: text('Draughts', 'Le jeu de dames', 'الدَّامَة'),
    description: text('Draughts', 'Le jeu de dames', 'الدامة'),
  },
];

export default templates;
