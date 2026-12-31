import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'lights', engineId: 'lights', group: 'logic', preset: {},
    name: text('Lights out', 'Éteins les lumières', 'لِنُطْفِئِ الْأَضْوَاء'),
    description: text('Lights out', 'Éteins les lumières', 'لنطفئ الأضواء'),
  },
];

export default templates;
