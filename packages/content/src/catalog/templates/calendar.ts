import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'calendar', engineId: 'calendar', group: 'math', preset: {},
    name: text('The calendar', 'Le calendrier', 'التَّقْوِيم'),
    description: text('The calendar', 'Le calendrier', 'التقويم'),
  },
];

export default templates;
