import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'paint', engineId: 'paint', group: 'creative', preset: {},
    name: text('Paint', 'Dessine et peins', 'لِنَرْسُمْ وَنُلَوِّنْ'),
    description: text('Paint', 'Dessine et peins', 'لنرسم ونلون'),
  },
];

export default templates;
