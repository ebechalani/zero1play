import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'tower', engineId: 'tower', group: 'logic', preset: {},
    name: text('The tower', 'La tour', 'الْبُرْج'),
    description: text('The tower', 'La tour', 'البرج'),
  },
];

export default templates;
