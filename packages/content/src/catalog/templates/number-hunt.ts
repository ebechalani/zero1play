import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'number-hunt', engineId: 'number-hunt', group: 'math', preset: {},
    name: text('Number hunt', 'Chasse aux nombres', 'صَيْدُ الْأَعْدَاد'),
    description: text('Number hunt', 'Chasse aux nombres', 'صيد الأعداد'),
  },
];

export default templates;
