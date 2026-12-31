import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'number-line', engineId: 'number-line', group: 'math', preset: {},
    name: text('On the number line', 'Sur la droite des nombres', 'عَلَى خَطِّ الْأَعْدَاد'),
    description: text('On the number line', 'Sur la droite des nombres', 'على خط الأعداد'),
  },
];

export default templates;
